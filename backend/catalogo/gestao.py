import hashlib
import logging
import re

from django.db import DatabaseError, IntegrityError, transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils.timezone import localdate
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from comunidade.views import com_notas, publicacoes

from .apps import normalizar
from .fusos import zona_da_festa
from .models import ConsultasDiarias, EdicaoFesta, Festa
from .organizadores import identidade, incrementar
from .semelhantes import semelhantes
from .serializers import ANO_MAXIMO, ANO_MINIMO, ResultadoSerializer


def contar_consulta(edicao, leitor):
    dia = localdate()
    try:
        with transaction.atomic():
            if edicao.organizador_id != leitor.pk:
                incrementar(edicao, "consultas")
            registos = ConsultasDiarias.objects.filter(dia=dia)
            if not registos.update(total=F("total") + 1):
                _, criada = ConsultasDiarias.objects.get_or_create(
                    dia=dia, defaults={"total": 1}
                )
                if not criada:
                    registos.update(total=F("total") + 1)
    except DatabaseError:
        logging.getLogger(__name__).exception("Falha na contagem de fichas")


@never_cache
@api_view(["GET"])
@permission_classes([AllowAny])
def ficha(request, pk, por_festa=False):
    base = EdicaoFesta.objects.filter(aprovada=True).select_related("festa")
    if por_festa:
        opcoes = base.filter(festa_id=pk)
        edicao = (
            opcoes.filter(data_fim__gte=localdate()).first() or opcoes.last()
        )
        if not edicao:
            return Response(status=404)
        pk = edicao.pk
    edicao = get_object_or_404(com_notas(base), pk=pk)
    dados = ResultadoSerializer(edicao).data
    dados["organizacao"] = identidade(edicao)
    dados["historico"] = list(
        base.filter(festa_id=edicao.festa_id)
        .order_by("-data_inicio")
        .values("id", "ano", "data_inicio")
    )
    dados["cartaz_url"] = edicao.cartaz_url
    zona = zona_da_festa(edicao.festa.distrito)
    dados["cartaz"] = sorted(
        edicao.cartaz.values("artista", "atividade", "inicio", "dia", "fonte"),
        key=lambda i: (
            i["dia"] or localdate(i["inicio"], zona),
            i["inicio"] is None,
            i["inicio"],
        ),
    )
    dados["semelhantes"] = semelhantes(edicao)
    dados["publicacoes"] = publicacoes(edicao, request.user)
    media = edicao.multimedia.order_by("pk")
    dados["videos"] = [m.video_url for m in media if m.video_url]
    dados["fotos"] = [m.fotografia.url for m in media if m.fotografia]
    if request.method == "GET" and not request.user.is_staff:
        contar_consulta(edicao, request.user)
    return Response(dados)


@never_cache
@api_view(["GET"])
def sugestoes(request):
    user = request.user
    perfil = getattr(user, "perfil", None)
    interesses = (
        set(perfil.interesses.values_list("nome", flat=True))
        if perfil
        else set()
    )
    guardadas = user.favoritos.filter(edicao__aprovada=True)
    apreciadas = user.avaliacao_set.filter(
        oculto=False,
        demonstracao=False,
        estrelas_globais__gte=4,
        edicao__aprovada=True,
    )
    anteriores = set()
    for grupo in (guardadas, apreciadas):
        anteriores.update(grupo.values_list("edicao__festa_id", flat=True))
        interesses.update(
            grupo.values_list("edicao__festa__categoria", flat=True)
        )
    categorias = {nome.casefold() for nome in interesses}
    futuras = com_notas(
        EdicaoFesta.objects.filter(
            aprovada=True, data_inicio__gt=localdate()
        ).select_related("festa")
    )

    def prioridade(edicao):
        pontos = 2 * (edicao.festa_id in anteriores)
        pontos += edicao.festa.categoria.casefold() in categorias
        return -pontos, edicao.data_inicio, edicao.pk

    return Response(
        ResultadoSerializer(
            sorted(futuras, key=prioridade)[:8], many=True
        ).data
    )


class DadosFesta(serializers.ModelSerializer):
    categoria = serializers.ChoiceField(
        choices=[
            "Romarias",
            "Festas populares",
            "Feiras",
            "Gastronomia",
            "Festivais",
        ]
    )

    class Meta:
        model = Festa
        fields = (
            "nome",
            "categoria",
            "distrito",
            "concelho",
            "localidade",
            "descricao",
        )


