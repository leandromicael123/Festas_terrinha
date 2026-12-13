from rest_framework import serializers

from .models import ItemCartaz, MediaEdicao


class ItemCartazSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemCartaz
        fields = ("id", "edicao", "artista", "atividade", "inicio")
        # a edição não se lê do pedido: a view indica-a ao gravar
        read_only_fields = ("edicao",)


class MediaEdicaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaEdicao
        fields = ("id", "edicao", "fotografia", "video_url")
        # a edição não se lê do pedido: a view indica-a ao gravar
        read_only_fields = ("edicao",)
