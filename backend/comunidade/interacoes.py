from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import (
    IsAuthenticated,
    IsAuthenticatedOrReadOnly,
)
from rest_framework.response import Response

from catalogo.models import EdicaoFesta

from .models import ComentarioPost, Favorito, LikePost, Post
from .serializers import (
    ComentarioSerializer,
    FavoritoSerializer,
    MediaPostSerializer,
    PostSerializer,
)

# limites que o formulário do React também anuncia
MAX_TEXTO = 2000  # caracteres de um texto
MAX_FOTOS = 6  # fotografias de uma publicação
MAX_BYTES_FOTO = 5 * 1024 * 1024  # 5 MB por fotografia


# Publicações de uma edição: qualquer pessoa lê, só quem tem sessão publica
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
@transaction.atomic
def publicacoes(request, edicao_id):
    try:
        edicao = EdicaoFesta.objects.get(pk=edicao_id, aprovada=True)
    except EdicaoFesta.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        # da mais recente para a mais antiga, sem as que a moderação ocultou
        lista = edicao.publicacoes.filter(oculto=False).order_by(
            "-data", "-id"
        )
        # o autor, o seu perfil e as fotografias vêm juntos, em vez de uma
        # consulta por publicação
        lista = lista.select_related("user__perfil").prefetch_related("fotos")
        serializer = PostSerializer(lista, many=True)
        return Response(serializer.data)
    elif request.method == "POST":
        ficheiros = request.FILES.getlist("fotografias")
        serializer = PostSerializer(data=request.data)
        if len(ficheiros) <= MAX_FOTOS and serializer.is_valid():
            # um formulário envia as mudanças de linha como "\r\n"; guarda-se
            # só "\n"
            texto = serializer.validated_data["texto"].replace("\r\n", "\n")
            # as fotografias são todas validadas antes de se gravar alguma
            # coisa
            fotos = []
            for ficheiro in ficheiros:
                foto = MediaPostSerializer(data={"fotografia": ficheiro})
                if foto.is_valid() and ficheiro.size <= MAX_BYTES_FOTO:
                    fotos.append(foto)
            # só se grava se o texto couber e nenhuma fotografia tiver sido
            # recusada;
            # assim, uma publicação recusada não deixa registos nem ficheiros
            # em disco
            if len(texto) <= MAX_TEXTO and len(fotos) == len(ficheiros):
                # o autor vem da sessão e a edição vem do endereço, nunca do
                # corpo do pedido
                post = serializer.save(
                    user=request.user, edicao=edicao, texto=texto
                )
                for foto in fotos:
                    foto.save(post=post)
                return Response(status=status.HTTP_201_CREATED)
    return Response(status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def favoritos(request):
    if request.method == "GET":
        lista = Favorito.objects.filter(
            user=request.user, edicao__aprovada=True
        ).select_related("edicao__festa")
        # Os cartões só precisam dos identificadores das edições guardadas.
        detalhes = request.query_params.get("detalhes", "0")
        if detalhes not in ("0", "1"):
            return Response(status=status.HTTP_400_BAD_REQUEST)
        if detalhes == "0":
            return Response(list(lista.values_list("edicao_id", flat=True)))
        serializer = FavoritoSerializer(lista, many=True)
        return Response(serializer.data)
    serializer = FavoritoSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    edicao = serializer.validated_data["edicao"]
    if not edicao.aprovada:
        return Response(status=404)
    favorito, criado = Favorito.objects.get_or_create(
        user=request.user, edicao=edicao
    )
    if not criado:
        return Response(
            {"msg": "a edição já está nos favoritos"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(
        FavoritoSerializer(favorito).data, status=status.HTTP_201_CREATED
    )


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def favorito(request, edicao_id):
    edicao = get_object_or_404(EdicaoFesta, pk=edicao_id, aprovada=True)
    if request.method == "PUT":
        Favorito.objects.get_or_create(user=request.user, edicao=edicao)
    else:
        request.user.favoritos.filter(edicao=edicao).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def gostos(request, post_id):
    post = Post.objects.filter(
        pk=post_id, oculto=False, edicao__aprovada=True
    ).first()
    if post is None:
        return Response(
            {"msg": "publicação não encontrada"},
            status=status.HTTP_404_NOT_FOUND,
        )
    if request.method == "POST":
        _, criado = LikePost.objects.get_or_create(
            post=post, user=request.user
        )
        if not criado:
            return Response(
                {"msg": "já deste gosto nesta publicação"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    elif request.method == "DELETE":
        LikePost.objects.filter(post=post, user=request.user).delete()
    total = post.gostos.count()
    gostei = (
        request.user.is_authenticated
        and post.gostos.filter(user=request.user).exists()
    )
    return Response({"total": total, "gostei": gostei})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def comentarios(request, post_id):
    post = Post.objects.filter(
        pk=post_id, oculto=False, edicao__aprovada=True
    ).first()
    if post is None:
        return Response(
            {"msg": "publicação não encontrada"},
            status=status.HTTP_404_NOT_FOUND,
        )
    if request.method == "GET":
        lista = (
            post.comentarios.filter(oculto=False)
            .select_related("user__perfil")
            .order_by("data", "id")
        )
        serializer = ComentarioSerializer(lista, many=True)
        return Response(serializer.data)
    serializer = ComentarioSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    serializer.save(user=request.user, post=post)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def remover_comentario(request, comentario_id):
    comentario = ComentarioPost.objects.filter(
        pk=comentario_id,
        user=request.user,
        oculto=False,
        post__oculto=False,
        post__edicao__aprovada=True,
    ).first()
    if comentario is None:
        return Response(
            {"msg": "comentário não encontrado"},
            status=status.HTTP_404_NOT_FOUND,
        )
    comentario.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
