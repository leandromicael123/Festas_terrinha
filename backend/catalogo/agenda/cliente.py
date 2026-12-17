"""Leitor HTTP limitado às fontes editoriais configuradas."""

import json
import time
from urllib.parse import urlsplit
from urllib.request import Request, build_opener

from catalogo.fontes import SemRedirecionamentos

ROMARIA = "https://aromariadeportugal.pt"
CONCERTOS = "https://agendadeconcertos.com"
ACORES = "https://byacores.com"
ALIVE = "https://nosalive.com"
ORIGENS = (ROMARIA, CONCERTOS, ACORES, ALIVE)
MAXIMO = 4_000_000


def verificar_url(url, origem, prefixo="/"):
    partes = urlsplit(url)
    if (
        origem not in ORIGENS
        or partes.scheme != "https"
        or partes.netloc != urlsplit(origem).netloc
        or not partes.path.startswith(prefixo)
        or "\\" in url
        or any(ord(c) < 32 for c in url)
    ):
        raise ValueError("Origem externa não permitida.")
    return url


class Cliente:
    def __init__(self):
        self.abrir = build_opener(SemRedirecionamentos())
        self.ultimo = 0

    def ler(self, url, origem):
        verificar_url(url, origem)
        pedido = Request(
            url,
            headers={
                "User-Agent": "FestasDaTerrinha/1.0 (estudo ISCTE)",
            },
        )
        time.sleep(max(0, 0.8 - (time.monotonic() - self.ultimo)))
        self.ultimo = time.monotonic()
        with self.abrir.open(pedido, timeout=14) as resposta:
            self.paginas_totais = resposta.headers.get("X-WP-TotalPages")
            dados = resposta.read(MAXIMO + 1)
        if len(dados) > MAXIMO:
            raise ValueError("Resposta demasiado grande.")
        return dados.decode("utf-8")

    def paginas(self, origem, tipo, campos, filtro, limite=100):
        url = (
            f"{origem}/wp-json/wp/v2/{tipo}?"
            f"{filtro}per_page={limite}&_fields={campos}"
        )
        for numero in range(1, 21):
            pagina = url if numero == 1 else f"{url}&page={numero}"
            lote = json.loads(self.ler(pagina, origem))
            if not isinstance(lote, list):
                raise ValueError("A agenda não devolveu uma lista.")
            total = int(self.paginas_totais or 20)
            yield from lote
            if len(lote) < limite or numero >= total:
                return
        raise ValueError("A agenda excedeu o limite de páginas.")
