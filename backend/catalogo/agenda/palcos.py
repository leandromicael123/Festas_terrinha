"""Atuações anunciadas pela organização do NOS Alive e pelo ByAçores."""

import re
from datetime import date

from .cliente import ACORES, ALIVE, verificar_url
from .portugal import ERROS, MESES, atividade, texto


def alive(cliente, ano):
    anuncios = cliente.paginas(
        ALIVE, "posts", "id,title,content,slug,link", "", 60
    )
    chave = re.compile(rf"alive\s*['’”‘]?{str(ano)[2:]}\b", re.I)
    programa = {}
    for noticia in anuncios:
        titulo = texto(noticia["title"]["rendered"])
        corpo = texto(noticia["content"]["rendered"])[:390]
        if not chave.search(titulo + " " + corpo) and not re.search(
            r"19[.ªº ]+edição do NOS Alive", corpo, re.I
        ):
            continue
        if re.search(r"cancel|adiad|desist", titulo + corpo, re.I):
            continue
        dia = re.search(
            r"\bdia (\d{1,2}) (?:de )?julho\b", corpo + " " + titulo, re.I
        )
        nome = re.split(
            r" (?:confirmad|sobem|no dia|na 19|no palco|atua|estreia|é |"
            r"confirmam? |chega|regressa|são |no nos )",
            titulo,
            flags=re.I,
        )[0]
        if not dia or not nome or nome == titulo or len(nome) > 65:
            continue
        nome = re.sub(r"^os lendários ", "", nome, flags=re.I)
        nome = nome.title() if nome.isupper() else nome
        nome = nome.replace("The Xx", "The xx")
        data = date(ano, 7, int(dia[1]))
        palco = re.search(r"Palco (NOS|Heineken|WTF Clubbing)", corpo, re.I)
        local = palco[0] if palco else "Passeio Marítimo de Algés"
        fonte = verificar_url(noticia["link"], ALIVE)
        programa.setdefault(
            nome.casefold(), atividade(data, "", local, fonte, nome)
        )
    dias = sorted({item["dia"] for item in programa.values()})
    if len(dias) != 3 or int(dias[-1][-2:]) - int(dias[0][-2:]) != 2:
        raise ValueError("Confirmar os três dias do NOS Alive.")
    return {
        "id": "alive",
        "nome": "NOS Alive",
        "categoria": "Festivais",
        "data_inicio": dias[0],
        "data_fim": dias[-1],
        "fonte": ALIVE + "/",
        "localidade": "Algés",
        "distrito": "Lisboa",
        "concelho": "Oeiras",
        "recinto": "Passeio Marítimo de Algés",
        "cartaz_url": "",
        "latitude": 38.6957,
        "longitude": -9.2316,
        "programa": list(programa.values()),
    }


def bailes(cliente, ano):
    eventos = cliente.paginas(
        ACORES, "agenda", "id,title,content,link,slug", f"search={ano}&", 60
    )
    for item in eventos:
        if not item["slug"].startswith("grande-baile-de-carnaval-"):
            continue
        conteudo = texto(item["content"]["rendered"])
        datas = re.search(
            rf"Data: (\d+) e (\d+) de (\w+) de {ano} .*?Hora: (\d\d:\d\d)",
            conteudo,
        )
        if not datas or "Coliseu Micaelense" not in conteudo:
            continue
        mes = MESES.index(datas[3]) + 1
        dias = [date(ano, mes, int(datas[i])) for i in (1, 2)]
        fonte = verificar_url(item["link"], ACORES, "/agenda/")
        programa = [
            atividade(dia, datas[4], "Grande Baile de Carnaval", fonte)
            for dia in dias
        ]
        artistas = re.search(
            r"palco principal recebe a (.*?) e a banda (.*?)\.", conteudo
        )
        if artistas and "duas noites" in conteudo:
            for dia in dias:
                for artista in artistas.groups():
                    programa.append(
                        atividade(dia, "", "Palco principal", fonte, artista)
                    )
        yield {
            "id": "acores-" + str(item["id"]),
            "nome": "Grande Baile de Carnaval",
            "categoria": "Festas populares",
            "localidade": "Ponta Delgada",
            "concelho": "Ponta Delgada",
            "distrito": "Açores",
            "recinto": "Coliseu Micaelense",
            "cartaz_url": "",
            "latitude": 37.7449,
            "longitude": -25.6751,
            "data_inicio": dias[0].isoformat(),
            "fonte": fonte,
            "data_fim": dias[-1].isoformat(),
            "programa": programa,
        }


def concertos(cliente, ano, avisar):
    try:
        yield alive(cliente, ano)
    except ERROS as erro:
        avisar(f"NOS Alive: {erro}")
    try:
        yield from bailes(cliente, ano)
    except ERROS as erro:
        avisar(f"ByAçores: {erro}")
