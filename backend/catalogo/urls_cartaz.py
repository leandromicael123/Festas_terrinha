from django.urls import path

from . import views_cartaz

urlpatterns = [
    path("cartaz/<int:edicao_id>/", views_cartaz.cartaz),
    path("itemcartaz/<int:item_id>/", views_cartaz.item_cartaz),
    path("multimedia/<int:edicao_id>/", views_cartaz.multimedia),
    path("mediaedicao/<int:media_id>/", views_cartaz.media_edicao),
]
