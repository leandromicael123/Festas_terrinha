FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .

FROM base AS producao
RUN pip install --no-cache-dir gunicorn==27.0.1 \
    && mkdir -p /dados /srv/media /srv/static \
    && chown -R 10001:10001 /dados /srv
USER 10001:10001
ENV DJANGO_SETTINGS_MODULE=config.producao
CMD ["sh", "arranque.sh"]

FROM base AS desenvolvimento
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
