"""Importação repetível. Uma alteração local retira a gestão à fonte."""

import hashlib
import json
from datetime import date, datetime, timedelta
from pathlib import Path

from django.db import transaction
from django.utils.text import slugify

from catalogo.agenda.entidades import associar
from catalogo.fusos import zona_da_festa
from catalogo.models import EdicaoFesta, Festa, ItemCartaz

from .cliente import ORIGENS, verificar_url

PASTA = Path(__file__).parent
IMAGENS = json.loads((PASTA / "capas.json").read_text(encoding="utf-8"))
ANTERIORES = {"romaria-405": "agonia", "romaria-385": "mateus"}
DESTAQUES = [
    "romaria-274",
    "romaria-392",
    "romaria-330",
    "romaria-325",
    "alive",
    "concertos-13107",
    "romaria-265",
    "romaria-5890",
    "romaria-329",
    "romaria-4689",
    "acores-119608",
    "concertos-15539",
]


def validar_origem(url):
    for origem in ORIGENS:
        if url.startswith(origem + "/"):
            return verificar_url(url, origem)
    raise ValueError("Origem de dados inválida.")


def preparar(dados, ano):
    inicio = date.fromisoformat(dados["data_inicio"])
    fim = date.fromisoformat(dados["data_fim"])
    if inicio.year != ano or fim.year != ano or inicio > fim:
        raise ValueError("Verificar datas da edição.")
    lat, lon = dados["latitude"], dados["longitude"]
    if not (32 <= lat <= 42.2 and -32 <= lon <= -6):
        raise ValueError("Verificar localização.")
    if dados["cartaz_url"]:
        validar_origem(dados["cartaz_url"])
    validar_origem(dados["fonte"])
    zona = zona_da_festa(dados["distrito"])
    itens = {}
    for linha in dados["programa"]:
        dia = date.fromisoformat(linha["dia"])
        if not inicio <= dia <= fim:
            continue
        hora = linha["hora"]
        if hora == "24:00":
            dia += timedelta(days=1)
            if dia > fim:
                continue
            hora = "00:00"
        instante = None
        if hora:
            instante = datetime.strptime(
                f"{dia} {hora}", "%Y-%m-%d %H:%M"
            ).replace(tzinfo=zona)
        chave = dia, hora, linha["atividade"], linha["artista"]
        itens[chave] = ItemCartaz(
            inicio=instante,
            dia=None if instante else dia,
            artista=linha["artista"],
            atividade=linha["atividade"],
            fonte=validar_origem(linha["fonte"]),
        )
    return list(itens.values())


def linhas_cartaz(edicao):
    return list(
        edicao.cartaz.order_by("pk").values_list(
            "inicio", "dia", "artista", "atividade", "fonte"
        )
    )


def assinatura(edicao, linhas):
    campos = [
        edicao.data_inicio,
        edicao.data_fim,
        edicao.recinto,
        edicao.fonte,
        edicao.cartaz_url,
        edicao.capa,
        edicao.preco,
        edicao.latitude,
        edicao.longitude,
        edicao.destaque,
        edicao.autor_foto,
        edicao.fonte_foto,
        edicao.licenca,
        edicao.url_licenca,
        edicao.festa_id,
        edicao.organizador_id,
        edicao.festa.nome,
        edicao.festa.localidade,
        edicao.festa.concelho,
        edicao.festa.distrito,
        edicao.festa.categoria,
        linhas,
    ]
    return hashlib.sha256(str(campos).encode()).hexdigest()


def obter_festa(dados, arquivo):
    capa = ANTERIORES.get(dados["id"])
    if capa:
        return EdicaoFesta.objects.get(
            organizador=arquivo, ano=2026, capa=capa
        ).festa
    nome = dados["nome"]
    local = dados["localidade"]
    anterior = Festa.objects.filter(nome=nome, localidade=local).first()
    if anterior:
        return anterior
    festa = Festa(
        nome=nome,
        localidade=local,
        concelho=dados["concelho"],
        distrito=dados["distrito"],
        categoria=dados["categoria"],
    )
    festa.full_clean()
    festa.save()
    return festa


@transaction.atomic
def guardar(dados, ano, arquivo, apenas_novas=False):
    codigo = dados["id"]
    if codigo == "romaria-338":
        return "preservadas"  # A Festa da Flor vem do Visit Madeira.
    if not codigo or slugify(codigo) != codigo:
        raise ValueError("Identificador inválido.")
    itens = preparar(dados, ano)
    chave = f"{ano}-{codigo}"
    edicao = (
        EdicaoFesta.objects.select_for_update()
        .filter(chave_externa=chave)
        .select_related("festa")
        .first()
    )
    nova = edicao is None
    if apenas_novas and not nova:
        return "preservadas"
    if nova:
        festa = obter_festa(dados, arquivo)
        if festa.edicoes.filter(ano=ano).exists():
            return "preservadas"
        edicao = EdicaoFesta(
            festa=festa,
            ano=ano,
            organizador=arquivo,
            aprovada=True,
            chave_externa=chave,
        )
        if codigo in DESTAQUES:
            edicao.destaque = DESTAQUES.index(codigo) + 1
    anteriores = [] if nova else linhas_cartaz(edicao)
    if not nova and (
        edicao.ano != ano
        or not edicao.aprovada
        or edicao.organizador_id != arquivo.pk
        or assinatura(edicao, anteriores) != edicao.revisao_externa
        or (len(itens) < len(anteriores))
        or (edicao.cartaz_url and not dados["cartaz_url"])
    ):
        return "preservadas"

    imagem = IMAGENS.get(codigo, {})
    if codigo in ANTERIORES:
        base = edicao.festa.edicoes.get(ano=2026, organizador=arquivo)
        if not base.aprovada:
            return "preservadas"
        imagem = {
            k: getattr(base, k)
            for k in (
                "capa",
                "autor_foto",
                "fonte_foto",
                "licenca",
                "url_licenca",
            )
        }
    campos = {
        k: dados[k]
        for k in (
            "data_inicio",
            "data_fim",
            "recinto",
            "latitude",
            "longitude",
            "fonte",
            "cartaz_url",
        )
    }
    valores = {**campos, **imagem}
    antes = {k: getattr(edicao, k) for k in valores}
    for nome, valor in valores.items():
        if nome in ("latitude", "longitude"):
            valor = f"{valor:.6f}"
        setattr(edicao, nome, valor)
    externa_anterior = edicao.externa_id
    associar(edicao, dados.get("organizacao"))
    edicao.full_clean()
    programa = [
        (i.inicio, i.dia, i.artista, i.atividade, i.fonte) for i in itens
    ]
    if (
        not nova
        and edicao.externa_id == externa_anterior
        and anteriores == programa
        and all(getattr(edicao, k) == v for k, v in antes.items())
    ):
        return "iguais"
    edicao.save()
    for item in itens:
        item.edicao = edicao
        item.full_clean(exclude=["edicao"], validate_constraints=False)
    edicao.cartaz.all().delete()
    ItemCartaz.objects.bulk_create(itens)
    edicao.refresh_from_db()
    resumo = assinatura(edicao, linhas_cartaz(edicao))
    edicao.revisao_externa = resumo
    edicao.save(update_fields=["revisao_externa"])
    return "novas" if nova else "atualizadas"
