"""Importar agendas de festas, por API ou da última recolha revista."""

import json
import time
from collections import Counter
from contextlib import nullcontext

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import DatabaseError, close_old_connections, transaction

from catalogo.agenda.cliente import Cliente
from catalogo.agenda.importar import PASTA, guardar
from catalogo.agenda.palcos import concertos
from catalogo.agenda.portugal import ERROS, recolher


class Command(BaseCommand):
    help = "Sincroniza o catálogo de 2027 sem substituir decisões locais."

    def add_arguments(self, parser):
        modo = parser.add_mutually_exclusive_group()
        modo.add_argument("--arquivo", action="store_true")
        modo.add_argument("--continuo", action="store_true")
        parser.add_argument("--simular", action="store_true")

    def handle(self, *args, **opcoes):
        while True:
            try:
                self.sincronizar(opcoes)
            except (CommandError, DatabaseError) as erro:
                if not opcoes["continuo"]:
                    raise
                self.stderr.write(str(erro))
            if not opcoes["continuo"]:
                return
            close_old_connections()
            time.sleep(86400)

    def sincronizar(self, opcoes):
        ano = 2027
        ficheiro = PASTA / "edicoes2027.json"
        if opcoes["arquivo"]:
            dados = json.loads(ficheiro.read_text(encoding="utf-8"))
        else:
            cliente = Cliente()
            dados = recolher(cliente, ano, self.stderr.write)
            dados.extend(concertos(cliente, ano, self.stderr.write))
        if not dados:
            raise CommandError("Sem eventos válidos. Catálogo preservado.")
        arquivo = (
            get_user_model()
            .objects.filter(username="arquivo_terrinha", is_active=False)
            .first()
        )
        if not arquivo or arquivo.has_usable_password():
            raise CommandError("Verifica a conta de carregar_2026.")
        contagem = Counter()
        with transaction.atomic() if opcoes["simular"] else nullcontext():
            for registo in dados:
                try:
                    resultado = guardar(
                        registo, ano, arquivo, apenas_novas=opcoes["arquivo"]
                    )
                except (*ERROS, ValidationError) as erro:
                    self.stderr.write(f"{registo.get('id')}: {erro}")
                    contagem["inválidas"] += 1
                else:
                    contagem[resultado] += 1
            if opcoes["simular"]:
                transaction.set_rollback(True)
                self.stdout.write("Simulação sem gravar.")
        self.stdout.write(f"Agenda de {ano}: {dict(contagem)}")
        if contagem["inválidas"] == len(dados):
            raise CommandError("Nenhum evento válido recebido.")
