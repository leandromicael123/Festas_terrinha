from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Prefetch
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from catalogo.models import EdicaoFesta, MediaEdicao

from .models import Avaliacao, ComentarioPost, Denuncia, LikePost, Post
from .notas import ASPETOS, classificar
from .serializers import ETIQUETAS, AvaliacaoSerializer


def com_notas(edicoes):
    fotos = (
        MediaEdicao.objects.filter(edicao_id=OuterRef("pk"))
        .exclude(fotografia="")
        .order_by("pk")
    )
    return classificar(edicoes).annotate(
        foto_organizacao=fotos.values("fotografia")[:1],
    )


def apresentar(nota, leitor):
    perfil = getattr(nota.user, "perfil", None)
    return {
        **AvaliacaoSerializer(nota).data,
        "nome": perfil.nome_publico if perfil else "Participante",
        "estrelas": nota.estrelas_globais,
        "aspetos": {campo: getattr(nota, campo) for campo in ASPETOS},
        "resposta": nota.resposta,
        "comentario": nota.comentario,
        "minha": nota.user_id == leitor.pk,
        "demonstracao": nota.demonstracao,
    }


def guardar_nota(request, edicao):
    user = request.user
    if edicao.organizador_id == user.pk:
        return Response(status=403)
    anterior = edicao.avaliacoes.filter(user=user).first()
    if anterior and (anterior.oculto or anterior.demonstracao):
        return Response(status=403)
    criar = request.method == "POST"
    if criar and anterior:
        return Response(status=400)
    dados = AvaliacaoSerializer(anterior, data=request.data)
    dados.is_valid(raise_exception=True)
    try:
        with transaction.atomic():
            nota = dados.save(user=user, edicao=edicao)
    except IntegrityError:
        return Response(status=400)
    return Response(apresentar(nota, user), status=201 if criar else 200)


@never_cache
@api_view(["GET", "POST", "PUT", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def avaliacoes(request, pk):
    edicao = get_object_or_404(
        classificar(EdicaoFesta.objects.all()), pk=pk, aprovada=True
    )
    user = request.user
    if request.method == "DELETE":
        edicao.avaliacoes.filter(
            user=user, demonstracao=False, oculto=False
        ).delete()
        return Response(status=204)
    if request.method != "GET":
        return guardar_nota(request, edicao)
    notas = edicao.notas_visiveis().select_related("user__perfil")
    medias = {aspeto: getattr(edicao, "media_" + aspeto) for aspeto in ASPETOS}
    minha = None
    if user.is_authenticated:
        minha = notas.filter(user=user).first()
    paginador = PageNumberPagination()
    paginador.page_size = 8
    pagina = paginador.paginate_queryset(
        notas.order_by("-pk"),
        request,
    )
    return Response(
        {
            "aspetos": medias,
            "medias_aspetos": medias,
            "media_estrelas": edicao.media_real,
            "exemplos": edicao.exemplos,
            "total": paginador.page.paginator.count,
            "etiquetas_possiveis": ETIQUETAS,
            "minha": apresentar(minha, user) if minha else None,
            "avaliacoes": [apresentar(nota, user) for nota in pagina],
            "paginas": paginador.page.paginator.num_pages,
        }
    )


def publicacoes(edicao, leitor):
    """Partilha a mesma moderação entre a ficha pública e o painel."""
    comentarios = (
        ComentarioPost.objects.filter(oculto=False)
        .select_related("user__perfil")
        .order_by("data", "pk")
    )
    itens = (
        edicao.publicacoes.filter(oculto=False)
        .select_related("user__perfil")
        .prefetch_related(
            "fotos", Prefetch("comentarios", queryset=comentarios)
        )
        .annotate(
            total=Count("gostos"),
            gostei=Exists(
                LikePost.objects.filter(
                    user_id=leitor.pk, post_id=OuterRef("pk")
                )
            ),
        )
    )
    return [
        {
            "id": publicacao.pk,
            "texto": publicacao.texto,
            "data": publicacao.data,
            "fotos": [foto.fotografia.url for foto in publicacao.fotos.all()],
            "total": publicacao.total,
            "gostei": publicacao.gostei,
            "minha": leitor.pk == publicacao.user_id,
            "autor": getattr(
                getattr(publicacao.user, "perfil", None),
                "nome_publico",
                "Participante",
            ),
            "comentarios": [
                {
                    "id": comentario.pk,
                    "texto": comentario.texto,
                    "minha": leitor.pk == comentario.user_id,
                    "autor": getattr(
                        getattr(comentario.user, "perfil", None),
                        "nome_publico",
                        "Participante",
                    ),
                }
                for comentario in publicacao.comentarios.all()
            ],
        }
        for publicacao in itens.order_by("-data")
    ]


@api_view(["POST"])
def denunciar(request, tipo, pk):
    modelos = {
        "post": Post.objects.filter(edicao__aprovada=True),
        "comentario": ComentarioPost.objects.filter(
            post__oculto=False, post__edicao__aprovada=True
        ),
        "avaliacao": Avaliacao.objects.filter(edicao__aprovada=True),
    }
    if not isinstance(request.data, dict):
        return Response(status=400)
    campo = serializers.CharField(max_length=500)
    motivo = campo.run_validation(request.data.get("motivo"))
    if tipo not in modelos:
        return Response(status=404)
    alvo = get_object_or_404(modelos[tipo], pk=pk, oculto=False)
    # Repetir uma denúncia em aberto não duplica o trabalho de moderação.
    Denuncia.objects.get_or_create(
        autor=request.user,
        decidida=False,
        **{tipo: alvo},
        defaults={"motivo": motivo},
    )
    return Response(status=204)


@api_view(["PUT"])
def responder(request, pk):
    nota = get_object_or_404(
        Avaliacao, pk=pk, oculto=False, edicao__aprovada=True
    )
    if nota.edicao.organizador_id != request.user.pk or not getattr(
        getattr(request.user, "perfil", None), "organizador_validado", False
    ):
        return Response(status=403)
    if not isinstance(request.data, dict):
        return Response(status=400)
    nota.resposta = serializers.CharField(max_length=2000).run_validation(
        request.data.get("texto", request.data.get("resposta"))
    )
    nota.save(update_fields=["resposta"])
    return Response(status=204)
