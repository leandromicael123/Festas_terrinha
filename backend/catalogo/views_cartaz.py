from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .fusos import zona_da_festa
from .models import EdicaoFesta, ItemCartaz, MediaEdicao
from .serializers_cartaz import ItemCartazSerializer, MediaEdicaoSerializer

# limite que o editor do React também anuncia
MAX_BYTES_FOTO = 5 * 1024 * 1024  # 5 MB por fotografia


# uma edição por aprovar só é visível para o seu organizador
def pode_ver(utilizador, edicao):
    return edicao.aprovada or edicao.organizador == utilizador


# só o organizador validado de uma edição altera o cartaz e a multimédia dessa
# edição
def pode_editar(utilizador, edicao):
    validado = (
        hasattr(utilizador, "perfil")
        and utilizador.perfil.organizador_validado
    )
    return validado and edicao.organizador == utilizador


def contexto(edicao):
    return {"zona": zona_da_festa(edicao.festa.distrito)}


def dentro_da_edicao(inicio, edicao):
    dia = timezone.localdate(inicio, zona_da_festa(edicao.festa.distrito))
    return edicao.data_inicio <= dia and dia <= edicao.data_fim


# Cartaz de uma edição: qualquer pessoa lê, só o organizador acrescenta
# atuações
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def cartaz(request, edicao_id):
    try:
        edicao = EdicaoFesta.objects.get(pk=edicao_id)
    except EdicaoFesta.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if not pode_ver(request.user, edicao):
        return Response(status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        serializer = ItemCartazSerializer(
            edicao.cartaz.all(), many=True, context=contexto(edicao)
        )
        return Response(serializer.data)
    elif request.method == "POST":
        if not pode_editar(request.user, edicao):
            return Response(status=status.HTTP_403_FORBIDDEN)
        serializer = ItemCartazSerializer(
            data=request.data, context=contexto(edicao)
        )
        if serializer.is_valid() and dentro_da_edicao(
            serializer.validated_data["inicio"], edicao
        ):
            # a edição vem do endereço, nunca do corpo do pedido
            serializer.save(edicao=edicao)
            return Response(status=status.HTTP_201_CREATED)
    return Response(status=status.HTTP_400_BAD_REQUEST)


# Alterar ou apagar uma atuação do cartaz
@api_view(["PUT", "DELETE"])
def item_cartaz(request, item_id):
    try:
        item = ItemCartaz.objects.get(pk=item_id)
    except ItemCartaz.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if not pode_editar(request.user, item.edicao):
        return Response(status=status.HTTP_403_FORBIDDEN)
    if request.method == "PUT":
        serializer = ItemCartazSerializer(
            item, data=request.data, context=contexto(item.edicao)
        )
        # a atuação continua na mesma edição e tem de ficar dentro dos dias
        # dessa edição
        if serializer.is_valid() and dentro_da_edicao(
            serializer.validated_data["inicio"], item.edicao
        ):
            serializer.save(dia=None)
            return Response(status=status.HTTP_204_NO_CONTENT)
    elif request.method == "DELETE":
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    return Response(status=status.HTTP_400_BAD_REQUEST)


# Fotografias e vídeos de uma edição: qualquer pessoa vê, só o organizador
# acrescenta
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedOrReadOnly])
def multimedia(request, edicao_id):
    try:
        edicao = EdicaoFesta.objects.get(pk=edicao_id)
    except EdicaoFesta.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if not pode_ver(request.user, edicao):
        return Response(status=status.HTTP_404_NOT_FOUND)
    if request.method == "GET":
        serializer = MediaEdicaoSerializer(edicao.multimedia.all(), many=True)
        return Response(serializer.data)
    elif request.method == "POST":
        if not pode_editar(request.user, edicao):
            return Response(status=status.HTTP_403_FORBIDDEN)
        serializer = MediaEdicaoSerializer(data=request.data)
        if serializer.is_valid():
            fotografia = serializer.validated_data.get("fotografia")
            video_url = serializer.validated_data.get("video_url", "")
            # cada registo é uma fotografia (até 5 MB) ou o endereço http ou
            # https de um vídeo:
            # nem os dois, nem nenhum
            so_fotografia = (
                fotografia is not None
                and video_url == ""
                and fotografia.size <= MAX_BYTES_FOTO
            )
            # a comparação faz-se em minúsculas: "HTTPS://..." também é um
            # endereço https
            em_minusculas = video_url.lower()
            so_video = fotografia is None and (
                em_minusculas.startswith("http://")
                or em_minusculas.startswith("https://")
            )
            if so_fotografia or so_video:
                # a edição vem do endereço, nunca do corpo do pedido
                serializer.save(edicao=edicao)
                return Response(status=status.HTTP_201_CREATED)
    return Response(status=status.HTTP_400_BAD_REQUEST)


# Apagar uma fotografia ou um vídeo da edição
@api_view(["DELETE"])
def media_edicao(request, media_id):
    try:
        media = MediaEdicao.objects.get(pk=media_id)
    except MediaEdicao.DoesNotExist:
        return Response(status=status.HTTP_404_NOT_FOUND)
    if not pode_editar(request.user, media.edicao):
        return Response(status=status.HTTP_403_FORBIDDEN)
    # apagar o registo não apaga o ficheiro: a fotografia é retirada do disco
    # primeiro
    if media.fotografia:
        media.fotografia.delete(save=False)
    media.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
