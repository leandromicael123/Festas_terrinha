from django.urls import path

from . import views

urlpatterns = [
    path("publicacoes/<int:edicao_id>/", views.publicacoes),
]
