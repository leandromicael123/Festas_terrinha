from django.contrib import admin

from .models import EdicaoFesta, Festa, ItemCartaz, MediaEdicao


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


@admin.register(EdicaoFesta)
class Edicoes(admin.ModelAdmin):
    list_display = ("festa", "ano", "data_inicio", "organizador", "aprovada")
    list_filter = ("aprovada", "ano", "festa__categoria")
    search_fields = ("festa__nome", "festa__concelho", "recinto")
    date_hierarchy = "data_inicio"
    actions = ["aprovar"]

    @admin.action(permissions=["change"], description="Aprovar edições")
    def aprovar(self, request, queryset):
        queryset.filter(organizador__perfil__organizador_validado=True).update(
            aprovada=True
        )
