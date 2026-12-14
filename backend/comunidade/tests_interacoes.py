import io

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase

from catalogo.models import EdicaoFesta
from contas.models import PerfilUtilizador

from .models import ComentarioPost, Favorito, LikePost, Post


class InteracoesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_demo", stdout=io.StringIO())
        cls.u1 = User.objects.create_user("u1", password="so-para-os-testes")
        PerfilUtilizador.objects.create(
            user=cls.u1, nome_publico="Ana do Largo"
        )
        cls.e1 = EdicaoFesta.objects.get(festa__nome="Arraial do Largo")
        cls.pub1 = Post.objects.create(
            user=cls.u1, edicao=cls.e1, texto="PUB1"
        )
        cls.url_gostos = f"/api/comunidade/publicacoes/{cls.pub1.id}/gostos/"
        cls.url_comentarios = (
            f"/api/comunidade/publicacoes/{cls.pub1.id}/comentarios/"
        )

    def test_02a_guardar_e_retirar_um_favorito(self):
        self.client.force_login(self.u1)
        self.client.post(
            "/api/comunidade/favoritos/",
            {"edicao": self.e1.id},
            content_type="application/json",
        )
        lista = self.client.get("/api/comunidade/favoritos/").json()
        self.assertEqual([f["edicao"] for f in lista], [self.e1.id])
        self.client.delete(f"/api/comunidade/favoritos/{self.e1.id}/")
        self.assertEqual(
            self.client.get("/api/comunidade/favoritos/").json(), []
        )

    def test_02b_guardar_a_mesma_edicao_duas_vezes(self):
        self.client.force_login(self.u1)
        primeira = self.client.post(
            "/api/comunidade/favoritos/",
            {"edicao": self.e1.id},
            content_type="application/json",
        )
        segunda = self.client.post(
            "/api/comunidade/favoritos/",
            {"edicao": self.e1.id},
            content_type="application/json",
        )
        self.assertEqual(primeira.status_code, 201)
        self.assertEqual(segunda.status_code, 400)
        self.assertEqual(
            len(self.client.get("/api/comunidade/favoritos/").json()), 1
        )
        self.assertEqual(
            Favorito.objects.filter(user=self.u1, edicao=self.e1).count(), 1
        )

    def test_03a_colocar_e_retirar_um_gosto(self):
        self.client.force_login(self.u1)
        self.assertEqual(self.client.get(self.url_gostos).json()["total"], 0)
        self.assertEqual(
            self.client.post(self.url_gostos).json(),
            {"total": 1, "gostei": True},
        )
        self.assertEqual(
            self.client.delete(self.url_gostos).json(),
            {"total": 0, "gostei": False},
        )

    def test_03b_o_mesmo_gosto_duas_vezes(self):
        self.client.force_login(self.u1)
        self.client.post(self.url_gostos)
        self.assertEqual(self.client.post(self.url_gostos).status_code, 400)
        self.assertEqual(self.client.get(self.url_gostos).json()["total"], 1)
        self.assertEqual(LikePost.objects.filter(post=self.pub1).count(), 1)

    def test_04a_comentar_e_um_visitante_ver_o_comentario(self):
        self.client.force_login(self.u1)
        resposta = self.client.post(
            self.url_comentarios,
            {"texto": "Que festa boa!"},
            content_type="application/json",
        )
        self.assertEqual(resposta.status_code, 201)
        self.client.logout()
        lista = self.client.get(self.url_comentarios).json()
        self.assertEqual(len(lista), 1)
        self.assertEqual(lista[0]["texto"], "Que festa boa!")
        self.assertEqual(lista[0]["autor_nome"], "Ana do Largo")

    def test_04b_comentar_sem_sessao_e_recusado(self):
        resposta = self.client.post(
            self.url_comentarios,
            {"texto": "Sem sessão"},
            content_type="application/json",
        )
        self.assertEqual(resposta.status_code, 403)
        self.assertEqual(ComentarioPost.objects.count(), 0)

    def test_api_unica_e_permissoes_da_edicao(self):
        self.client.force_login(self.u1)
        conta = "/api/contas/favoritos/"
        comunidade = "/api/comunidade/favoritos/"
        self.client.put(f"{conta}{self.e1.pk}/")
        self.assertEqual(self.client.get(conta).json(), [self.e1.pk])
        guardados = self.client.get(comunidade).json()
        self.assertEqual([f["edicao"] for f in guardados], [self.e1.pk])
        url = "/api/catalogo/edicoes/pesquisa/?favoritos=1&ano=2027"
        self.assertEqual(self.client.get(url).json()["total"], 1)
        self.client.force_login(User.objects.create_user("outro"))
        self.assertEqual(self.client.get(url).json()["total"], 0)
        self.client.logout()
        self.assertEqual(self.client.get(url).status_code, 403)
        self.client.force_login(self.u1)
        self.client.delete(f"{comunidade}{self.e1.pk}/")
        self.assertEqual(self.client.get(conta).json(), [])
        self.e1.aprovada = False
        self.e1.save()
        for url in (self.url_gostos, self.url_comentarios):
            self.assertEqual(self.client.get(url).status_code, 404)
            self.assertEqual(self.client.post(url).status_code, 404)
        resposta = self.client.post(comunidade, {"edicao": self.e1.pk})
        self.assertEqual(resposta.status_code, 404)
        self.assertFalse(Favorito.objects.exists())

    def test_comentario_oculto_e_gosto_por_sessao(self):
        self.client.force_login(self.u1)
        ficha = f"/api/catalogo/edicoes/{self.e1.pk}/ficha/"
        ComentarioPost.objects.create(
            user=self.u1, post=self.pub1, texto="Oculto", oculto=True
        )
        self.client.post(self.url_gostos)
        dados = self.client.get(ficha).json()["publicacoes"][0]
        self.assertTrue(dados["gostei"])
        self.assertTrue(dados["minha"])
        self.assertEqual(dados["comentarios"], [])
        self.client.logout()
        dados = self.client.get(ficha).json()["publicacoes"][0]
        self.assertFalse(dados["gostei"])
        self.assertFalse(dados["minha"])
        self.assertEqual(dados["total"], 1)
        self.assertEqual(self.client.get(self.url_comentarios).json(), [])
        self.pub1.oculto = True
        self.pub1.save()
        self.assertEqual(self.client.get(ficha).json()["publicacoes"], [])
        self.assertEqual(self.client.get(self.url_gostos).status_code, 404)
