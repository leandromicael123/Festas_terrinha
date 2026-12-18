from django.contrib.auth import get_user_model
from django.test import TestCase

from comunidade.models import Avaliacao, ComentarioPost, Post
from contas.models import PerfilUtilizador

from .admin import FormEdicao
from .models import EdicaoFesta, Festa, PaginaOrganizador

BASE = "/api/catalogo/gestao/"
JSON = "application/json"
DADOS = {
    "nome": "São João",
    "categoria": "Festas populares",
    "localidade": "Porto",
    "concelho": "Porto",
    "distrito": "Porto",
    "recinto": "Praça",
    "latitude": 41,
    "longitude": -8,
    "data_inicio": "2030-06-23",
    "data_fim": "2030-06-24",
}


class OrganizadoresTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        modelo = get_user_model()
        cls.org = modelo.objects.create_user(username="org")
        cls.outra = modelo.objects.create_user(username="outra")
        cls.leitor = modelo.objects.create_user(username="leitor")
        for conta in [cls.org, cls.outra]:
            PerfilUtilizador.objects.create(
                user=conta,
                nome_publico="Comissão",
                organizador_validado=True,
            )

    def setUp(self):
        self.client.force_login(self.org)
        self.pk = self.client.post(BASE, DADOS, JSON).json()["id"]
        self.painel = f"{BASE}{self.pk}/painel/"
        self.ficha = f"/api/catalogo/edicoes/{self.pk}/ficha/"
        self.clique = f"/api/catalogo/edicoes/{self.pk}/clique/"
        self.edicao = EdicaoFesta.objects.get(pk=self.pk)

    def test_importacao_atomica_normalizada(self):
        lote = [
            dict(DADOS, nome="Romaria"),
            dict(DADOS, nome=" SAO-JOAO "),
        ]
        for dados in (lote, [], [DADOS] * 31, [None]):
            self.assertEqual(
                self.client.post(BASE, dados, JSON).status_code, 400
            )
        self.assertEqual(Festa.objects.count(), 1)
        lote[1]["nome"] = "Feira"
        resposta = self.client.post(BASE, lote, JSON)
        self.assertEqual(resposta.status_code, 201)
        self.assertEqual(len(resposta.json()), 2)
        self.assertFalse(EdicaoFesta.objects.filter(aprovada=True).exists())

    def test_contagens_e_acessos(self):
        self.assertEqual(self.client.post(self.clique).status_code, 404)
        self.edicao.aprovada = True
        self.edicao.save()
        self.client.post(self.clique)
        self.client.get(self.ficha)
        self.client.logout()
        self.client.post(self.clique)
        for _ in range(2):
            self.client.get(self.ficha)
        self.client.force_login(self.outra)
        self.assertEqual(self.client.get(self.painel).status_code, 404)
        self.client.force_login(self.leitor)
        self.assertEqual(self.client.get(self.painel).status_code, 403)
        self.client.force_login(self.org)
        dados = self.client.get(self.painel, {"dias": 30}).json()
        self.assertEqual(len(dados["serie"]), 30)
        self.assertEqual(dados["cliques"], 1)
        self.assertEqual(dados["consultas"], 2)
        self.assertEqual(dados["serie"][-1]["cliques"], 1)

    def test_media_por_aspeto_exclui_exemplos(self):
        Avaliacao.objects.create(
            user=self.leitor,
            edicao=self.edicao,
            estrelas_globais=5,
            musica=3,
            acessos=4,
        )
        Avaliacao.objects.create(
            user=self.outra,
            edicao=self.edicao,
            estrelas_globais=1,
            musica=1,
            demonstracao=True,
        )
        dados = self.client.get(self.painel).json()
        self.assertEqual(dados["media"], 3.5)
        self.assertEqual(dados["aspetos"]["musica"], 3)
        self.assertEqual(len(dados["avaliacoes"]), 1)

    def test_moderacao_so_na_propria_edicao(self):
        post = Post.objects.create(
            edicao=self.edicao, user=self.leitor, texto="A"
        )
        alvo = ComentarioPost.objects.create(
            post=post, user=self.leitor, texto="B"
        )
        url = f"{BASE}{self.pk}/comentarios/{alvo.pk}/"
        self.client.force_login(self.outra)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.client.force_login(self.org)
        self.assertEqual(self.client.delete(url).status_code, 204)
        alvo.refresh_from_db()
        self.assertTrue(alvo.oculto)
        dados = self.client.get(self.painel).json()
        self.assertEqual(dados["publicacoes"][0]["comentarios"], [])
        self.assertEqual(self.client.delete(url).status_code, 404)

    def test_perfil_apenas_publica_edicoes_aprovadas(self):
        url = BASE + "pagina/"
        publica = f"/api/catalogo/organizadores/conta-{self.org.pk}/"
        bloco = {"titulo": "Festa", "valor": str(self.pk), "tipo": "destaque"}
        dados = {"nome": "Comissão local", "cor": "azul", "blocos": [bloco]}
        for invalido in (
            dict(dados, site="javascript:void(0)"),
            dict(dados, blocos=[dict(bloco, valor="999")]),
            dict(dados, blocos=[bloco, bloco]),
        ):
            self.assertEqual(
                self.client.put(url, invalido, JSON).status_code, 400
            )
        self.assertEqual(self.client.put(url, dados, JSON).status_code, 200)
        self.client.logout()
        pagina = self.client.get(publica).json()
        self.assertEqual(pagina["blocos"], [])
        self.assertEqual(pagina["festas"], [])
        self.edicao.aprovada = True
        self.edicao.save()
        self.assertEqual(self.client.get(publica).json()["blocos"], [bloco])
        ficha = self.client.get(self.ficha).json()
        self.assertEqual(ficha["organizacao"]["nome"], dados["nome"])

    def test_admin_sem_conta_exige_entidade(self):
        dados = dict(
            DADOS,
            festa=self.edicao.festa_id,
            ano=2031,
            destaque=1,
            data_inicio="2031-06-23",
            data_fim="2031-06-24",
        )
        self.assertIn("externa", FormEdicao(dados).errors)
        externa = PaginaOrganizador.objects.create(nome="União local")
        form = FormEdicao(dict(dados, externa=externa.pk, aprovada=True))
        self.assertTrue(form.is_valid(), form.errors)
        edicao = form.save()
        self.assertFalse(edicao.organizador.is_active)
        ficha = self.client.get(f"/api/catalogo/edicoes/{edicao.pk}/ficha/")
        self.assertEqual(ficha.json()["organizacao"]["nome"], externa.nome)
