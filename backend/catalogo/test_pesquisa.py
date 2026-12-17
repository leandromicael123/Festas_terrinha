from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import Client, TestCase

from .models import EdicaoFesta, MediaEdicao

PESQUISA = "/api/catalogo/edicoes/pesquisa/"
FAVORITOS = "/api/contas/favoritos/"


class PesquisaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_2026", stdout=StringIO())
        call_command("carregar_demo", stdout=StringIO())

    def pesquisar(self, **params):
        resposta = self.client.get(PESQUISA, params)
        self.assertEqual(resposta.status_code, 200)
        return resposta.json()

    def test_pesquisa_normalizada(self):
        for consulta, capa in (
            ("viana d'agonia", "agonia"),
            ("SAO JOAO", "joao"),
            ("obidos castelo", "obidos"),
            ("guimaraes", "gualterianas"),
        ):
            with self.subTest(consulta=consulta):
                dados = self.pesquisar(q=consulta)
                self.assertEqual(dados["total"], 1)
                self.assertEqual(dados["resultados"][0]["capa"], capa)

    def test_intervalo_inclusivo_e_preco_desconhecido(self):
        params = {"inicio": "2026-08-23", "fim": "2026-08-23"}
        self.assertEqual(self.pesquisar(**params)["total"], 2)
        livres = self.pesquisar(**params, entrada="livre")
        self.assertEqual(livres["total"], 1)
        self.assertEqual(livres["resultados"][0]["capa"], "agonia")
        self.assertEqual(self.pesquisar(**params, entrada="paga")["total"], 0)

    def test_importacao_preserva_moderacao_e_restringe_distritos(self):
        EdicaoFesta.objects.filter(capa="flor").update(aprovada=False)
        call_command("carregar_2026", stdout=StringIO())
        dados = self.pesquisar()
        self.assertEqual(dados["total"], 11)
        self.assertNotIn("Madeira", dados["distritos"])
        self.assertEqual(self.pesquisar(q="flor")["total"], 0)
        self.assertEqual(EdicaoFesta.objects.count(), 14)

    def test_paginacao_estavel(self):
        inicio = self.pesquisar()
        grelha = {e["id"] for e in inicio["resultados"][:4]}
        faixa = {e["id"] for e in inicio["destaques"][:5]}
        self.assertTrue(grelha.isdisjoint(faixa))
        nova = EdicaoFesta.objects.get(capa="agonia")
        nova.pk = None
        nova.destaque = 100
        nova.save()
        self.assertEqual(len(self.pesquisar()["resultados"]), 12)
        pagina = self.pesquisar(pagina=2)
        self.assertEqual(pagina["total"], 13)
        self.assertEqual(pagina["resultados"][0]["id"], nova.pk)
        agenda = self.pesquisar(vista="agenda")
        self.assertEqual(len(agenda["resultados"]), 13)
        self.assertEqual(agenda["destaques"], [])

    def test_parametros_invalidos(self):
        for params in (
            {"inicio": "2026-08-02", "fim": "2026-08-01"},
            {"inicio": "2026-02-29"},
            {"fim": "2027-01-01"},
            {"q": "a" * 101},
            {"ordem": "desconhecida"},
            {"ids": "um,dois"},
            {"vista": "invalida"},
            {"nota": "NaN"},
            {"pagina": 0},
        ):
            with self.subTest(params=params):
                self.assertEqual(
                    self.client.get(PESQUISA, params).status_code,
                    400,
                )

    def test_favoritos_de_varios_anos_e_fotografia_oficial(self):
        conta = get_user_model().objects.create_user("ana")
        self.client.force_login(conta)
        atual = EdicaoFesta.objects.get(capa="agonia")
        futura = EdicaoFesta.objects.get(festa__nome="Arraial do Largo")
        MediaEdicao.objects.create(
            edicao=futura, video_url="https://example.org/programa"
        )
        MediaEdicao.objects.create(
            edicao=futura, fotografia="edicoes/arraial.jpg"
        )
        for edicao in (atual, futura):
            conta.favoritos.create(edicao=edicao)
        ids = f"{atual.pk},{futura.pk}"
        for filtros in ({"favoritos": 1}, {"ids": ids}):
            with self.subTest(filtros=filtros):
                self.assertEqual(self.pesquisar(**filtros)["total"], 2)
                self.assertEqual(
                    self.pesquisar(**filtros, ano=2026)["total"], 1
                )
                item = self.pesquisar(**filtros, ano=2027)["resultados"][0]
                self.assertEqual(item["id"], futura.pk)
                self.assertEqual(
                    item["foto_organizacao"], "/media/edicoes/arraial.jpg"
                )
        futura.aprovada = False
        futura.save()
        self.assertEqual(self.pesquisar(favoritos=1)["total"], 1)
        self.assertEqual(self.pesquisar(ids=ids)["total"], 1)

    def test_favoritos_isolados_idempotentes_e_protegidos(self):
        cliente = Client(enforce_csrf_checks=True)
        self.assertEqual(cliente.get(FAVORITOS).status_code, 403)
        cliente.force_login(get_user_model().objects.create_user("ana"))
        edicao = EdicaoFesta.objects.get(capa="flor")
        url = f"{FAVORITOS}{edicao.pk}/"
        self.assertEqual(cliente.put(url).status_code, 403)
        token = cliente.get("/api/contas/sessao/").json()["csrfToken"]
        for _ in range(2):
            resposta = cliente.put(url, HTTP_X_CSRFTOKEN=token)
            self.assertEqual(resposta.status_code, 204)
        self.assertEqual(cliente.get(FAVORITOS).json(), [edicao.pk])
        self.client.force_login(get_user_model().objects.create_user("rui"))
        self.assertEqual(self.client.get(FAVORITOS).json(), [])
        cliente.delete(url, HTTP_X_CSRFTOKEN=token)
        self.assertEqual(cliente.get(FAVORITOS).json(), [])
        edicao.aprovada = False
        edicao.save()
        resposta = cliente.put(url, HTTP_X_CSRFTOKEN=token)
        self.assertEqual(resposta.status_code, 404)
