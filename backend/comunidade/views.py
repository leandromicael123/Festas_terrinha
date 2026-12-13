from django.db import IntegrityError, transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from catalogo.models import EdicaoFesta
from .models import Avaliacao, ComentarioPost, Favorito, LikePost, Post
from .serializers import *

# limites que o formulário do React também anuncia
MAX_TEXTO = 2000  # caracteres de um texto
MAX_FOTOS = 6  # fotografias de uma publicação
MAX_BYTES_FOTO = 5 * 1024 * 1024  # 5 MB por fotografia

# etiquetas que quem avalia pode escolher; a API envia esta lista ao formulário
ETIQUETAS = ["Boa música", "Boa comida", "Preços justos", "Bem organizado", "Fácil de chegar", "Para famílias"]


# Publicações de uma edição: qualquer pessoa lê, só quem tem sessão publica
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def publicacoes(request, edicao_id):
    try:
        edicao = EdicaoFesta.objects.get(pk=edicao_id, aprovada=True)
    except EdicaoFesta.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        # da mais recente para a mais antiga, sem as que a moderação ocultou
        lista = edicao.publicacoes.filter(oculto=False).order_by("-data", "-id")
        # o autor, o seu perfil e as fotografias vêm juntos, em vez de uma consulta por publicação
        lista = lista.select_related("user__perfil").prefetch_related("fotos")
        serializer = PostSerializer(lista, many=True)
        return Response(serializer.data)
    elif request.method == "POST":
        ficheiros = request.FILES.getlist("fotografias")
        serializer = PostSerializer(data=request.data)
        if len(ficheiros) <= MAX_FOTOS and serializer.is_valid():
            # um formulário envia as mudanças de linha como "\r\n"; guarda-se só "\n"
            texto = serializer.validated_data["texto"].replace("\r\n", "\n")
            # as fotografias são todas validadas antes de se gravar alguma coisa
            fotos = []
            for ficheiro in ficheiros:
                foto = MediaPostSerializer(data={"fotografia": ficheiro})
                if foto.is_valid() and ficheiro.size <= MAX_BYTES_FOTO:
                    fotos.append(foto)
            # só se grava se o texto couber e nenhuma fotografia tiver sido recusada;
            # assim, uma publicação recusada não deixa registos nem ficheiros em disco
            if len(texto) <= MAX_TEXTO and len(fotos) == len(ficheiros):
                # o autor vem da sessão e a edição vem do endereço, nunca do corpo do pedido
                post = serializer.save(user=request.user, edicao=edicao, texto=texto)
                for foto in fotos:
                    foto.save(post=post)
                return Response(status=status.HTTP_201_CREATED)
    return Response(status=status.HTTP_400_BAD_REQUEST)


# só o organizador validado de uma edição responde às avaliações dessa edição
def organizador_validado(utilizador, edicao):
    validado = hasattr(utilizador, "perfil") and utilizador.perfil.organizador_validado
    return validado and edicao.organizador == utilizador


# as etiquetas têm de ser uma lista, sem repetições, só com textos da lista ETIQUETAS
def etiquetas_validas(etiquetas):
    if not isinstance(etiquetas, list):
        return False
    for etiqueta in etiquetas:
        if etiqueta not in ETIQUETAS or etiquetas.count(etiqueta) > 1:
            return False
    return True


