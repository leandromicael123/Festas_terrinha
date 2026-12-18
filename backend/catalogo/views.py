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
    Window,
)
from django.db.models.functions import Concat, RowNumber
from django.utils.decorators import method_decorator
from django.utils.timezone import localdate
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


def filtrar(edicoes, parametros):
    if parametros.get("q"):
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
        # Cada palavra pode corresponder a um local ou a um artista.
        for palavra in normalizar(parametros["q"]).split():
            artistas = (
                ItemCartaz.objects.filter(edicao_id=OuterRef("pk"))
                .alias(nome=Func("artista", function="normalizar"))
                .filter(nome__contains=palavra)
            )
            edicoes = edicoes.filter(
                Q(busca__contains=palavra) | Exists(artistas)
            )
    if "nota" in parametros:
        edicoes = edicoes.filter(media_real__gte=parametros["nota"])
    if "concelho" in parametros:
        edicoes = edicoes.filter(festa__concelho=parametros["concelho"])
    if "categoria" in parametros:
        edicoes = edicoes.filter(festa__categoria=parametros["categoria"])
    if "distrito" in parametros:
        edicoes = edicoes.filter(festa__distrito=parametros["distrito"])
    # Inclui festas em curso no primeiro dia do intervalo.
    if "inicio" in parametros:
        edicoes = edicoes.filter(data_fim__gte=parametros["inicio"])
    if "fim" in parametros:
        edicoes = edicoes.filter(data_inicio__lte=parametros["fim"])
    if parametros.get("entrada") == "livre":
        edicoes = edicoes.filter(preco=0)
    elif parametros.get("entrada") == "paga":
        edicoes = edicoes.filter(preco__gt=0)
    if "ids" in parametros:
        edicoes = edicoes.filter(pk__in=parametros["ids"].split(","))
    ordem = ORDENS[parametros["ordem"]]
    if parametros["todos"] and parametros["ordem"] == "destaques":
        ordem = ("ano", *ordem)
    # Desempatar pela chave mantém a ordem entre páginas consecutivas.
    return edicoes.order_by(*ordem, "pk")


def por_categoria(publicas):
    # Usar a edição mais próxima, mesmo quando foi inserida mais tarde.
    primeira = (
        publicas.filter(festa_id=OuterRef("festa_id"))
        .order_by("data_inicio", "pk")
        .values("pk")[:1]
    )
    selecao = (
        publicas.filter(pk=primeira)
        .annotate(
            posicao=Window(
                expression=RowNumber(),
                partition_by=F("festa__categoria"),
                order_by=["data_inicio", "pk"],
            ),
        )
        .filter(posicao__lte=4)
        .order_by("festa__categoria", "posicao")
    )
    return ResultadoSerializer(com_notas(selecao), many=True).data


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
        parametros = filtros.validated_data
        base = self.get_queryset()
        if "ano" in parametros:
            base = base.filter(ano=parametros["ano"])
        if parametros["proximas"]:
            base = base.filter(data_inicio__gte=localdate())
        if "perto" in parametros:
            base = base.filter(pk__in=parametros["perto"].split(","))
        publicas = base
        if parametros["favoritos"]:
            if not request.user.is_authenticated:
                raise NotAuthenticated()
            ids = request.user.favoritos.values("edicao_id")
            publicas = base.filter(pk__in=ids)
        resultados = filtrar(com_notas(publicas), parametros)
        limite = 120 if parametros["vista"] == "agenda" else POR_PAGINA
        inicio = (parametros["pagina"] - 1) * limite
        pagina = resultados[inicio : inicio + limite]
        areas = list(
            self.get_queryset()
            .order_by("festa__distrito")
            .values(
                "pk",
                "ano",
                "festa__concelho",
                "festa__distrito",
                "latitude",
                "longitude",
            )
            .distinct()
        )
        distritos = sorted(
            {
                a["festa__distrito"]
                for a in areas
                if "ano" not in parametros or a["ano"] == parametros["ano"]
            }
        )
        anos = {a["ano"] for a in areas}
        destaques = []
        inicio_site = parametros["todos"] and not (
            set(request.query_params) - {"todos", "proximas", "perto"}
        )
        if inicio_site and parametros["proximas"]:
            destaques = resultados[:8]
        elif inicio_site or not request.query_params:
            # Em empate, reservar a primeira fila da grelha para a lista.
            primeira_fila = Case(When(destaque__lte=4, then=1), default=0)
            destaques = resultados.alias(
                interesse=F("reais") + Count("favorito", distinct=True),
            ).order_by("-interesse", primeira_fila, "data_inicio", "pk")[:8]
        return Response(
            {
                "categorias": por_categoria(publicas) if inicio_site else [],
                "total": resultados.count(),
                "distritos": distritos,
                "anos": sorted({2026, *anos}),
                "areas": areas,
                "resultados": ResultadoSerializer(pagina, many=True).data,
                "destaques": ResultadoSerializer(destaques, many=True).data,
            }
        )
