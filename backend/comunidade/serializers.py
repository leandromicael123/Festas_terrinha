from rest_framework import serializers

from .models import ComentarioPost, Favorito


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