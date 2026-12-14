import io

from django.contrib.auth.models import User
from django.core.management import call_command
from rest_framework.test import APITestCase

from .models import Interesse


class PerfilTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_demo", stdout=io.StringIO())
        cls.u1 = User.objects.create_user("u1", password="so-para-os-testes")
        cls.u2 = User.objects.create_user("u2", password="so-para-os-testes")
        cls.musica = Interesse.objects.create(nome="Música")
        cls.arraial = Interesse.objects.create(nome="Arraial")

    def test_01a_alterar_perfil_e_voltar_a_entrar(self):
        self.client.force_login(self.u1)
        dados = {
            "nome_publico": "Ana do Largo",
            "biografia": "Gosto de santos populares",
            "localidade_preferida": "Lisboa",
            "interesses": [self.musica.id, self.arraial.id],
        }
        self.assertEqual(
            self.client.put(
                "/api/contas/perfil/", dados, format="multipart"
            ).status_code,
            200,
        )
        self.client.logout()
        self.client.force_login(self.u1)
        perfil = self.client.get("/api/contas/perfil/").json()
        self.assertEqual(perfil["nome_publico"], "Ana do Largo")
        self.assertEqual(perfil["biografia"], "Gosto de santos populares")
        self.assertEqual(perfil["localidade_preferida"], "Lisboa")
        self.assertEqual(
            sorted(perfil["interesses"]),
            sorted([self.musica.id, self.arraial.id]),
        )

    def test_01b_editar_um_perfil_nao_muda_o_de_outra_conta(self):
        self.client.force_login(self.u2)
        antes = self.client.get("/api/contas/perfil/").json()
        self.client.force_login(self.u1)
        dados = {
            "nome_publico": "Ana do Largo",
            "interesses": [self.musica.id],
        }
        self.client.put("/api/contas/perfil/", dados, format="multipart")
        self.client.force_login(self.u2)
        depois = self.client.get("/api/contas/perfil/").json()
        self.assertEqual(antes, depois)

    def test_perfil_sem_sessao_e_recusado(self):
        self.assertEqual(
            self.client.get("/api/contas/perfil/").status_code, 403
        )

    def test_editar_perfil_nao_concede_permissoes(self):
        self.client.force_login(self.u1)
        url = "/api/contas/perfil/"
        resposta = self.client.put(
            url,
            {
                "nome_publico": "Ana",
                "organizador_validado": True,
                "is_staff": True,
                "user": self.u2.pk,
            },
            format="multipart",
        )
        self.assertEqual(resposta.status_code, 200)
        self.assertFalse(resposta.json()["organizador_validado"])
        self.assertEqual(
            self.client.get("/api/catalogo/gestao/").status_code, 403
        )
        self.assertFalse(self.u1.is_staff)
