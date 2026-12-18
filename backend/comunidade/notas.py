"""A mesma classificação na pesquisa, nos filtros e na ficha."""

from django.conf import settings
from django.db.models import Avg, Case, Count, F, Q, Value, When
from django.db.models.functions import Coalesce, NullIf

ASPETOS = ("musica", "gastronomia", "precos", "organizacao", "acessos")


def visiveis(prefixo=""):
    condicoes = {prefixo + "oculto": False}
    if not settings.DEBUG:
        condicoes[prefixo + "demonstracao"] = False
    return Q(**condicoes)


def classificar(edicoes, *, incluir_exemplos=True):
    filtro = visiveis("avaliacoes__")
    if not incluir_exemplos:
        filtro &= Q(avaliacoes__demonstracao=False)
    criterios = {
        f"media_{nome}": Avg(f"avaliacoes__{nome}", filter=filtro)
        for nome in ASPETOS
    }
    # Cada aspeto tem o mesmo peso, ainda que o número de respostas varie.
    soma = sum(Coalesce(F(c), Value(0.0)) for c in criterios)
    quantidade = sum(
        Case(When(**{c + "__isnull": False}, then=1), default=0)
        for c in criterios
    )
    return edicoes.annotate(
        **criterios,
        reais=Count("avaliacoes", filter=filtro, distinct=True),
        exemplos=Count(
            "avaliacoes",
            filter=filtro & Q(avaliacoes__demonstracao=True),
            distinct=True,
        ),
    ).annotate(
        media_real=Coalesce(
            soma / NullIf(quantidade, 0),
            Avg("avaliacoes__estrelas_globais", filter=filtro),
        )
    )
