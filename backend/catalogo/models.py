from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from comunidade.notas import classificar, visiveis


class ConsultasDiarias(models.Model):
    """Pedidos de fichas públicas, sem guardar identificação ou posição."""

    dia = models.DateField(primary_key=True)
    total = models.PositiveIntegerField(default=0)


class PaginaOrganizador(models.Model):
    conta = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="pagina_festas",
    )
    nome = models.CharField(max_length=120)
    localidade = models.CharField(max_length=120, blank=True)
    descricao = models.TextField(max_length=1000, blank=True)
    site = models.URLField(blank=True)
    cor = models.CharField(max_length=16, default="verde")
    blocos = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.nome


class Festa(models.Model):
    nome = models.CharField(max_length=160)
    localidade = models.CharField(max_length=120)
    concelho = models.CharField(max_length=120)
    distrito = models.CharField(max_length=120)
    categoria = models.CharField(max_length=80)
    descricao = models.TextField(blank=True)

    def __str__(self):
        return self.nome


class EdicaoFesta(models.Model):
    externa = models.ForeignKey(
        PaginaOrganizador,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        limit_choices_to={"conta__isnull": True},
        verbose_name="Organização externa",
    )
    chave_gestao = models.CharField(
        max_length=64, unique=True, null=True, editable=False
    )
    festa = models.ForeignKey(
        Festa, on_delete=models.CASCADE, related_name="edicoes"
    )
    organizador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="edicoes_organizadas",
    )
    ano = models.PositiveSmallIntegerField()
    data_inicio = models.DateField()
    data_fim = models.DateField()
    recinto = models.CharField(max_length=180)
    latitude = models.DecimalField(
        max_digits=8,
        decimal_places=6,
        validators=[MinValueValidator(-90), MaxValueValidator(90)],
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        validators=[MinValueValidator(-180), MaxValueValidator(180)],
    )
    preco = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )
    destaque = models.PositiveSmallIntegerField(default=1000)
    fonte = models.URLField(blank=True, max_length=500)
    chave_externa = models.CharField(
        max_length=90, null=True, blank=True, unique=True
    )
    revisao_externa = models.CharField(max_length=64, blank=True)
    cartaz_url = models.URLField(blank=True, max_length=600)
    capa = models.SlugField(blank=True)
    autor_foto = models.CharField(max_length=180, blank=True)
    fonte_foto = models.URLField(blank=True, max_length=600)
    licenca = models.CharField(max_length=60, blank=True)
    url_licenca = models.URLField(blank=True)
    aprovada = models.BooleanField(default=False)

    class Meta:
        ordering = ["data_inicio", "pk"]
        indexes = [
            models.Index(fields=["ano", "aprovada", "data_inicio"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(data_fim__gte=models.F("data_inicio")),
                name="edicao_datas_validas",
            ),
            models.CheckConstraint(
                condition=models.Q(preco__gte=0), name="edicao_preco_valido"
            ),
        ]

    def __str__(self):
        return f"{self.festa} ({self.ano})"

    def notas_visiveis(self):
        return self.avaliacoes.filter(visiveis())

    def media_estrelas(self):
        return (
            classificar(EdicaoFesta.objects.filter(pk=self.pk))
            .get()
            .media_real
        )


class AtividadeEdicao(models.Model):
    edicao = models.ForeignKey(
        EdicaoFesta, on_delete=models.CASCADE, related_name="atividade"
    )
    dia = models.DateField()
    consultas = models.PositiveIntegerField(default=0)
    cliques = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["edicao", "dia"], name="atividade_por_edicao_dia"
            )
        ]


class ItemCartaz(models.Model):
    edicao = models.ForeignKey(
        EdicaoFesta, on_delete=models.CASCADE, related_name="cartaz"
    )
    artista = models.CharField(max_length=160, blank=True)
    atividade = models.CharField(max_length=180)
    inicio = models.DateTimeField(null=True, blank=True)
    dia = models.DateField(null=True, blank=True)
    fonte = models.URLField(max_length=500, blank=True)

    class Meta:
        ordering = ["inicio", "pk"]
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(inicio__isnull=False, dia__isnull=True)
                    | models.Q(inicio__isnull=True, dia__isnull=False)
                ),
                name="cartaz_hora_ou_dia",
            ),
        ]


class MediaEdicao(models.Model):
    edicao = models.ForeignKey(
        EdicaoFesta, on_delete=models.CASCADE, related_name="multimedia"
    )
    fotografia = models.ImageField(upload_to="edicoes/", blank=True)
    video_url = models.URLField(blank=True)
