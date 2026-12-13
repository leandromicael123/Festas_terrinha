from django.urls import path

from . import views

urlpatterns = [
    path("publicacoes/<int:edicao_id>/", views.publicacoes),
    path("avaliacoes/<int:edicao_id>/", views.avaliacoes),
    path("avaliacao/<int:avaliacao_id>/resposta/", views.resposta_avaliacao),
    path("favoritos/", views.favoritos),
    path("favoritos/<int:edicao_id>/", views.remover_favorito),
    path("publicacoes/<int:post_id>/gostos/", views.gostos),
    path("publicacoes/<int:post_id>/comentarios/", views.comentarios),
    path("comentarios/<int:comentario_id>/", views.remover_comentario),
]
