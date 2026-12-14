from django.urls import path

from . import interacoes, views

urlpatterns = [
    path("publicacoes/<int:edicao_id>/", interacoes.publicacoes),
    path("avaliacoes/<int:pk>/", views.avaliacoes),
    path("avaliacao/<int:pk>/resposta/", views.responder),
    path("favoritos/", interacoes.favoritos),
    path("favoritos/<int:edicao_id>/", interacoes.favorito),
    path("publicacoes/<int:post_id>/gostos/", interacoes.gostos),
    path("publicacoes/<int:post_id>/comentarios/", interacoes.comentarios),
    path("comentarios/<int:comentario_id>/", interacoes.remover_comentario),
]
