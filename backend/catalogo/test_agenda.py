import json
from datetime import date
from io import StringIO
from unittest.mock import Mock, patch
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase, TestCase

from .agenda.cliente import ROMARIA, Cliente, verificar_url
from .agenda.importar import PASTA, guardar
from .agenda.portugal import ler_cartaz, ler_romaria
from .models import EdicaoFesta, ItemCartaz
from .semelhantes import afinidade, semelhantes


class FonteTests(SimpleTestCase):
    def test_api_paginada_e_origem_fixa(self):
        cliente = Cliente()
        cliente.paginas_totais = "2"
        cliente.ler = Mock(side_effect=['[{"id": 1}]', '[{"id": 2}]'])
        paginas = cliente.paginas(ROMARIA, "festa", "id", "", 1)
        self.assertEqual(list(paginas), [{"id": 1}, {"id": 2}])
        self.assertIn("&page=2", cliente.ler.call_args.args[0])
        with self.assertRaises(ValueError):
            verificar_url(ROMARIA + ".invalid/l/festa/", ROMARIA)
        with self.assertRaises(ValueError):
            verificar_url("http://aromariadeportugal.pt/l/", ROMARIA)

    def test_nao_publicar_estimativas_ou_datas_divergentes(self):
        evento = {"fonte": "agenda", "ini": "2027-01-03", "verificado": False}
        registo = {
            "link": ROMARIA + "/l/teste/",
            "meta": {"ar_datas": json.dumps({"2027": evento})},
        }
        ficha = Mock()
        self.assertIsNone(ler_romaria(registo, 2027, ficha))
        ficha.assert_not_called()
        evento["verificado"] = True
        registo["meta"]["ar_datas"] = json.dumps({"2027": evento})
        ficha.return_value = (
            '<script type="application/ld+json">'
            '{"@type":"Event","startDate":"2027-02-01"}</script>'
        )
        with self.assertRaises(ValueError):
            ler_romaria(registo, 2027, ficha)

    def test_programa_atravessa_meia_noite(self):
        html = (
            "Programa</h2><h3>5 de agosto</h3>"
            "<li>22:30 – Concerto com Ana</li>"
            "<li>00:20 – DJ Carlos</li><li>Missa</li>"
            "<li>Cancelado</li>"
        )
        a, b, c = ler_cartaz(html, 2027, "fonte")
        self.assertEqual(a["artista"], "Ana")
        self.assertEqual(b["dia"], "2027-08-06")
        self.assertEqual(c["hora"], "")


class AgendaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for comando in ["carregar_2026", "carregar_programas"]:
            call_command(comando, stdout=StringIO())
        call_command("sincronizar_agenda", arquivo=True, stdout=StringIO())
        cls.arquivo = get_user_model().objects.get(username="arquivo_terrinha")
        eventos = json.loads(
            (PASTA / "edicoes2027.json").read_text(encoding="utf-8")
        )
        cls.dados = next(e for e in eventos if e["id"] == "alive")
        cls.alive = EdicaoFesta.objects.get(chave_externa="2027-alive")

    def test_descoberta_percorre_todas_as_edicoes_sem_repetir(self):
        url = "/api/catalogo/edicoes/pesquisa/"
        inicio = self.client.get(url, {"todos": 1}).json()
        self.assertEqual(inicio["total"], 93)
        amostras = inicio["categorias"]
        self.assertEqual(len(amostras), 20)
        self.assertEqual(len({f["festa"] for f in amostras}), 20)
        self.assertEqual(len({f["categoria"] for f in amostras}), 5)
        self.assertEqual(len(inicio["resultados"]), 12)
        ids = {e["id"] for e in inicio["resultados"]}
        for pagina in range(2, 9):
            dados = self.client.get(url, {"todos": 1, "pagina": pagina}).json()
            self.assertEqual(dados["categorias"], [])
            ids.update(e["id"] for e in dados["resultados"])
        self.assertEqual(len(ids), 93)
        self.assertEqual(len(dados["resultados"]), 9)
        for campo in [{"ano": 2027}, {"inicio": "2027-01-01"}]:
            resposta = self.client.get(url, {"todos": 1, **campo})
            self.assertEqual(resposta.status_code, 400)

    def test_cobertura_fontes_e_pesquisa(self):
        ano = EdicaoFesta.objects.filter(ano=2027, aprovada=True)
        self.assertEqual(ano.count(), 81)
        self.assertEqual(
            ano.order_by().values("festa__distrito").distinct().count(), 20
        )
        self.assertFalse(ano.filter(capa="").exists())
        self.assertFalse(ano.filter(fonte_foto="").exists())
        self.assertEqual(ano.exclude(cartaz_url="").count(), 26)
        cartaz = ItemCartaz.objects.filter(edicao__ano=2027)
        self.assertEqual(cartaz.count(), 243)
        self.assertEqual(cartaz.filter(inicio__isnull=False).count(), 158)
        lista = self.client.get(
            "/api/catalogo/edicoes/pesquisa/",
            {"ano": "2027", "q": "Paris Paloma"},
        ).json()
        self.assertEqual(lista["resultados"][0]["id"], self.alive.pk)

    def test_api_hora_em_falta_e_hora_local(self):
        url = f"/api/catalogo/edicoes/{self.alive.pk}/ficha/"
        programa = self.client.get(url).json()["cartaz"]
        self.assertIsNone(programa[0]["inicio"])
        self.assertEqual(programa[0]["dia"], "2027-07-08")
        baile = ItemCartaz.objects.filter(
            edicao__festa__distrito="Açores", inicio__isnull=False
        ).first()
        local = baile.inicio.astimezone(ZoneInfo("Atlantic/Azores"))
        self.assertEqual(local.date(), date(2027, 2, 5))
        self.assertEqual(local.hour, 23)

    def test_repeticao_atualizacao_e_edicao_manual(self):
        def importar(**alteracoes):
            return guardar({**self.dados, **alteracoes}, 2027, self.arquivo)

        primeiro = self.alive.cartaz.first().pk
        self.assertEqual(importar(), "iguais")
        self.assertEqual(primeiro, self.alive.cartaz.first().pk)
        self.assertEqual(importar(programa=[]), "preservadas")
        self.assertEqual(importar(recinto="Outro recinto"), "atualizadas")
        call_command("sincronizar_agenda", arquivo=True, stdout=StringIO())
        self.alive.refresh_from_db()
        self.assertEqual(self.alive.recinto, "Outro recinto")
        self.alive.recinto = "Edição local"
        self.alive.save()
        self.assertEqual(importar(), "preservadas")
        self.alive.refresh_from_db()
        self.assertEqual(self.alive.recinto, "Edição local")

    def test_dados_invalidos_nao_substituem_a_ficha(self):
        for campos in [
            {"data_fim": "2028-07-14"},
            {"latitude": 0},
            {"cartaz_url": "https://example.org/falso"},
        ]:
            with self.assertRaises(ValueError):
                guardar({**self.dados, **campos}, 2027, self.arquivo)
        self.assertEqual(
            self.alive.cartaz.count(), len(self.dados["programa"])
        )

    @patch.object(Cliente, "paginas", side_effect=TimeoutError)
    def test_falha_das_quatro_fontes_preserva_a_agenda(self, paginas):
        with self.assertRaises(CommandError):
            call_command("sincronizar_agenda", stderr=StringIO())
        self.assertEqual(paginas.call_count, 4)
        self.assertTrue(self.alive.cartaz.exists())

    def test_sugestoes_distintas_com_limite_de_consultas(self):
        descartada = EdicaoFesta.objects.get(chave_externa="2027-romaria-274")
        descartada.aprovada = False
        descartada.save()
        atual = EdicaoFesta.objects.select_related("festa").get(
            pk=self.alive.pk
        )
        with self.assertNumQueries(3):
            escolhas = semelhantes(atual)
        self.assertEqual(len(escolhas), 6)
        self.assertEqual(len({s["concelho"] for s in escolhas}), 6)
        for escolha in escolhas:
            self.assertEqual(escolha["ano"], 2027)
            self.assertNotIn(escolha["id"], (atual.pk, descartada.pk))
            self.assertTrue(escolha["motivo"])
        atual.elenco = [ItemCartaz(artista="Exemplo")]
        self.assertEqual(
            afinidade(atual, {"exemplo"}, atual)[1], "Artistas em comum"
        )
