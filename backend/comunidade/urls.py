from django.urls import path

from . import views

urlpatterns = [
    path("publicacoes/<int:edicao_id>/", views.publicacoes),
    path("avaliacoes/<int:edicao_id>/", views.avaliacoes),
    path("avaliacao/<int:avaliacao_id>/resposta/", views.resposta_avaliacao),
]
