from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


NOTAS = [MinValueValidator(1), MaxValueValidator(5)]


# nome público de uma conta; se a conta não tiver perfil, usa o username
def nome_publico(user):
    if hasattr(user, "perfil"):
        return user.perfil.nome_publico
    return user.username


class Avaliacao(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    edicao = models.ForeignKey("catalogo.EdicaoFesta", on_delete=models.CASCADE, related_name="avaliacoes")
    estrelas_globais = models.PositiveSmallIntegerField(validators=NOTAS)
    musica = models.PositiveSmallIntegerField(null=True, blank=True, validators=NOTAS)
    gastronomia = models.PositiveSmallIntegerField(null=True, blank=True, validators=NOTAS)
    precos = models.PositiveSmallIntegerField(null=True, blank=True, validators=NOTAS)
    organizacao = models.PositiveSmallIntegerField(null=True, blank=True, validators=NOTAS)
    acessos = models.PositiveSmallIntegerField(null=True, blank=True, validators=NOTAS)
    etiquetas = models.JSONField(default=list, blank=True)
    comentario = models.TextField(blank=True)
    fotografia = models.ImageField(upload_to="avaliacoes/", blank=True)
    # resposta do organizador da edição
    resposta = models.TextField(blank=True)
    # uma avaliação oculta pela moderação deixa de aparecer e de contar para as médias
    oculta = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=models.Q(estrelas_globais__range=(1, 5)), name="avaliacao_global_1_a_5"),
            # cada conta avalia uma edição uma só vez
            models.UniqueConstraint(fields=["user", "edicao"], name="avaliacao_unica_por_conta"),
        ]

    def autor_nome(self):
        return nome_publico(self.user)


class Post(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    edicao = models.ForeignKey("catalogo.EdicaoFesta", on_delete=models.CASCADE, related_name="publicacoes")
    texto = models.TextField()
    data = models.DateTimeField(auto_now_add=True)
    # uma publicação oculta pela moderação deixa de aparecer na lista
    oculto = models.BooleanField(default=False)

    def autor_nome(self):
        return nome_publico(self.user)

    # endereços das fotografias da publicação
    def lista_fotos(self):
        lista = []
        for media in self.fotos.all():
            lista.append(media.fotografia.url)
        return lista


class MediaPost(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="fotos")
    fotografia = models.ImageField(upload_to="publicacoes/")


class ComentarioPost(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comentarios")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    texto = models.TextField()
    data = models.DateTimeField(auto_now_add=True)

    def autor_nome(self):
        return nome_publico(self.user)


class LikePost(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="gostos")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["post", "user"], name="gosto_unico_por_conta")]


class Favorito(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favoritos")
    edicao = models.ForeignKey("catalogo.EdicaoFesta", on_delete=models.CASCADE)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "edicao"], name="favorito_unico_por_conta")]
