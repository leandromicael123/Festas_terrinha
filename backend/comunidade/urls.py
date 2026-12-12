from django.urls import path

from . import views

urlpatterns = [
    path("favoritos/", views.favoritos),
    path("favoritos/<int:edicao_id>/", views.remover_favorito),
    path("publicacoes/<int:post_id>/gostos/", views.gostos),
    path("publicacoes/<int:post_id>/comentarios/", views.comentarios),
    path("comentarios/<int:comentario_id>/", views.remover_comentario),
]