from django import forms
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.db.models import Q

from .models import (
    EdicaoFesta,
    Festa,
    ItemCartaz,
    MediaEdicao,
    PaginaOrganizador,
)


@admin.register(Festa)
class Festas(admin.ModelAdmin):
    list_display = ("nome", "categoria", "concelho", "distrito")
    search_fields = ("nome", "concelho", "localidade")
    list_filter = ("categoria", "distrito")


@admin.register(ItemCartaz)
class Programa(admin.ModelAdmin):
    list_display = ("atividade", "artista", "edicao", "inicio", "dia")
    search_fields = ("atividade", "artista", "edicao__festa__nome")
    list_select_related = ("edicao__festa",)


@admin.register(MediaEdicao)
class Multimedia(admin.ModelAdmin):
    list_display = ("edicao", "fotografia", "video_url")
    list_select_related = ("edicao__festa",)
    search_fields = ("edicao__festa__nome",)


@admin.register(PaginaOrganizador)
class OrganizacoesExternas(admin.ModelAdmin):
    fields = ("nome", "localidade", "descricao", "site")
    list_display = ("nome", "localidade", "site")
    search_fields = ("nome", "localidade")

    def get_queryset(self, request):
        return super().get_queryset(request).filter(conta=None)


class FormEdicao(forms.ModelForm):
    class Meta:
        model = EdicaoFesta
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        campo = self.fields["organizador"]
        campo.required = False
        campo.queryset = get_user_model().objects.filter(
            Q(perfil__organizador_validado=True, is_active=True)
            | Q(username="arquivo_terrinha", is_active=False)
        )
        campo.help_text = (
            "Escolhe uma conta validada ou indica a organização externa "
            "no campo acima. Usa o botão + para registar o nome."
        )

    def clean(self):
        dados = super().clean()
        conta = dados.get("organizador")
        if conta and conta.is_active:
            if dados.get("externa"):
                self.add_error("externa", "Esta conta já tem página própria.")
        elif not dados.get("externa"):
            self.add_error("externa", "Indica a organização externa.")
        elif not conta:
            arquivo, criada = get_user_model().objects.get_or_create(
                username="arquivo_terrinha", defaults={"is_active": False}
            )
            if criada:
                arquivo.set_unusable_password()
                arquivo.save(update_fields=["password"])
            if arquivo.is_active or arquivo.has_usable_password():
                raise forms.ValidationError("Conta de arquivo inválida.")
            dados["organizador"] = arquivo
        return dados


@admin.register(EdicaoFesta)
class Edicoes(admin.ModelAdmin):
    form = FormEdicao
    list_select_related = ("festa", "organizador", "externa")
    list_display = (
        "festa",
        "ano",
        "data_inicio",
        "organizador",
        "externa",
        "aprovada",
    )
    list_filter = ("aprovada", "ano", "festa__categoria")
    search_fields = ("festa__nome", "festa__concelho", "recinto")
    date_hierarchy = "data_inicio"
    actions = ["aprovar"]

    @admin.action(permissions=["change"], description="Aprovar edições")
    def aprovar(self, request, queryset):
        queryset.filter(
            Q(organizador__perfil__organizador_validado=True)
            | Q(externa__isnull=False)
        ).update(aprovada=True)