# Avaliações de uma edição: qualquer pessoa lê, só quem tem sessão avalia
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def avaliacoes(request, edicao_id):
    try:
        edicao = EdicaoFesta.objects.get(pk=edicao_id, aprovada=True)
    except EdicaoFesta.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        # da mais recente para a mais antiga, sem as que a moderação ocultou
        lista = edicao.avaliacoes.filter(oculta=False).order_by("-id")
        # o autor e o seu perfil vêm juntos, em vez de uma consulta por avaliação
        lista = lista.select_related("user__perfil")
        serializer = AvaliacaoSerializer(lista, many=True)
        return Response({
            "media_estrelas": edicao.media_estrelas(),
            "medias_aspetos": edicao.medias_aspetos(),
            "etiquetas_possiveis": ETIQUETAS,
            "avaliacoes": serializer.data,
        })
    elif request.method == "POST":
        # a organização responde às avaliações da sua edição; não a avalia
        if edicao.organizador == request.user:
            return Response(status=status.HTTP_403_FORBIDDEN)
        serializer = AvaliacaoSerializer(data=request.data)
        if serializer.is_valid():
            dados = serializer.validated_data
            # um formulário envia as mudanças de linha como "\r\n"; guarda-se só "\n"
            comentario = dados.get("comentario", "").replace("\r\n", "\n")
            fotografia = dados.get("fotografia")
            fotografia_aceite = fotografia is None or fotografia.size <= MAX_BYTES_FOTO
            if etiquetas_validas(dados.get("etiquetas", [])) and len(comentario) <= MAX_TEXTO and fotografia_aceite:
                # Cada conta avalia uma edição uma só vez: o modelo tem essa restrição e, à segunda avaliação,
                # a base de dados dá IntegrityError, mesmo que os dois pedidos cheguem ao mesmo tempo.
                # A avaliação é gravada primeiro sem a fotografia, para que uma avaliação recusada
                # não deixe nenhum ficheiro em disco.
                try:
                    with transaction.atomic():
                        # o autor vem da sessão e a edição vem do endereço, nunca do corpo do pedido
                        avaliacao = serializer.save(user=request.user, edicao=edicao, comentario=comentario, fotografia="")
                except IntegrityError:
                    return Response(status=status.HTTP_400_BAD_REQUEST)
                if fotografia is not None:
                    avaliacao.fotografia = fotografia
                    avaliacao.save()
                return Response(status=status.HTTP_201_CREATED)
    return Response(status=status.HTTP_400_BAD_REQUEST)


# Resposta do organizador a uma avaliação da sua edição
@api_view(["PUT"])
def resposta_avaliacao(request, avaliacao_id):
    try:
        avaliacao = Avaliacao.objects.get(pk=avaliacao_id, oculta=False)
    except Avaliacao.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if not organizador_validado(request.user, avaliacao.edicao):
        return Response(status=status.HTTP_403_FORBIDDEN)
    serializer = RespostaSerializer(avaliacao, data=request.data)
    if serializer.is_valid():
        resposta = serializer.validated_data.get("resposta", "").replace("\r\n", "\n")
        # a resposta não pode ir vazia e tem o limite dos outros textos
        if resposta != "" and len(resposta) <= MAX_TEXTO:
            serializer.save(resposta=resposta)
            return Response(status=status.HTTP_204_NO_CONTENT)
    return Response(status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def favoritos(request):
    if request.method == "GET":
        lista = Favorito.objects.filter(user=request.user)
        serializer = FavoritoSerializer(lista, many=True)
        return Response(serializer.data)
    serializer = FavoritoSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    edicao = serializer.validated_data["edicao"]
    if Favorito.objects.filter(user=request.user, edicao=edicao).exists():
        return Response({"msg": "a edição já está nos favoritos"}, status=status.HTTP_400_BAD_REQUEST)
    serializer.save(user=request.user)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def remover_favorito(request, edicao_id):
    favorito = Favorito.objects.filter(user=request.user, edicao=edicao_id)
    if not favorito.exists():
        return Response({"msg": "favorito não encontrado"}, status=status.HTTP_404_NOT_FOUND)
    favorito.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def gostos(request, post_id):
    post = Post.objects.filter(pk=post_id, oculto=False).first()
    if post is None:
        return Response({"msg": "publicação não encontrada"}, status=status.HTTP_404_NOT_FOUND)
    if request.method == "POST":
        if LikePost.objects.filter(post=post, user=request.user).exists():
            return Response({"msg": "já deste gosto nesta publicação"}, status=status.HTTP_400_BAD_REQUEST)
        LikePost.objects.create(post=post, user=request.user)
    elif request.method == "DELETE":
        LikePost.objects.filter(post=post, user=request.user).delete()
    total = post.gostos.count()
    gostei = request.user.is_authenticated and post.gostos.filter(user=request.user).exists()
    return Response({"total": total, "gostei": gostei})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def comentarios(request, post_id):
    post = Post.objects.filter(pk=post_id, oculto=False).first()
    if post is None:
        return Response({"msg": "publicação não encontrada"}, status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        lista = post.comentarios.order_by("data")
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
    comentario = ComentarioPost.objects.filter(pk=comentario_id, user=request.user).first()
    if comentario is None:
        return Response({"msg": "comentário não encontrado"}, status=status.HTTP_404_NOT_FOUND)
    comentario.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
