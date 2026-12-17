"""Django servido unicamente pelo proxy HTTPS da rede privada do Compose."""

import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

from .settings import *  # noqa: F403
from .settings import DATABASES, SECRET_KEY

if len(SECRET_KEY) < 50 or len(set(SECRET_KEY)) < 5:
    raise ImproperlyConfigured("Defina uma chave aleatória de produção.")

DEBUG = False
ALLOWED_HOSTS = [os.environ.get("FESTAS_HOST", "localhost")]
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
# Só ativar após confirmar HTTPS em todo o domínio e subdomínios.
SECURE_HSTS_PRELOAD = os.environ.get("FESTAS_HSTS_COMPLETO") == "1"
SECURE_HSTS_INCLUDE_SUBDOMAINS = SECURE_HSTS_PRELOAD
SECURE_HSTS_SECONDS = 31536000 if SECURE_HSTS_PRELOAD else 3600
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
STATIC_ROOT = Path("/srv/static")
MEDIA_ROOT = Path("/srv/media")
DATABASES["default"]["NAME"] = Path("/dados/db.sqlite3")
DATABASES["default"]["OPTIONS"] = {"timeout": 15}
