from rest_framework import serializers

from .models import ItemCartaz, MediaEdicao


class HoraLocal(serializers.DateTimeField):
    def default_timezone(self):
        return self.context["zona"]


class ItemCartazSerializer(serializers.ModelSerializer):
    inicio = HoraLocal()

    class Meta:
        model = ItemCartaz
        fields = ("id", "edicao", "artista", "atividade", "inicio", "dia")
        # a edição não se lê do pedido: a view indica-a ao gravar
        read_only_fields = ("edicao", "dia")


class MediaEdicaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaEdicao
        fields = ("id", "edicao", "fotografia", "video_url")
        # a edição não se lê do pedido: a view indica-a ao gravar
        read_only_fields = ("edicao",)
