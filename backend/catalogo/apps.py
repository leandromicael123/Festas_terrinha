import unicodedata

from django.apps import AppConfig
from django.db.backends.signals import connection_created


def normalizar(texto):
    caracteres = unicodedata.normalize("NFD", texto.casefold())
    return "".join(
        c for c in caracteres if not unicodedata.combining(c) and c not in "'’"
    )


def preparar_pesquisa(sender, connection, **kwargs):
    if connection.vendor == "sqlite":
        connection.connection.create_function(
            "normalizar",
            1,
            normalizar,
            deterministic=True,
        )


class CatalogoConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "catalogo"

    def ready(self):
        connection_created.connect(preparar_pesquisa)
