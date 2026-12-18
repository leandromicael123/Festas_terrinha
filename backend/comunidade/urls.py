from django.urls import path

from . import interacoes

urlpatterns = [
    path("publicacoes/<int:edicao_id>/", interacoes.publicacoes),
    path("publicacoes/<int:post_id>/gostos/", interacoes.gostos),
    path("publicacoes/<int:post_id>/comentarios/", interacoes.comentarios),
    path("comentarios/<int:comentario_id>/", interacoes.remover_comentario),
]
