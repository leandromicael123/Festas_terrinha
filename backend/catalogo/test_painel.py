from datetime import date, timedelta
from io import StringIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.management import call_command
from django.test import TestCase
from django.utils.timezone import localdate

from .models import ConsultasDiarias, EdicaoFesta

PESQUISA = "/api/catalogo/edicoes/pesquisa/"


class InicioTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for comando in ["carregar_2026", "carregar_programas"]:
            call_command(comando, stdout=StringIO())
        call_command("sincronizar_agenda", arquivo=True, stdout=StringIO())

    @patch("catalogo.views.localdate", return_value=date(2027, 1, 15))
    def test_categoria_proximas_e_paginacao(self, hoje):
        dados = {"proximas": 1}
        inicio = self.client.get(PESQUISA, dados).json()
        edicoes = EdicaoFesta.objects.filter(
            aprovada=True, data_inicio__gte=hoje()
        ).order_by("data_inicio", "pk")
        ids = list(edicoes.values_list("pk", flat=True))
        self.assertEqual(inicio["total"], len(ids))
        self.assertEqual([e["id"] for e in inicio["destaques"]], ids[:8])
        self.assertEqual(inicio["resultados"][0]["data_inicio"], "2027-01-15")
        vistas = []
        for pagina in range(1, (len(ids) + 11) // 12 + 1):
            dados["pagina"] = pagina
            resposta = self.client.get(PESQUISA, dados).json()
            vistas.extend(e["id"] for e in resposta["resultados"])
        self.assertEqual(vistas, ids)
        grupos = inicio["categorias"]
        for nome in {e["categoria"] for e in grupos}:
            amostra = [e for e in grupos if e["categoria"] == nome]
            resposta = self.client.get(
                PESQUISA, {"proximas": 1, "categoria": nome}
            ).json()
            self.assertEqual(amostra, resposta["resultados"][:4])

    @patch("catalogo.views.localdate", return_value=date(2026, 12, 18))
    def test_proximidade_exclui_ocultas_e_passadas(self, hoje):
        futuras = EdicaoFesta.objects.filter(data_inicio__gte=hoje())
        a, b = futuras[:2]
        b.aprovada = False
        b.save()
        antiga = EdicaoFesta.objects.filter(ano=2026).first()
        filtros = {"perto": f"{a.pk},{b.pk},{antiga.pk}", "proximas": 1}
        dados = self.client.get(PESQUISA, filtros).json()
        for grupo in ["resultados", "categorias", "destaques"]:
            self.assertEqual([e["id"] for e in dados[grupo]], [a.pk])
        for extra in [{"ano": 2026}, {"perto": "-1"}, {"favoritos": 1}]:
            r = self.client.get(PESQUISA, {**filtros, **extra})
            self.assertEqual(r.status_code, 400)
        arquivo = self.client.get(PESQUISA, {"ano": 2026}).json()
        self.assertEqual(arquivo["total"], 12)


class PainelTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = get_user_model().objects.create_superuser("gestor")
        cls.staff = get_user_model().objects.create_user(
            "equipa", is_staff=True
        )
        call_command("carregar_2026", stdout=StringIO())
        call_command("carregar_avaliacoes_demo", stdout=StringIO())
        cls.edicao = EdicaoFesta.objects.first()

    def test_fluxo_de_consultas_e_exclusao_de_exemplos(self):
        url = f"/api/catalogo/edicoes/{self.edicao.pk}/ficha/"
        self.client.get("/api/catalogo/edicoes/999999/ficha/")
        self.client.head(url)
        self.client.get(url)
        self.client.get(url)
        self.client.force_login(self.admin)
        self.client.get(url)
        self.assertEqual(ConsultasDiarias.objects.get().total, 2)
        ConsultasDiarias.objects.create(
            dia=localdate() - timedelta(days=9), total=4
        )
        inicio = self.client.get("/admin/?dias=invalido")
        self.assertEqual(inicio.context["consultas"]["total"], 2)
        self.assertEqual(inicio.context["consultas"]["dias"], 7)
        self.assertEqual(inicio.context["indicadores"][-1]["total"], 0)
        mensal = self.client.get("/admin/?dias=30")
        self.assertEqual(mensal.context["consultas"]["total"], 6)
        for grupo in ["indicadores", "pendentes"]:
            for item in inicio.context[grupo]:
                lista = self.client.get(item["url"])
                self.assertEqual(lista.status_code, 200, item["url"])
                self.assertEqual(
                    lista.context["cl"].result_count, item["total"]
                )

    def test_painel_respeita_permissoes(self):
        self.assertEqual(self.client.get("/admin/").status_code, 302)
        self.client.force_login(self.staff)
        resposta = self.client.get("/admin/")
        self.assertNotContains(resposta, "Consultas de fichas")
        self.assertNotContains(resposta, "Contas ativas")
        self.assertNotContains(resposta, "Edições para aprovar")
        self.staff.user_permissions.add(
            Permission.objects.get(codename="view_denuncia")
        )
        resposta = self.client.get("/admin/")
        self.assertContains(resposta, "Denúncias por resolver")
        self.assertNotContains(resposta, "Consultas de fichas")
