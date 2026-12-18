from math import isfinite

from django.core.files.storage import default_storage
from rest_framework import serializers

from .models import EdicaoFesta

ANO_MINIMO = 1900
ANO_MAXIMO = 2200


class EdicaoSerializer(serializers.ModelSerializer):
    nome_festa = serializers.CharField(source="festa.nome", read_only=True)
    localidade = serializers.CharField(
        source="festa.localidade", read_only=True
    )
    latitude = serializers.FloatField(read_only=True)
    longitude = serializers.FloatField(read_only=True)

    class Meta:
        model = EdicaoFesta
        fields = (
            "id",
            "festa",
            "nome_festa",
            "localidade",
            "organizador",
            "ano",
            "data_inicio",
            "data_fim",
            "recinto",
            "latitude",
            "longitude",
            "preco",
            "aprovada",
        )


class ResultadoSerializer(EdicaoSerializer):
    notas = serializers.SerializerMethodField()
    foto_organizacao = serializers.SerializerMethodField()

    def get_foto_organizacao(self, edicao):
        if edicao.foto_organizacao:
            return default_storage.url(edicao.foto_organizacao)
        return None

    def get_notas(self, edicao):
        return {
            "media": edicao.media_real,
            "total": edicao.reais,
            "demonstracao": bool(edicao.exemplos),
        }

    categoria = serializers.CharField(source="festa.categoria")
    distrito = serializers.CharField(source="festa.distrito")
    concelho = serializers.CharField(source="festa.concelho")
    descricao = serializers.CharField(source="festa.descricao")

    class Meta(EdicaoSerializer.Meta):
        fields = EdicaoSerializer.Meta.fields + (
            "notas",
            "foto_organizacao",
            "categoria",
            "distrito",
            "concelho",
            "descricao",
            "fonte",
            "capa",
            "autor_foto",
            "fonte_foto",
            "licenca",
            "url_licenca",
        )


class PesquisaSerializer(serializers.Serializer):
    todos = serializers.BooleanField(default=False)
    proximas = serializers.BooleanField(default=False)
    perto = serializers.RegexField(
        r"^[0-9]{1,15}(,[0-9]{1,15}){0,999}$", required=False
    )
    vista = serializers.ChoiceField(
        choices=("lista", "agenda"), default="lista"
    )
    ano = serializers.IntegerField(
        min_value=ANO_MINIMO, max_value=ANO_MAXIMO, required=False
    )
    concelho = serializers.CharField(max_length=120, required=False)
    nota = serializers.FloatField(min_value=1, max_value=5, required=False)
    q = serializers.CharField(max_length=100, required=False, allow_blank=True)
    categoria = serializers.CharField(max_length=80, required=False)
    distrito = serializers.CharField(max_length=120, required=False)
    inicio = serializers.DateField(required=False)
    fim = serializers.DateField(required=False)
    entrada = serializers.ChoiceField(
        choices=["livre", "paga"],
        required=False,
    )
    ordem = serializers.ChoiceField(
        choices=["destaques", "data", "nome", "preco"],
        default="destaques",
    )
    favoritos = serializers.BooleanField(default=False)
    ids = serializers.RegexField(
        r"^[0-9]{1,15}(,[0-9]{1,15}){0,99}$", required=False
    )
    pagina = serializers.IntegerField(min_value=1, max_value=10000, default=1)

    def validate(self, attrs):
        if "nota" in attrs and not isfinite(attrs["nota"]):
            raise serializers.ValidationError("Indique uma nota válida.")
        guardadas = attrs["favoritos"] or "ids" in attrs
        if attrs["proximas"]:
            if guardadas:
                raise serializers.ValidationError("Período inválido.")
            attrs["todos"] = True
            if "ordem" not in self.initial_data:
                attrs["ordem"] = "data"
        if attrs["todos"] and any(
            chave in attrs for chave in ("ano", "inicio", "fim")
        ):
            raise serializers.ValidationError("Indique um único período.")
        if (
            (not guardadas and not attrs["todos"])
            or "inicio" in attrs
            or "fim" in attrs
        ):
            attrs.setdefault("ano", 2026)
        if len(attrs.get("q", "").split()) > 12:
            raise serializers.ValidationError("Indique até 12 palavras.")
        for campo in ("inicio", "fim"):
            if campo in attrs and attrs[campo].year != attrs["ano"]:
                raise serializers.ValidationError(
                    "Escolha datas do ano selecionado."
                )
        if "inicio" in attrs and "fim" in attrs:
            if attrs["fim"] < attrs["inicio"]:
                raise serializers.ValidationError("Intervalo inválido.")
        return attrs
