#!/bin/sh
set -eu
python manage.py check --deploy
python manage.py migrate --noinput
python manage.py collectstatic --noinput --verbosity 0
python manage.py carregar_2026
python manage.py carregar_programas
python manage.py sincronizar_agenda --arquivo
exec gunicorn config.wsgi:application --bind 0.0.0.0:8000 \
    --workers 2 --timeout 45 --no-control-socket
