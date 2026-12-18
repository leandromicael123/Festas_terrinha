"""Servidor local Playwright com base SQLite em memória, isolada da equipa."""

import os
import tempfile
from datetime import date
from unittest.mock import patch

import django
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import call_command


def main():
    os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
    settings.DATABASES["default"]["NAME"] = ":memory:"
    pasta = tempfile.TemporaryDirectory()
    settings.MEDIA_ROOT = pasta.name
    django.setup()
    call_command("migrate", interactive=False, verbosity=0)
    call_command("carregar_2026")
    call_command("carregar_programas")
    call_command("carregar_avaliacoes_demo")
    from catalogo.models import EdicaoFesta
    from comunidade.models import Avaliacao
    from contas.models import PerfilUtilizador

    # Reservar uma edição para testar as opiniões locais e as restantes
    # para os percursos com participantes reais e o estado vazio.
    Avaliacao.objects.filter(demonstracao=True).exclude(
        edicao__capa="obidos"
    ).delete()
    gestor = get_user_model().objects.create_user(
        "organizador_teste", password="so-para-teste"
    )
    PerfilUtilizador.objects.create(
        user=gestor, nome_publico="Organização", organizador_validado=True
    )
    get_user_model().objects.create_user("visitante", password="so-para-teste")
    admin = get_user_model().objects.create_superuser(
        "admin_teste", password="so-para-teste"
    )
    Avaliacao.objects.create(
        edicao=EdicaoFesta.objects.get(capa="antonio", ano=2026),
        user=admin,
        estrelas_globais=5,
        comentario="Opinião da conta de teste.",
    )
    # A pesquisa testa o início do calendário. As sugestões pessoais
    # simulam o fim do ano, quando só restam as duas edições de 2027.
    with (
        patch("catalogo.views.localdate", return_value=date(2026, 4, 30)),
        patch("catalogo.painel.localdate", return_value=date(2026, 4, 30)),
        patch("catalogo.gestao.localdate", return_value=date(2026, 12, 16)),
    ):
        call_command(
            "runserver",
            "127.0.0.1:18000",
            use_reloader=False,
            use_threading=False,
        )


if __name__ == "__main__":
    main()
