from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from .models import Favorito, LikePost, Post
from .serializers import FavoritoSerializer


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
    post = Post.objects.filter(pk=post_id).first()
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