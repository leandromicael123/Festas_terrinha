from django.core.management.base import BaseCommand
from django.db import transaction

from catalogo.agenda.entidades import associar
from catalogo.models import EdicaoFesta


class Command(BaseCommand):
    help = "Associa as organizações identificadas no arquivo local."

    @transaction.atomic
    def handle(self, *args, **options):
        total = 0
        for edicao in EdicaoFesta.objects.filter(
            organizador__username="arquivo_terrinha",
            organizador__is_active=False,
            externa=None,
        ):
            associar(edicao)
            if edicao.externa_id:
                edicao.save(update_fields=["externa"])
                total += 1
        self.stdout.write(f"Edições associadas: {total}")
