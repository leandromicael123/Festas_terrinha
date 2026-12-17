"""Acrescenta programas com fontes e edições confirmadas ao arquivo."""

import json
from datetime import datetime
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.timezone import localdate

from catalogo.fontes import consultar_apis
from catalogo.models import EdicaoFesta, ItemCartaz

FICHEIRO = Path(__file__).resolve().parents[2] / "programas.json"


def adicionar_horarios(edicao, programa):
    total = 0
    existentes = set(edicao.cartaz.values_list("inicio", flat=True))
    for linha in programa["horarios"]:
        inicio = datetime.fromisoformat(linha["inicio"])
        if not edicao.data_inicio <= localdate(inicio) <= edicao.data_fim:
            raise CommandError(f"Data fora da edição {edicao.pk}.")
        if inicio in existentes:
            continue
        item = ItemCartaz(
            edicao=edicao,
            atividade=linha["atividade"],
            artista=linha["artista"],
            fonte=linha.get("fonte", programa["fonte"]),
            inicio=inicio,
        )
        item.full_clean()
        item.save()
        existentes.add(inicio)
        total += 1
    return total


def adicionar_edicao(base, dados):
    ano = int(dados["data_inicio"][:4])
    if not base.aprovada or base.festa.edicoes.filter(ano=ano).exists():
        return 0
    campos = (
        "festa_id", "organizador_id", "recinto", "latitude", "longitude",
        "autor_foto", "fonte_foto", "licenca", "url_licenca",
    )
    nova = EdicaoFesta(
        ano=ano, aprovada=True, preco=None, **dados,
        **{campo: getattr(base, campo) for campo in campos},
    )
    nova.full_clean()
    nova.save()
    return 1


class Command(BaseCommand):
    help = "Acrescenta horários e edições sem substituir dados existentes."

    def add_arguments(self, parser):
        parser.add_argument("--online", action="store_true")
        parser.add_argument("--simular", action="store_true")

    def handle(self, *args, **options):
        dados = json.loads(FICHEIRO.read_text(encoding="utf-8"))
        cartazes = dados["cartazes"]
        if options["online"]:
            cartazes = consultar_apis(cartazes)
            self.stdout.write("APIs de Viana e Barcelos verificadas.")
        with transaction.atomic():
            arquivo = {
                e.capa: e for e in EdicaoFesta.objects.filter(
                    ano=2026, organizador__username="arquivo_terrinha",
                    organizador__is_active=False,
                ).select_related("festa")
            }
            if not arquivo:
                raise CommandError("Executa primeiro carregar_2026.")
            horarios = edicoes = 0
            for capa, programa in cartazes.items():
                if capa in arquivo and arquivo[capa].aprovada:
                    horarios += adicionar_horarios(arquivo[capa], programa)
            for edicao in dados["edicoes"]:
                if edicao["capa"] in arquivo:
                    base = arquivo[edicao["capa"]]
                    edicoes += adicionar_edicao(base, edicao)
            if options["simular"]:
                transaction.set_rollback(True)
                self.stdout.write("Simulação sem gravar.")
        self.stdout.write(
            f"Novos horários: {horarios}. Novas edições: {edicoes}."
        )
