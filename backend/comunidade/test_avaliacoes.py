from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import Client, TestCase, override_settings

from catalogo.models import EdicaoFesta

from .models import Avaliacao, Favorito

PESQUISA = "/api/catalogo/edicoes/pesquisa/"
REGISTO = "/api/contas/registo/"
JSON = "application/json"


class AvaliacoesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_2026", stdout=StringIO())
        call_command("carregar_avaliacoes_demo", stdout=StringIO())
        cls.edicao = EdicaoFesta.objects.get(capa="agonia")
        cls.url = f"/api/catalogo/edicoes/{cls.edicao.pk}/avaliacoes/"
        cls.user = get_user_model().objects.create_user("opiniao_privada")

    def nota(self, estrelas, comentario=""):
        return self.client.put(
            self.url,
            {"estrelas_globais": estrelas, "comentario": comentario},
            content_type=JSON,
        )

    def resumo(self):
        dados = self.client.get(PESQUISA, {"q": "agonia"}).json()
        self.assertEqual(dados["destaques"], [])
        return dados["resultados"][0]["notas"]

    def test_exemplos_idempotentes_e_sem_acesso(self):
        total = Avaliacao.objects.count()
        call_command("carregar_avaliacoes_demo", stdout=StringIO())
        self.assertEqual(Avaliacao.objects.count(), total)
        for nota in self.edicao.avaliacoes.all():
            self.assertTrue(nota.demonstracao)
            self.assertFalse(nota.user.is_active)
            self.assertFalse(nota.user.has_usable_password())
        self.assertEqual(
            self.resumo(), {"total": 0, "media": None, "demonstracao": False}
        )
        self.assertEqual(self.client.get(self.url).json()["avaliacoes"], [])
        self.assertIsNone(self.edicao.media_estrelas())
        self.assertEqual(
            self.client.get(PESQUISA, {"nota": 1}).json()["total"], 0
        )

    @override_settings(DEBUG=True)
    def test_exemplos_locais_partilham_calculo_e_cartoes(self):
        dados = self.client.get(self.url).json()
        self.assertEqual(dados["total"], 2)
        self.assertEqual(dados["exemplos"], 2)
        self.assertTrue(all(a["demonstracao"] for a in dados["avaliacoes"]))
        self.assertAlmostEqual(dados["media_estrelas"], 4.4)
        self.assertAlmostEqual(self.resumo()["media"], 4.4)
        self.assertTrue(self.resumo()["demonstracao"])
        self.assertAlmostEqual(self.edicao.media_estrelas(), 4.4)
        pesquisa = {"q": "agonia", "nota": 4.5}
        self.assertEqual(
            self.client.get(PESQUISA, pesquisa).json()["total"], 0
        )

    def test_peso_igual_por_aspeto_e_exclusao_de_notas_ocultas(self):
        for i in range(10):
            user = get_user_model().objects.create_user(f"notas_{i}")
            self.edicao.avaliacoes.create(
                user=user,
                estrelas_globais=5,
                musica=4,
                acessos=1 if i == 0 else None,
            )
        self.edicao.avaliacoes.create(
            user=self.user,
            estrelas_globais=5,
            acessos=5,
            oculto=True,
        )
        dados = self.client.get(self.url, {"page": 2}).json()
        self.assertEqual(dados["total"], 10)
        self.assertEqual(len(dados["avaliacoes"]), 2)
        self.assertEqual(dados["media_estrelas"], 2.5)
        self.assertEqual(self.resumo()["media"], 2.5)
        self.assertEqual(self.edicao.media_estrelas(), 2.5)
        self.assertIsNone(dados["aspetos"]["precos"])

    def test_media_real_contagem_e_permissoes(self):
        self.client.force_login(self.user)
        self.assertEqual(self.nota(5).status_code, 200)
        self.assertEqual(self.nota(1).status_code, 200)
        outro = get_user_model().objects.create_user("outro")
        for user in [outro, self.user]:
            Favorito.objects.create(user=user, edicao=self.edicao)
        self.client.force_login(outro)
        self.assertIsNone(self.client.get(self.url).json()["minha"])
        self.nota(4)
        self.assertEqual(
            self.resumo(), {"total": 2, "media": 2.5, "demonstracao": False}
        )
        self.assertEqual(self.client.delete(self.url).status_code, 204)
        publico = Client().get(self.url)
        self.assertNotContains(publico, self.user.username)
        self.assertEqual(len(publico.json()["avaliacoes"]), 1)
        self.assertEqual(self.resumo()["media"], 1)
        destaque = self.client.get(PESQUISA).json()["destaques"][0]
        self.assertEqual(destaque["id"], self.edicao.pk)
        self.client.force_login(self.user)
        self.client.delete(self.url)
        self.assertEqual(self.resumo()["total"], 0)

    def test_acesso_e_limites(self):
        self.assertEqual(self.nota(4).status_code, 403)
        self.client.force_login(self.user)
        for nota in (0, 6, 3.5, None):
            self.assertEqual(self.nota(nota).status_code, 400)
        self.assertEqual(self.nota(2, "x" * 1001).status_code, 400)
        self.assertEqual(self.nota(2, "x" * 1000).status_code, 200)
        self.edicao.aprovada = False
        self.edicao.save()
        self.assertEqual(self.nota(3).status_code, 404)
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_registo_e_csrf(self):
        c = Client(enforce_csrf_checks=True)
        campos = {
            "nome": "Ana",
            "username": "conta_privada",
            "password": "for-Test-only-587",
        }
        self.assertEqual(c.post(REGISTO, campos, JSON).status_code, 403)
        token = c.get("/api/contas/sessao/").json()["csrfToken"]
        resposta = c.post(REGISTO, campos, JSON, HTTP_X_CSRFTOKEN=token)
        self.assertEqual(resposta.status_code, 200)
        self.assertEqual(c.delete(self.url).status_code, 403)
        nota = c.put(
            self.url,
            {"estrelas_globais": 3, "comentario": "Bem"},
            content_type=JSON,
            HTTP_X_CSRFTOKEN=resposta.json()["csrfToken"],
        )
        self.assertEqual(nota.json()["nome"], "Ana")
        self.assertNotContains(nota, campos["username"])
        self.assertEqual(
            self.client.post(REGISTO, campos, JSON).status_code, 400
        )
        campos["username"] = "outra"
        campos["password"] = "12"
        self.assertEqual(
            self.client.post(REGISTO, campos, JSON).status_code, 400
        )

    def test_sem_avaliacoes_e_paginacao(self):
        self.edicao.avaliacoes.all().delete()
        self.assertEqual(self.resumo()["total"], 0)
        self.assertIsNone(self.resumo()["media"])
        for i in range(9):
            Avaliacao.objects.create(
                user=get_user_model().objects.create_user(f"conta{i}"),
                edicao=self.edicao,
                estrelas_globais=5,
            )
        dados = self.client.get(self.url, {"page": 2}).json()
        self.assertEqual(len(dados["avaliacoes"]), 1)
        self.assertEqual(dados["paginas"], 2)
