"""Sugestões por conteúdo, sem registar a navegação de cada pessoa."""

from math import asin, cos, radians, sin, sqrt

from django.db.models import Prefetch, prefetch_related_objects

from comunidade.views import com_notas

from .models import EdicaoFesta, ItemCartaz
from .serializers import ResultadoSerializer


def distancia(a, b):
    lat1, lat2 = radians(a.latitude), radians(b.latitude)
    dl = radians(a.longitude - b.longitude)
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dl / 2) ** 2
    return 12742 * asin(min(1, sqrt(h)))


def artistas(edicao):
    return {i.artista.casefold() for i in edicao.elenco if i.artista}


def afinidade(atual, nomes, outra):
    sinais = []
    partilhados = nomes & artistas(outra)
    if partilhados:
        sinais.append((7, "Artistas em comum"))
    if atual.festa.categoria == outra.festa.categoria:
        sinais.append((4, outra.festa.categoria))
    km = distancia(atual, outra)
    if km < 100:
        local = "A menos de 1 km" if km < 1 else f"A cerca de {round(km)} km"
        sinais.append((5 if km < 25 else 2, local))
    intervalo = max(
        (atual.data_inicio - outra.data_fim).days,
        (outra.data_inicio - atual.data_fim).days,
    )
    if intervalo <= 7:
        sinais.append(
            (
                3,
                "Nas mesmas datas"
                if intervalo <= 0
                else "Até 7 dias de intervalo",
            )
        )
    motivo = max(sinais)[1] if sinais else "No mesmo ano"
    return sum(valor for valor, _ in sinais), motivo


def semelhantes(atual):
    candidatas = list(
        EdicaoFesta.objects.filter(aprovada=True, ano=atual.ano)
        .exclude(festa_id=atual.festa_id)
        .select_related("festa")
        .only(
            "data_inicio",
            "data_fim",
            "latitude",
            "longitude",
            "festa__categoria",
            "festa__concelho",
        )
        .order_by("data_inicio", "pk")[:500]
    )
    if not candidatas:
        return []
    prefetch_related_objects(
        [atual, *candidatas],
        Prefetch(
            "cartaz",
            queryset=ItemCartaz.objects.exclude(artista="").only(
                "edicao_id", "artista"
            ),
            to_attr="elenco",
        ),
    )
    nomes = artistas(atual)
    pontuacoes = {e.pk: afinidade(atual, nomes, e) for e in candidatas}
    # Dar variedade à seleção sem perder a ordenação por afinidade.
    candidatas.sort(key=lambda e: -pontuacoes[e.pk][0])
    ids = []
    vistos = set()
    for e in candidatas:
        if e.festa.concelho not in vistos:
            vistos.add(e.festa.concelho)
            ids.append(e.pk)
        if len(ids) == 6:
            break
    ids.extend(e.pk for e in candidatas if e.pk not in ids and len(ids) < 6)
    dados = com_notas(
        EdicaoFesta.objects.filter(pk__in=ids, aprovada=True).select_related(
            "festa"
        )
    ).in_bulk()
    return [
        {**ResultadoSerializer(dados[pk]).data, "motivo": pontuacoes[pk][1]}
        for pk in ids
        if pk in dados
    ]
