from rest_framework import serializers

from .models import Avaliacao, ComentarioPost, Favorito, MediaPost, Post


class PostSerializer(serializers.ModelSerializer):
    # "fotos" é o related_name de MediaPost: sem "source", o DRF devolvia os ids das fotografias
    fotos = serializers.ReadOnlyField(source="lista_fotos")

    class Meta:
        model = Post
        fields = ("id", "user", "edicao", "texto", "data", "autor_nome", "fotos")
        # o autor e a edição não se leem do pedido: a view indica-os ao gravar
        read_only_fields = ("user", "edicao")


class MediaPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaPost
        # a publicação a que a fotografia pertence é indicada pela view, ao gravar
        fields = ("id", "fotografia")


class AvaliacaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Avaliacao
        fields = (
            "id", "user", "edicao", "estrelas_globais", "musica", "gastronomia", "precos",
            "organizacao", "acessos", "etiquetas", "comentario", "fotografia", "autor_nome", "resposta",
        )
        # o autor e a edição são indicados pela view ao gravar;
        # a resposta é escrita pelo organizador, em pedido próprio
        read_only_fields = ("user", "edicao", "resposta")


class RespostaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Avaliacao
        fields = ("resposta",)


class FavoritoSerializer(serializers.ModelSerializer):
    nome_festa = serializers.CharField(source="edicao.festa.nome", read_only=True)

    class Meta:
        model = Favorito
        fields = ("id", "edicao", "nome_festa")


class ComentarioSerializer(serializers.ModelSerializer):
    autor = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = ComentarioPost
        fields = ("id", "post", "autor", "texto", "data")
        read_only_fields = ("post",)
