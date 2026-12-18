"""Datas verificadas das romarias e cartazes da Agenda de Concertos."""

import json
import re
from datetime import date, timedelta
from html import unescape
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError

from django.utils.text import slugify

from .cliente import CONCERTOS, ROMARIA, verificar_url

MESES = (
    "janeiro fevereiro março abril maio junho julho agosto setembro "
    "outubro novembro dezembro"
).split()
MUNICIPIOS = json.loads(
    Path(__file__).with_name("municipios.json").read_text(encoding="utf-8")
)
CONCELHOS = {slugify(m): m for m in MUNICIPIOS}
# A mesma edição tem identificadores diferentes nas duas agendas.
CRUZAMENTOS = {
    12144: 274,
    12876: 6466,
    11347: 6433,
    11352: 6439,
    12206: 6510,
    14645: 1232,
    10575: 287,
    14012: 334,
}
ERROS = (
    OSError,
    HTTPException,
    KeyError,
    TypeError,
    ValueError,
    IndexError,
    AttributeError,
    OverflowError,
)


def texto(valor):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", valor)).split())


def evento(html):
    blocos = re.findall(
        r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',
        html,
        re.S,
    )
    for bloco in blocos:
        try:
            dados = json.loads(bloco)
        except ValueError:
            continue
        if not isinstance(dados, dict):
            continue
        for item in dados.get("@graph", [dados]):
            if isinstance(item, dict) and item.get("@type") == "Event":
                return item
    raise ValueError("Sem evento estruturado.")


def categoria(nome, classes):
    titulo = nome.casefold()
    if "tipo-romaria" in classes or "romaria" in titulo:
        return "Romarias"
    if re.search(r"queijo|porco|laranja|fumeiro|sabores", titulo):
        return "Gastronomia"
    if "tipo-feira" in classes or re.match(r"(feira|facit)\b", titulo):
        return "Feiras"
    if "festival" in titulo or "queima das fitas" in titulo:
        return "Festivais"
    return "Festas populares"


def localizacao(item, classes):
    local = item["location"]
    morada = local["address"]
    if morada["addressCountry"] != "PT":
        raise ValueError("Fora de Portugal.")
    ponto = local.get("geo", item)
    concelho = next(
        (
            c.split("-", 1)[1]
            for c in classes
            if c.startswith(("concelho-", "municipio-"))
        ),
        "",
    )
    return {
        "localidade": morada["addressLocality"],
        "concelho": CONCELHOS.get(concelho, morada["addressLocality"]),
        "distrito": morada["addressRegion"],
        "latitude": round(float(ponto["latitude"]), 6),
        "longitude": round(float(ponto["longitude"]), 6),
        "recinto": local["name"],
    }


def extrair_dia(titulo, ano):
    valor = re.search(r"\b(\d{1,2}) de ([a-zç]+)", titulo.casefold())
    if valor and valor[2] in MESES:
        return date(ano, MESES.index(valor[2]) + 1, int(valor[1]))


def atividade(dia, hora, nome, fonte, artista=""):
    return {
        "dia": dia.isoformat(),
        "hora": hora,
        "atividade": nome,
        "artista": artista,
        "fonte": fonte,
    }


def ler_horarios(programa, ano, fonte):
    for grupo in programa.get("dias", []):
        dia = extrair_dia(grupo["titulo"], ano)
        if not dia or re.match(r"De \d+ a ", grupo["titulo"]):
            continue
        for item in grupo["itens"]:
            hora = re.fullmatch(r"(\d\d?)[:h](\d\d)", item.get("hora", ""))
            valor = f"{int(hora[1]):02}:{hora[2]}" if hora else ""
            nome = texto(item["titulo"])
            if 0 < len(nome) <= 180:
                yield atividade(dia, valor, nome, fonte)


def ler_romaria(registo, ano, ficha):
    dados = registo["meta"]
    datas = json.loads(dados["ar_datas"] or "{}") or {}
    edicao = datas.get(str(ano))
    if not edicao or not edicao.get("verificado") or not edicao.get("fonte"):
        return
    fonte = verificar_url(registo["link"], ROMARIA, "/l/")
    html = ficha(fonte, ROMARIA)
    item = evento(html)
    if (
        item["startDate"][:10] != edicao["ini"]
        or item["endDate"][:10] != edicao["fim"]
        or not item["eventStatus"].endswith("/EventScheduled")
    ):
        raise ValueError("Data ou estado divergente.")
    programas = json.loads(dados.get("ar_programa") or "{}") or {}
    programa = programas.get(str(ano), {})
    classes = registo["class_list"]
    cartaz = re.search(
        r'href="([^"]+)" data-ar-foto data-cr="Cartaz', html, re.I
    )
    url = ""
    if cartaz and str(ano) in cartaz[1]:
        url = verificar_url(cartaz[1], ROMARIA, "/wp-content/uploads/")
    nome = texto(registo["title"]["rendered"])
    return {
        "id": f"romaria-{registo['id']}",
        "organizacao": (
            item["organizer"].get("name", "")
            if isinstance(item.get("organizer"), dict)
            else ""
        ),
        "nome": nome,
        "fonte": fonte,
        "cartaz_url": url,
        "data_inicio": edicao["ini"],
        "data_fim": edicao["fim"],
        "categoria": categoria(nome, classes),
        "programa": list(ler_horarios(programa, ano, fonte)),
        **localizacao(item, classes),
    }


