from django.contrib import admin

from .models import Interesse, PerfilUtilizador

admin.site.register(Interesse)


@admin.register(PerfilUtilizador)
class Perfis(admin.ModelAdmin):
    list_display = (
        "nome_publico",
        "user",
        "pediu_validacao",
        "organizador_validado",
    )
    list_filter = ("pediu_validacao", "organizador_validado")
    search_fields = ("nome_publico", "user__username", "user__email")
    actions = ["validar"]

    @admin.action(permissions=["change"], description="Validar organizadores")
    def validar(self, request, queryset):
        queryset.filter(pediu_validacao=True).update(
            organizador_validado=True, pediu_validacao=False
        )
