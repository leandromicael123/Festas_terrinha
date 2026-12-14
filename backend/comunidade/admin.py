from django.contrib import admin

from .models import (
    Avaliacao,
    ComentarioPost,
    Denuncia,
    Favorito,
    LikePost,
    MediaPost,
    Post,
)

admin.site.register(
    [Avaliacao, Post, MediaPost, ComentarioPost, LikePost, Favorito]
)


@admin.register(Denuncia)
class Moderacao(admin.ModelAdmin):
    list_display = ("data", "autor", "motivo", "conteudo", "decidida")
    list_filter = ("decidida",)
    actions = ["ocultar", "manter"]

    def has_add_permission(self, request):
        return False

    def get_readonly_fields(self, request, obj=None):
        return [f.name for f in self.model._meta.fields] + ["conteudo"]

    @admin.display(description="Conteúdo")
    def conteudo(self, denuncia):
        alvo = denuncia.alvo
        if isinstance(alvo, Avaliacao):
            return f"{alvo.estrelas_globais}/5 {alvo.comentario}"
        return alvo.texto

    @admin.action(permissions=["change"], description="Ocultar conteúdo")
    def ocultar(self, request, queryset):
        for denuncia in queryset.filter(decidida=False):
            alvo = denuncia.alvo
            alvo.oculto = True
            alvo.save(update_fields=["oculto"])
            denuncia.decidida = True
            denuncia.save(update_fields=["decidida"])

    @admin.action(permissions=["change"], description="Manter conteúdo")
    def manter(self, request, queryset):
        queryset.update(decidida=True)
