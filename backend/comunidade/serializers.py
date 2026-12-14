from rest_framework import serializers

from .models import Avaliacao, ComentarioPost, Favorito, MediaPost, Post

ETIQUETAS = [
    "Boa música",
    "Boa comida",
    "Preços justos",
    "Bem organizado",
    "Fácil de chegar",
    "Para famílias",
]


class ComAutor(serializers.ModelSerializer):
    autor_nome = serializers.SerializerMethodField()

    def get_autor_nome(self, item):
        return getattr(
            getattr(item.user, "perfil", None),
            "nome_publico",
            item.user.username,
        )


class PostSerializer(ComAutor):
    # "fotos" é o related_name de MediaPost: sem "source", o DRF devolvia os
    # ids das fotografias
    fotos = serializers.SerializerMethodField()

    def get_fotos(self, post):
        return [foto.fotografia.url for foto in post.fotos.all()]

    class Meta:
        model = Post
        fields = (
            "id",
            "user",
            "edicao",
            "texto",
            "data",
            "autor_nome",
            "fotos",
        )
        # o autor e a edição não se leem do pedido: a view indica-os ao gravar
        read_only_fields = ("user", "edicao")


class MediaPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaPost
        # a publicação a que a fotografia pertence é indicada pela view, ao
        # gravar
        fields = ("id", "fotografia")


class AvaliacaoSerializer(ComAutor):
    def get_autor_nome(self, item):
        return getattr(
            getattr(item.user, "perfil", None), "nome_publico", "Participante"
        )

    def validate_fotografia(self, foto):
        if foto.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Limite de 5 MB.")
        return foto

    def validate_etiquetas(self, valores):
        if not isinstance(valores, list) or any(
            v not in ETIQUETAS or valores.count(v) != 1 for v in valores
        ):
            raise serializers.ValidationError("Etiquetas inválidas.")
        return valores

    def validate_comentario(self, valor):
        texto = valor.replace("\r\n", "\n")
        if len(texto) > 1000:
            raise serializers.ValidationError("Limite de 1000 caracteres.")
        return texto

    class Meta:
        model = Avaliacao
        fields = (
            "id",
            "user",
            "edicao",
            "estrelas_globais",
            "musica",
            "gastronomia",
            "precos",
            "organizacao",
            "acessos",
            "etiquetas",
            "comentario",
            "fotografia",
            "autor_nome",
            "resposta",
        )
        # o autor e a edição são indicados pela view ao gravar;
        # a resposta é escrita pelo organizador, em pedido próprio
        read_only_fields = ("user", "edicao", "resposta")


class FavoritoSerializer(serializers.ModelSerializer):
    nome_festa = serializers.CharField(
        source="edicao.festa.nome", read_only=True
    )

    class Meta:
        model = Favorito
        fields = ("id", "edicao", "nome_festa")


class ComentarioSerializer(ComAutor):
    texto = serializers.CharField(max_length=1000)

    class Meta:
        model = ComentarioPost
        fields = ("id", "post", "user", "autor_nome", "texto", "data")
        read_only_fields = ("post", "user")
