from django.db.models import (
    Case,
    Count,
    Exists,
    F,
    Func,
    OuterRef,
    Q,
    Value,
    When,
)
from django.db.models.functions import Concat
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework.decorators import action
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet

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
        edicoes = edicoes.filter(media_real__gte=params["nota"])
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
    @method_decorator(never_cache)
    def pesquisa(self, request):
        filtros = PesquisaSerializer(data=request.query_params)
        filtros.is_valid(raise_exception=True)
        params = filtros.validated_data
        base = self.get_queryset()
        if "ano" in params:
            base = base.filter(ano=params["ano"])
        publicas = base
        if params["favoritos"]:
            if not request.user.is_authenticated:
                raise NotAuthenticated()
            ids = request.user.favoritos.values("edicao_id")
            publicas = base.filter(pk__in=ids)
        resultados = filtrar(com_notas(publicas), params)
        limite = 120 if params["vista"] == "agenda" else POR_PAGINA
        inicio = (params["pagina"] - 1) * limite
        pagina = resultados[inicio : inicio + limite]
        areas = list(
            self.get_queryset().order_by("festa__distrito").values(
                "ano",
                "festa__concelho",
                "festa__distrito",
                "latitude",
                "longitude",
            ).distinct()
        )
        distritos = sorted({
            a["festa__distrito"] for a in areas
            if "ano" not in params or a["ano"] == params["ano"]
        })
        anos = {a["ano"] for a in areas}
        destaques = []
        if not request.query_params:
            # Em empate, reservar a primeira fila da grelha para a lista.
            primeira_fila = Case(When(destaque__lte=4, then=1), default=0)
            destaques = resultados.alias(
                interesse=F("reais") + Count("favorito", distinct=True),
            ).order_by(
                "-interesse", primeira_fila, "data_inicio", "pk"
            )[:8]
        return Response(
            {
                "total": resultados.count(),
                "distritos": distritos,
                "anos": sorted({2026, *anos}),
                "areas": areas,
                "resultados": ResultadoSerializer(pagina, many=True).data,
                "destaques": ResultadoSerializer(destaques, many=True).data,
            }
        )
