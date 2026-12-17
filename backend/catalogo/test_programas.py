from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.utils.timezone import localtime

from .fontes import consultar_apis, extrair_hora
from .models import EdicaoFesta, ItemCartaz


class ProgramasTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_2026", stdout=StringIO())

    def importar(self, **opcoes):
        call_command("carregar_programas", stdout=StringIO(), **opcoes)

    def test_importacao_repetida_anos_e_pesquisa(self):
        self.importar(simular=True)
        self.assertFalse(ItemCartaz.objects.exists())
        self.importar()
        self.importar()
        self.assertEqual(ItemCartaz.objects.count(), 45)
        self.assertEqual(EdicaoFesta.objects.count(), 14)
        self.assertEqual(
            EdicaoFesta.objects.filter(cartaz__isnull=False).distinct().count(),
            12,
        )
        self.assertFalse(ItemCartaz.objects.filter(fonte="").exists())
        self.assertFalse(
            EdicaoFesta.objects.filter(ano=2027, preco__isnull=False).exists()
        )
        dados = self.client.get(
            "/api/catalogo/edicoes/pesquisa/", {"q": "augusto canario"}
        ).json()
        self.assertEqual(dados["total"], 1)
        self.assertEqual(dados["resultados"][0]["capa"], "agonia")
        item = ItemCartaz.objects.get(artista="Tony Carreira")
        self.assertEqual(localtime(item.inicio).strftime("%d %H:%M"),
                         "24 00:20")

    def test_areas_para_mudar_de_ano_sem_mostrar_edicoes_por_aprovar(self):
        self.importar()
        EdicaoFesta.objects.filter(ano=2027, capa="flor").update(
            aprovada=False
        )
        dados = self.client.get(
            "/api/catalogo/edicoes/pesquisa/", {"ano": 2027}
        ).json()
        self.assertEqual(dados["anos"], [2026, 2027])
        self.assertEqual(dados["distritos"], ["Faro"])
        areas = {
            (a["ano"], a["festa__concelho"]) for a in dados["areas"]
        }
        self.assertIn((2026, "Funchal"), areas)
        self.assertNotIn((2027, "Funchal"), areas)
        self.assertIn((2027, "Portimão"), areas)

    def test_nao_republica_nem_substitui(self):
        self.importar()
        item = ItemCartaz.objects.get(artista="Mariza")
        item.artista = "Atualização da organização"
        item.save()
        EdicaoFesta.objects.filter(capa="flor", ano=2027).update(
            aprovada=False
        )
        self.importar()
        self.assertFalse(ItemCartaz.objects.filter(artista="Mariza").exists())
        self.assertFalse(
            EdicaoFesta.objects.get(capa="flor", ano=2027).aprovada
        )

    @patch("catalogo.fontes.obter_fonte", side_effect=CommandError("rede"))
    def test_erro_da_api_nao_faz_importacao_parcial(self, consulta):
        with self.assertRaises(CommandError):
            self.importar(online=True)
        consulta.assert_called_once()
        self.assertFalse(ItemCartaz.objects.exists())
        self.assertEqual(EdicaoFesta.objects.count(), 12)

    def test_extracao_respeita_o_dia_e_recusa_alteracoes(self):
        texto = "18 ago — 19h Música 19 ago — 20h30 Palco Música"
        self.assertEqual(extrair_hora(texto, "19", "Música"), "20:30")
        with self.assertRaises(CommandError):
            extrair_hora(texto, "17", "Música")
        item = {
            "inicio": "2026-08-19T20:30:00+01:00", "artista": "Música"
        }
        programas = {
            "agonia": {"horarios": [item]},
            "cruzes": {"horarios": []},
        }
        with patch("catalogo.fontes.obter_fonte", return_value=texto):
            self.assertEqual(consultar_apis(programas), programas)
            item["inicio"] = "2026-08-19T21:30:00+01:00"
            with self.assertRaises(CommandError):
                consultar_apis(programas)
