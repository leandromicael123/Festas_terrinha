from rest_framework import serializers

from .models import Interesse, PerfilUtilizador


class InteresseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Interesse
        fields = ("id", "nome")


class PerfilSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = PerfilUtilizador
        fields = ("id", "username", "nome_publico", "fotografia", "biografia",
                  "localidade_preferida", "interesses", "organizador_validado")
        read_only_fields = ("organizador_validado",)