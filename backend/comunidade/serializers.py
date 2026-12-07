from rest_framework import serializers

from .models import Favorito


class FavoritoSerializer(serializers.ModelSerializer):
    nome_festa = serializers.CharField(source="edicao.festa.nome", read_only=True)

    class Meta:
        model = Favorito
        fields = ("id", "edicao", "nome_festa")