class DadosEdicao(serializers.ModelSerializer):
    class Meta:
        model = EdicaoFesta
        fields = (
            "data_inicio",
            "data_fim",
            "recinto",
            "preco",
            "latitude",
            "longitude",
        )

    def validate(self, attrs):
        if attrs["data_inicio"] > attrs["data_fim"]:
            raise serializers.ValidationError("Confirma as datas.")
        if not ANO_MINIMO <= attrs["data_inicio"].year <= ANO_MAXIMO:
            raise serializers.ValidationError(
                f"Escolhe um ano entre {ANO_MINIMO} e {ANO_MAXIMO}."
            )
        return attrs


@never_cache
@api_view(["GET", "POST", "PUT"])
@transaction.atomic
def gestao(request, pk=None):
    if not getattr(
        getattr(request.user, "perfil", None), "organizador_validado", False
    ):
        return Response(status=403)
    edicoes = EdicaoFesta.objects.filter(
        organizador=request.user
    ).select_related("festa")
    if request.method == "GET":
        return Response(
            ResultadoSerializer(com_notas(edicoes), many=True).data
        )
    if bool(pk) != (request.method == "PUT"):
        return Response(status=405)
    lote = isinstance(request.data, list)
    linhas = request.data if lote else [request.data]
    if not 1 <= len(linhas) <= 30 or (lote and pk):
        return Response({"detail": "Envia entre 1 e 30 festas."}, status=400)
    resultados = []
    por_ano = {}
    for indice, linha in enumerate(linhas, 1):
        try:
            with transaction.atomic():
                resultado = guardar_edicao(
                    linha, edicoes, request.user, pk, por_ano
                )
        except (serializers.ValidationError, IntegrityError) as erro:
            detalhe = getattr(erro, "detail", {"detail": "Edição repetida."})
            if lote:
                raise serializers.ValidationError(
                    {f"Festa {indice}": detalhe}
                ) from erro
            raise serializers.ValidationError(detalhe) from erro
        resultados.append(resultado)
    return Response(
        resultados if lote else resultados[0], status=200 if pk else 201
    )


def assinatura(nome, localidade, concelho, ano):
    partes = [
        re.sub(r"[\W_]+", " ", normalizar(s)).strip()
        for s in (nome, localidade, concelho)
    ]
    if not all(partes):
        raise serializers.ValidationError(
            {"detail": "Nome ou local inválido."}
        )
    return hashlib.sha256("|".join([*partes, str(ano)]).encode()).hexdigest()


def guardar_edicao(linha, edicoes, utilizador, pk, por_ano):
    antiga = get_object_or_404(edicoes, pk=pk) if pk else None
    dados = DadosEdicao(antiga, data=linha)
    dados.is_valid(raise_exception=True)
    if antiga:
        if antiga.cartaz.exclude(
            inicio__date__range=(
                dados.validated_data["data_inicio"],
                dados.validated_data["data_fim"],
            )
        ).exists():
            raise serializers.ValidationError(
                {"detail": "Revê as atuações fora das novas datas."}
            )
        festa = antiga.festa
    elif "festa" in linha:
        referencia = serializers.IntegerField(
            min_value=1, max_value=2**63 - 1
        ).run_validation(linha["festa"])
        festa = get_object_or_404(
            Festa.objects.filter(edicoes__organizador=utilizador).distinct(),
            pk=referencia,
        )
    else:
        nova = DadosFesta(data=linha)
        nova.is_valid(raise_exception=True)
        festa = Festa(**nova.validated_data)
    ano = dados.validated_data["data_inicio"].year
    chave = assinatura(festa.nome, festa.localidade, festa.concelho, ano)
    if ano not in por_ano:
        outras = EdicaoFesta.objects.filter(ano=ano).exclude(pk=pk)
        existentes = outras.values_list(
            "festa__nome", "festa__localidade", "festa__concelho", "ano"
        )
        por_ano[ano] = {assinatura(*item) for item in existentes.iterator()}
    if chave in por_ano[ano]:
        raise serializers.ValidationError(
            {"detail": "Já existe uma edição nesse ano."}
        )
    por_ano[ano].add(chave)
    if not festa.pk:
        festa.save()
    edicao = dados.save(
        festa=festa,
        ano=ano,
        organizador=utilizador,
        aprovada=False,
        chave_gestao=chave,
    )
    return {"id": edicao.pk, "aprovada": False}
