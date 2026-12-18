from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import SimpleRouter

from catalogo import organizadores
from catalogo.gestao import ficha, gestao, sugestoes
from catalogo.views import EdicaoPublicaViewSet
from comunidade.interacoes import favorito, favoritos
from comunidade.views import avaliacoes, denunciar, responder
from contas.views import interesses, pedir_validacao, perfil, registo, sessao

router = SimpleRouter()
router.register("edicoes", EdicaoPublicaViewSet, basename="edicao")

urlpatterns = [
    path("api/contas/perfil/", perfil),
    path("api/contas/interesses/", interesses),
    path("api/catalogo/", include("catalogo.urls_cartaz")),
    path("api/comunidade/", include("comunidade.urls")),
    path("api/contas/validacao/", pedir_validacao),
    path("api/catalogo/gestao/", gestao),
    path("api/catalogo/gestao/pagina/", organizadores.editar_pagina),
    path("api/catalogo/gestao/<int:pk>/painel/", organizadores.painel_edicao),
    path(
        "api/catalogo/gestao/<int:pk>/comentarios/<int:comentario>/",
        organizadores.remover_comentario,
    ),
    path(
        "api/catalogo/organizadores/<str:tipo>-<int:pk>/",
        organizadores.pagina_publica,
    ),
    path("api/catalogo/edicoes/<int:pk>/clique/", organizadores.clique),
    path("api/catalogo/gestao/<int:pk>/", gestao),
    path("api/catalogo/sugestoes/", sugestoes),
    path("api/catalogo/edicoes/<int:pk>/ficha/", ficha),
    path("api/catalogo/festas/<int:pk>/", ficha, {"por_festa": True}),
    path("api/denuncias/<str:tipo>/<int:pk>/", denunciar),
    path("api/avaliacoes/<int:pk>/resposta/", responder),
    path("api/contas/favoritos/", favoritos, {"ids": True}),
    path("api/contas/favoritos/<int:edicao_id>/", favorito),
    path("admin/", admin.site.urls),
    path("api/contas/sessao/", sessao),
    path("api/contas/registo/", registo),
    path("api/catalogo/edicoes/<int:pk>/avaliacoes/", avaliacoes),
    path("api/catalogo/", include(router.urls)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
