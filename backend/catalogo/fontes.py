"""Leitura limitada às duas APIs editoriais da seleção de 2026."""

import json
import re
from copy import deepcopy
from html.parser import HTMLParser
from urllib.request import HTTPRedirectHandler, Request, build_opener

from django.core.management.base import CommandError

AGENDAS = {
    "agonia": (
        "https://festasdagonia.com/wp-json/wp/v2/pages?slug=programa",
        11152,
    ),
    "cruzes": (
        "https://www.cm-barcelos.pt/wp-json/wp/v2/posts/100916",
        100916,
    ),
}
LIMITE = 1_000_000


class SemRedirecionamentos(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Texto(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fragmentos = []

    def handle_data(self, data):
        self.fragmentos.append(data)


def obter_fonte(chave):
    url, codigo = AGENDAS[chave]
    pedido = Request(url, headers={
        "Accept": "application/json",
        "User-Agent": "FestasDaTerrinha/1.0 (estudo ISCTE)",
    })
    cliente = build_opener(SemRedirecionamentos)
    try:
        with cliente.open(pedido, timeout=10) as resposta:
            corpo = resposta.read(LIMITE + 1)
            if len(corpo) > LIMITE:
                raise ValueError("Resposta demasiado grande.")
        dados = json.loads(corpo)
        pagina = dados[0] if isinstance(dados, list) else dados
        if pagina["id"] != codigo or pagina["status"] != "publish":
            raise ValueError("Publicação inesperada.")
        parser = Texto()
        parser.feed(pagina["content"]["rendered"])
        parser.close()
        return " ".join(" ".join(parser.fragmentos).split())
    except (OSError, ValueError, KeyError, TypeError, IndexError) as erro:
        raise CommandError(f"Falhou a consulta de {url}.") from erro


def extrair_hora(texto, dia, termo):
    if dia:
        partes = re.split(r"\b(\d{2}) ago —", texto)
        dias = dict(zip(partes[1::2], partes[2::2]))
        texto = dias.get(dia, "")
    padrao = (
        r"(?<!\d)(\d{1,2})h(\d{2})?\b"
        r"(?:(?!\d{1,2}h|cancelado|adiado).){0,80}?"
        + re.escape(termo)
    )
    resultado = re.search(padrao, texto, re.IGNORECASE)
    if not resultado:
        raise CommandError(f"Rever o programa de {termo}.")
    hora, minuto = resultado.groups()
    return f"{int(hora):02}:{minuto or '00'}"


def consultar_apis(cartazes):
    """Só admite horários coincidentes com a seleção editorial revista."""
    copia = deepcopy(cartazes)
    for chave in AGENDAS:
        texto = obter_fonte(chave)
        for item in copia[chave]["horarios"]:
            artista = item["artista"]
            if chave == "cruzes" and artista != "Mariza":
                continue
            inicio = item["inicio"]
            dia = inicio[8:10] if chave == "agonia" else None
            termo = artista or item["atividade"].removesuffix(
                " no Centro Cultural"
            ).removesuffix(" na Praça da Liberdade")
            hora = extrair_hora(texto, dia, termo)
            recebido = inicio[:11] + hora + inicio[16:]
            if recebido != inicio:
                raise CommandError(f"Alteração de horário de {termo}.")
            item["inicio"] = recebido
            if artista:
                item["artista"] = re.search(
                    re.escape(artista), texto, re.IGNORECASE
                ).group()
    return copia