def interpretar_linha(rotulo):
    nome, _, palco = rotulo.partition(" (Palco ")
    if palco:
        return "Palco " + palco.rstrip(")"), nome
    if re.match(
        r"abertura|encerramento|alvorada|arruada|missa|prociss|salva|"
        r"eucaristia|fogo|sessão|grande sessão|realização|almoço|jantar|"
        r"hastear|desfile|novena|cortejo|sorteio|animação de rua|"
        r"celebração|leilão|restaurante|bênção|saída|entrada|subida|"
        r"receção|largada|peditório|concentração|caminhada|oferta|"
        r"baile de|festival|inauguração|torneio|distribuição|durante|"
        r"chegada|despedida|espe[c]?táculo|venda|atos |majestosa|"
        r"animação sénior|grande arruada|serviços|passeio|recolha|"
        r"demonstração|facit|são gonçalinho kids|visita|ofício|almoço",
        nome,
        re.I,
    ):
        return rotulo, ""
    artista = re.sub(
        r"^(?:concerto|atuação|animação|baile) (?:com|do|das?|de|pela) ",
        "",
        nome,
        flags=re.I,
    )
    return "Atuação", artista


def ler_cartaz(html, ano, fonte):
    corpo = html.partition("Programa</h2>")[2]
    corpo = corpo.split("Informações Adicionais")[0]
    partes = re.split(r"<h3>(.*?)</h3>", corpo, flags=re.S)
    for titulo, lista in zip(partes[1::2], partes[2::2]):
        if not re.match(r"^\d+ de ", titulo, re.I):
            continue
        dia = extrair_dia(texto(titulo), ano)
        if not dia:
            continue
        anterior = ""
        for linha in re.findall(r"<li>(.*?)</li>", lista, re.S):
            descricao = texto(linha)
            hora, sep, resto = descricao.partition(" – ")
            if not sep or not re.fullmatch(r"\d\d:\d\d", hora):
                hora, resto = "", descricao
            if hora and anterior >= "18:00" and hora < "06:00":
                dia += timedelta(days=1)
            anterior = hora or anterior
            if re.search(r"brevemente|a anunciar|cancelad", resto, re.I):
                continue
            if 0 < len(resto) <= 155:
                acao, artista = interpretar_linha(resto)
                yield atividade(dia, hora, acao, fonte, artista)


def ler_concertos(registo, ano, ficha):
    nome = texto(registo["title"]["rendered"])
    if registo["status"] != "publish" or str(ano) not in nome:
        return
    fonte = verificar_url(registo["link"], CONCERTOS, "/festa/")
    html = ficha(fonte, CONCERTOS)
    item = evento(html)
    if not item.get("eventStatus", "/EventScheduled").endswith(
        "/EventScheduled"
    ):
        raise ValueError("A edição não está agendada.")
    if str(ano) not in item["name"]:
        raise ValueError("Ano divergente.")
    foto = item.get("image", "")
    cartaz = ""
    if str(ano) in foto:
        cartaz = verificar_url(foto, CONCERTOS, "/wp-content/uploads/")
    classes = registo["class_list"]
    return {
        "id": f"concertos-{registo['id']}",
        "nome": nome.replace(f" {ano}", ""),
        "fonte": fonte,
        "cartaz_url": cartaz,
        "data_inicio": item["startdate"][:10],
        "data_fim": item["enddate"][:10],
        "categoria": categoria(nome, classes),
        "programa": list(ler_cartaz(html, ano, fonte)),
        **localizacao(item, classes),
    }


def recolher(cliente, ano, avisar):
    vistos = {}
    campos = "id,title,slug,link,meta,class_list"
    busca = f"search={ano}&"
    fontes = [
        (ROMARIA, campos, ler_romaria),
        (
            CONCERTOS,
            "id,title,link,slug,status,featured_media,class_list",
            ler_concertos,
        ),
    ]
    for origem, campos, ler in fontes:
        try:
            for registo in cliente.paginas(origem, "festa", campos, busca):
                if not isinstance(registo, dict) or not registo.get("id"):
                    avisar(f"{origem}: registo sem identificador.")
                    continue
                codigo = registo["id"]
                anterior = None
                if origem == CONCERTOS and codigo in CRUZAMENTOS:
                    anterior = vistos.get(f"romaria-{CRUZAMENTOS[codigo]}")
                    if not anterior or codigo in (14645, 10575, 14012):
                        continue
                try:
                    nova = ler(registo, ano, cliente.ler)
                    if not nova:
                        continue
                    if anterior:
                        if nova["programa"]:
                            anterior["programa"] = nova["programa"]
                        if nova["cartaz_url"]:
                            anterior["cartaz_url"] = nova["cartaz_url"]
                    else:
                        vistos[nova["id"]] = nova
                except ERROS as erro:
                    if isinstance(erro, HTTPError) and erro.code == 429:
                        raise
                    avisar(f"{origem} {codigo}: {erro}")
        except ERROS as erro:
            avisar(f"{origem}: {erro}")
    return list(vistos.values())
