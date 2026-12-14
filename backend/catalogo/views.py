from django.db.models import Case, Exists, F, Func, OuterRef, Q, Value, When
from django.db.models.functions import Concat
from django.shortcuts import get_object_or_404
from rest_framework.decorators import action, api_view
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

from comunidade.models import Favorito
from comunidade.views import com_notas

from .apps import normalizar
from .models import EdicaoFesta, ItemCartaz
from .serializers import (
    EdicaoSerializer,
    PesquisaSerializer,
    ResultadoSerializer,
)

POR_PAGINA = 12
ORDENS = {
    "destaques": ("destaque", "data_inicio"),
    "data": ("data_inicio",),
    "nome": ("festa__nome",),
    "preco": (F("preco").asc(nulls_last=True), "data_inicio"),
}


def filtrar(edicoes, params):
    if params.get("q"):
        texto = Concat(
            "festa__nome",
            Value(" "),
            "festa__localidade",
            Value(" "),
            "festa__concelho",
            Value(" "),
            "festa__distrito",
            Value(" "),
            "recinto",
        )
        edicoes = edicoes.alias(busca=Func(texto, function="normalizar"))
        for palavra in normalizar(params["q"]).split():
            artistas = (
                ItemCartaz.objects.filter(edicao_id=OuterRef("pk"))
                .alias(nome=Func("artista", function="normalizar"))
                .filter(nome__contains=palavra)
            )
            edicoes = edicoes.filter(
                Q(busca__contains=palavra) | Exists(artistas)
            )
    if "nota" in params:
        edicoes = edicoes.alias(
            media=Case(
                When(reais__gt=0, then=F("media_real")),
                default=F("media_demo"),
            )
        ).filter(media__gte=params["nota"])
    if "concelho" in params:
        edicoes = edicoes.filter(festa__concelho=params["concelho"])
    if "categoria" in params:
        edicoes = edicoes.filter(festa__categoria=params["categoria"])
    if "distrito" in params:
        edicoes = edicoes.filter(festa__distrito=params["distrito"])
    # Inclui festas em curso no primeiro dia do intervalo.
    if "inicio" in params:
        edicoes = edicoes.filter(data_fim__gte=params["inicio"])
    if "fim" in params:
        edicoes = edicoes.filter(data_inicio__lte=params["fim"])
    if params.get("entrada") == "livre":
        edicoes = edicoes.filter(preco=0)
    elif params.get("entrada") == "paga":
        edicoes = edicoes.filter(preco__gt=0)
    if "ids" in params:
        edicoes = edicoes.filter(pk__in=params["ids"].split(","))
    return edicoes.order_by(*ORDENS[params["ordem"]], "pk")


class EdicaoPublicaViewSet(ReadOnlyModelViewSet):
    queryset = EdicaoFesta.objects.filter(aprovada=True).select_related(
        "festa"
    )
    serializer_class = EdicaoSerializer
    permission_classes = [AllowAny]

    @action(detail=False)
    def pesquisa(self, request):
        filtros = PesquisaSerializer(data=request.query_params)
        filtros.is_valid(raise_exception=True)
        params = filtros.validated_data
        base = self.get_queryset().filter(ano=params["ano"])
        resultados = filtrar(com_notas(base), params)
        inicio = (params["pagina"] - 1) * POR_PAGINA
        pagina = resultados[inicio : inicio + POR_PAGINA]
        distritos = (
            base.order_by("festa__distrito")
            .values_list(
                "festa__distrito",
                flat=True,
            )
            .distinct()
        )
        destaques = []
        if not request.query_params:
            destaques = resultados.order_by(
                "-interesse", "-exemplos", "-media_demo", "destaque", "pk"
            )[:8]
        return Response(
            {
                "total": resultados.count(),
                "distritos": list(distritos),
                "anos": sorted(
                    {2026, *self.get_queryset().values_list("ano", flat=True)}
                ),
                "areas": list(
                    base.values(
                        "festa__concelho",
                        "festa__distrito",
                        "latitude",
                        "longitude",
                    )
                ),
                "resultados": ResultadoSerializer(pagina, many=True).data,
                "destaques": ResultadoSerializer(destaques, many=True).data,
            }
        )


@api_view(["GET"])
def favoritos(request):
    ids = request.user.favoritos.filter(
        edicao__aprovada=True,
    ).values_list("edicao_id", flat=True)
    return Response(list(ids))


@api_view(["PUT", "DELETE"])
def favorito(request, pk):
    edicao = get_object_or_404(EdicaoFesta, pk=pk, aprovada=True)
    if request.method == "PUT":
        Favorito.objects.get_or_create(user=request.user, edicao=edicao)
    else:
        request.user.favoritos.filter(edicao=edicao).delete()
    return Response(status=204)
