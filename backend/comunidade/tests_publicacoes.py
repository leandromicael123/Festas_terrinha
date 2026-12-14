import io
import os
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image

from catalogo.models import EdicaoFesta
from contas.models import PerfilUtilizador

from .models import MediaPost, Post

# as fotografias dos testes vão para uma pasta temporária, não para
# backend/media
PASTA_MEDIA = tempfile.mkdtemp()


# fotografia JPEG pequena; com "enchimento", leva bytes a mais no fim para
# ficar com o tamanho pedido
def imagem(nome, enchimento=0):
    memoria = io.BytesIO()
    Image.new("RGB", (40, 30), (200, 80, 40)).save(memoria, "JPEG")
    return SimpleUploadedFile(
        nome,
        memoria.getvalue() + b"\0" * enchimento,
        content_type="image/jpeg",
    )


# número de ficheiros gravados numa subpasta da pasta de media dos testes
def ficheiros_em(subpasta):
    caminho = os.path.join(PASTA_MEDIA, subpasta)
    if not os.path.isdir(caminho):
        return 0
    return len(os.listdir(caminho))


@override_settings(MEDIA_ROOT=PASTA_MEDIA)
class PublicacoesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_demo", stdout=io.StringIO())
        cls.u1 = get_user_model().objects.create_user(
            "u1", password="so-para-os-testes"
        )
        PerfilUtilizador.objects.create(
            user=cls.u1, nome_publico="Ana do Largo"
        )
        cls.u2 = get_user_model().objects.create_user(
            "u2", password="so-para-os-testes"
        )
        cls.e1 = EdicaoFesta.objects.get(festa__nome="Arraial do Largo")
        cls.e2 = EdicaoFesta.objects.get(festa__nome="Romaria do Norte")
        cls.url_e1 = f"/api/comunidade/publicacoes/{cls.e1.pk}/"
        cls.url_e2 = f"/api/comunidade/publicacoes/{cls.e2.pk}/"

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(PASTA_MEDIA, ignore_errors=True)

    def test_11a_publicar_texto_e_duas_fotos_e_abrir_como_visitante(self):
        self.client.force_login(self.u1)
        dados = {
            "texto": "Grande noite no largo",
            "fotografias": [imagem("a.jpg"), imagem("b.jpg")],
        }
        self.assertEqual(self.client.post(self.url_e1, dados).status_code, 201)
        self.client.logout()
        lista = self.client.get(self.url_e1).json()
        self.assertEqual(len(lista), 1)
        self.assertEqual(lista[0]["texto"], "Grande noite no largo")
        self.assertEqual(lista[0]["autor_nome"], "Ana do Largo")
        self.assertEqual(len(lista[0]["fotos"]), 2)
        self.assertTrue(lista[0]["fotos"][0].startswith("/media/publicacoes/"))

    def test_11b_publicacao_fica_so_na_sua_edicao_e_sem_sessao_e_recusada(
        self,
    ):
        self.client.force_login(self.u1)
        self.client.post(self.url_e1, {"texto": "Só em E1"})
        self.client.logout()
        self.assertEqual(self.client.get(self.url_e2).json(), [])
        self.assertEqual(
            self.client.post(self.url_e2, {"texto": "Sem sessão"}).status_code,
            403,
        )
        self.assertEqual(Post.objects.count(), 1)

    def test_autor_e_edicao_vem_do_servidor(self):
        self.client.force_login(self.u1)
        dados = {
            "texto": "Tentativa",
            "user": self.u2.pk,
            "edicao": self.e2.pk,
        }
        self.assertEqual(self.client.post(self.url_e1, dados).status_code, 201)
        post = Post.objects.get()
        self.assertEqual(post.user, self.u1)
        self.assertEqual(post.edicao, self.e1)

    def test_publicacao_recusada_nao_grava_nada_nem_deixa_ficheiros(self):
        self.client.force_login(self.u1)
        antes = ficheiros_em("publicacoes")
        self.assertEqual(
            self.client.post(self.url_e1, {"texto": ""}).status_code, 400
        )
        self.assertEqual(
            self.client.post(self.url_e1, {"texto": "   "}).status_code, 400
        )
        # duas fotografias boas e um ficheiro que não é imagem: a publicação é
        # recusada por inteiro
        nao_imagem = SimpleUploadedFile("notas.txt", b"isto nao e uma imagem")
        dados = {
            "texto": "Com ficheiro errado",
            "fotografias": [imagem("a.jpg"), imagem("b.jpg"), nao_imagem],
        }
        self.assertEqual(self.client.post(self.url_e1, dados).status_code, 400)
        self.assertEqual(Post.objects.count(), 0)
        self.assertEqual(MediaPost.objects.count(), 0)
        self.assertEqual(ficheiros_em("publicacoes"), antes)

    def test_corpo_que_nao_e_um_objeto_e_recusado(self):
        self.client.force_login(self.u1)
        for corpo in ("[]", '"texto"', "5", "null"):
            resposta = self.client.post(
                self.url_e1, corpo, content_type="application/json"
            )
            self.assertEqual(resposta.status_code, 400)
        self.assertEqual(Post.objects.count(), 0)

    def test_limites_do_texto_e_das_fotografias(self):
        self.client.force_login(self.u1)
        # texto: 2000 caracteres passam, 2001 não; as mudanças de linha "\r\n"
        # contam como um carácter
        self.assertEqual(
            self.client.post(self.url_e1, {"texto": "a" * 2001}).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                self.url_e1, {"texto": "a" * 1998 + "\r\n" + "b"}
            ).status_code,
            201,
        )
        self.assertEqual(Post.objects.get().texto, "a" * 1998 + "\n" + "b")
        # fotografias: seis passam, sete não
        sete = [imagem(f"{numero}.jpg") for numero in range(7)]
        self.assertEqual(
            self.client.post(
                self.url_e1, {"texto": "Sete", "fotografias": sete}
            ).status_code,
            400,
        )
        seis = [imagem(f"{numero}.jpg") for numero in range(6)]
        self.assertEqual(
            self.client.post(
                self.url_e1, {"texto": "Seis", "fotografias": seis}
            ).status_code,
            201,
        )
        # uma fotografia de 4 MB passa; com mais de 5 MB é recusada e não fica
        # em disco
        media = imagem("media.jpg", enchimento=4 * 1024 * 1024)
        self.assertEqual(
            self.client.post(
                self.url_e1, {"texto": "Quatro MB", "fotografias": [media]}
            ).status_code,
            201,
        )
        antes = ficheiros_em("publicacoes")
        pesada = imagem("pesada.jpg", enchimento=5 * 1024 * 1024)
        self.assertEqual(
            self.client.post(
                self.url_e1, {"texto": "Pesada", "fotografias": [pesada]}
            ).status_code,
            400,
        )
        self.assertEqual(Post.objects.count(), 3)
        self.assertEqual(ficheiros_em("publicacoes"), antes)

    def test_conta_sem_perfil_mostra_o_username(self):
        self.client.force_login(self.u2)
        self.client.post(self.url_e1, {"texto": "Sem perfil"})
        self.assertEqual(
            self.client.get(self.url_e1).json()[0]["autor_nome"], "u2"
        )

    def test_publicacao_oculta_e_edicao_por_aprovar_nao_aparecem(self):
        post = Post.objects.create(
            user=self.u1, edicao=self.e1, texto="Vai ser ocultada"
        )
        self.assertEqual(len(self.client.get(self.url_e1).json()), 1)
        post.oculto = True
        post.save()
        self.assertEqual(self.client.get(self.url_e1).json(), [])
        self.e2.aprovada = False
        self.e2.save()
        self.assertEqual(self.client.get(self.url_e2).status_code, 404)
        self.client.force_login(self.u1)
        self.assertEqual(
            self.client.post(
                self.url_e2, {"texto": "Edição por aprovar"}
            ).status_code,
            404,
        )
