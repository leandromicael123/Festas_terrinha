from django.contrib import admin

from .models import EdicaoFesta, Festa, ItemCartaz, MediaEdicao

admin.site.register([Festa, ItemCartaz, MediaEdicao])


@admin.register(EdicaoFesta)
class Edicoes(admin.ModelAdmin):
    list_display = ("festa", "ano", "data_inicio", "organizador", "aprovada")
    list_filter = ("aprovada", "ano")
    actions = ["aprovar"]

    @admin.action(permissions=["change"], description="Aprovar edições")
    def aprovar(self, request, queryset):
        queryset.filter(organizador__perfil__organizador_validado=True).update(
            aprovada=True
        )
