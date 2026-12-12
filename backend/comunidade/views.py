from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from catalogo.models import EdicaoFesta
from .serializers import *

# limites que o formulário do React também anuncia
MAX_TEXTO = 2000  # caracteres de um texto
MAX_FOTOS = 6  # fotografias de uma publicação
MAX_BYTES_FOTO = 5 * 1024 * 1024  # 5 MB por fotografia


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
