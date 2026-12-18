import json
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from catalogo.agenda.entidades import associar
from catalogo.models import EdicaoFesta, Festa

FICHEIRO = Path(__file__).resolve().parents[2] / "calendario2026.json"


class Command(BaseCommand):
    help = "Acrescenta o calendário de 2026 sem alterar edições existentes."

    @transaction.atomic
    def handle(self, *args, **options):
        arquivo, criado = get_user_model().objects.get_or_create(
            username="arquivo_terrinha",
            defaults={"is_active": False},
        )
        if criado:
            arquivo.set_unusable_password()
            arquivo.save(update_fields=["password"])
        elif arquivo.is_active or arquivo.has_usable_password():
            raise CommandError("A conta de arquivo já tem acesso.")

        dados = json.loads(FICHEIRO.read_text(encoding="utf-8"))
        novas = 0
        for ordem, registo in enumerate(dados, 1):
            edicao = registo.pop("edicao")
            local = registo.pop("localidade")
            festa, _ = Festa.objects.get_or_create(
                nome=registo.pop("nome"),
                localidade=local,
                defaults={"concelho": local, **registo},
            )
            if festa.edicoes.filter(ano=2026).exists():
                continue
            nova = EdicaoFesta(
                festa=festa,
                ano=2026,
                organizador=arquivo,
                aprovada=True,
                destaque=ordem,
                **edicao,
            )
            associar(nova)
            nova.full_clean()
            nova.save()
            novas += 1
        self.stdout.write(f"Edições de 2026 adicionadas: {novas}")
