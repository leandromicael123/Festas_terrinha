from rest_framework import serializers

from .models import MediaPost, Post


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
