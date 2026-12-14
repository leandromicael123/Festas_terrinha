import io
import json
import os
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings
from PIL import Image

from catalogo.models import EdicaoFesta
from contas.models import PerfilUtilizador

from .models import Avaliacao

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
class AvaliacoesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_demo", stdout=io.StringIO())
        User = get_user_model()
        cls.u1 = User.objects.create_user("u1", password="so-para-os-testes")
        PerfilUtilizador.objects.create(
            user=cls.u1, nome_publico="Ana do Largo"
        )
        cls.u2 = User.objects.create_user("u2", password="so-para-os-testes")
        cls.o1 = User.objects.create_user("o1", password="so-para-os-testes")
        PerfilUtilizador.objects.create(
            user=cls.o1,
            nome_publico="Comissão do Largo",
            organizador_validado=True,
        )
        cls.o2 = User.objects.create_user("o2", password="so-para-os-testes")
        PerfilUtilizador.objects.create(
            user=cls.o2,
            nome_publico="Outra comissão",
            organizador_validado=True,
        )
        cls.e1 = EdicaoFesta.objects.get(festa__nome="Arraial do Largo")
        cls.e1.organizador = cls.o1
        cls.e1.save()
        cls.url = f"/api/comunidade/avaliacoes/{cls.e1.pk}/"

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(PASTA_MEDIA, ignore_errors=True)

    def avaliar(self, conta, dados):
        self.client.force_login(conta)
        resposta = self.client.post(self.url, dados)
        self.client.logout()
        return resposta.status_code

    def responder(self, conta, avaliacao, corpo):
        self.client.force_login(conta)
        url_resposta = f"/api/comunidade/avaliacao/{avaliacao.pk}/resposta/"
        resposta = self.client.put(
            url_resposta, corpo, content_type="application/json"
        )
        self.client.logout()
        return resposta.status_code

    def test_12a_duas_contas_avaliam_com_detalhes_e_o_organizador_responde(
        self,
    ):
        completa = {
            "estrelas_globais": 5,
            "musica": 4,
            "gastronomia": 5,
            "precos": 3,
            "organizacao": 4,
            "acessos": 2,
            "etiquetas": json.dumps(["Boa música", "Preços justos"]),
            "comentario": "Voltamos para o ano",
            "fotografia": imagem("largo.jpg"),
        }
        self.assertEqual(self.avaliar(self.u1, completa), 201)
        self.assertEqual(self.avaliar(self.u2, {"estrelas_globais": 1}), 201)
        de_u1 = Avaliacao.objects.get(user=self.u1)
        # só o organizador validado desta edição responde
        corpo = json.dumps({"resposta": "Obrigado pela visita"})
        self.assertEqual(self.responder(self.u2, de_u1, corpo), 403)
        self.assertEqual(self.responder(self.o2, de_u1, corpo), 403)
        self.assertEqual(self.responder(self.o1, de_u1, corpo), 204)
        dados = self.client.get(self.url).json()
        por_nota = {a["estrelas_globais"]: a for a in dados["avaliacoes"]}
        self.assertEqual(sorted(por_nota), [1, 5])
        self.assertEqual(por_nota[5]["autor_nome"], "Ana do Largo")
        self.assertEqual(por_nota[5]["musica"], 4)
        self.assertEqual(
            por_nota[5]["etiquetas"], ["Boa música", "Preços justos"]
        )
        self.assertEqual(por_nota[5]["comentario"], "Voltamos para o ano")
        self.assertTrue(
            por_nota[5]["fotografia"].startswith("/media/avaliacoes/")
        )
        self.assertEqual(por_nota[5]["resposta"], "Obrigado pela visita")
        self.assertEqual(por_nota[1]["resposta"], "")

    def test_12b_recusa_0_e_6_e_aceita_nota_global_sem_aspetos(self):
        self.assertEqual(self.avaliar(self.u1, {"estrelas_globais": 0}), 400)
        self.assertEqual(self.avaliar(self.u1, {"estrelas_globais": 6}), 400)
        self.assertEqual(self.avaliar(self.u1, {"estrelas_globais": 4}), 201)
        avaliacao = self.client.get(self.url).json()["avaliacoes"][0]
        for aspeto in (
            "musica",
            "gastronomia",
            "precos",
            "organizacao",
            "acessos",
        ):
            self.assertIsNone(avaliacao[aspeto])

    def test_medias_so_contam_avaliacoes_visiveis(self):
        # dados fictícios da divisão: notas 5 e 3, e só a primeira avalia a
        # música, com 4
        self.avaliar(self.u1, {"estrelas_globais": 5, "musica": 4})
        self.avaliar(self.u2, {"estrelas_globais": 3})
        dados = self.client.get(self.url).json()
        self.assertEqual(dados["media_estrelas"], 4)
        self.assertEqual(dados["medias_aspetos"]["musica"], 4)
        self.assertIsNone(dados["medias_aspetos"]["precos"])
        Avaliacao.objects.filter(user=self.u1).update(oculto=True)
        dados = self.client.get(self.url).json()
        self.assertEqual(dados["media_estrelas"], 3)
        self.assertIsNone(dados["medias_aspetos"]["musica"])
        self.assertEqual(len(dados["avaliacoes"]), 1)

    def test_sem_avaliacoes_media_nula_e_lista_de_etiquetas(
        self,
    ):
        dados = self.client.get(self.url).json()
        self.assertIsNone(dados["media_estrelas"])
        self.assertIsNone(self.e1.media_estrelas())
        self.assertEqual(len(dados["etiquetas_possiveis"]), 6)
        self.assertIn("Boa música", dados["etiquetas_possiveis"])

    def test_quem_pode_avaliar(self):
        # sem sessão
        self.assertEqual(
            self.client.post(self.url, {"estrelas_globais": 4}).status_code,
            403,
        )
        # o organizador não avalia a própria edição, mas avalia as dos outros
        self.assertEqual(self.avaliar(self.o1, {"estrelas_globais": 5}), 403)
        self.assertEqual(self.avaliar(self.o2, {"estrelas_globais": 4}), 201)
        # a mesma conta não avalia duas vezes a mesma edição;
        # a segunda tentativa traz uma fotografia, que não pode ficar em disco
        self.assertEqual(self.avaliar(self.u1, {"estrelas_globais": 4}), 201)
        antes = ficheiros_em("avaliacoes")
        self.assertEqual(
            self.avaliar(
                self.u1,
                {"estrelas_globais": 2, "fotografia": imagem("segunda.jpg")},
            ),
            400,
        )
        self.assertEqual(ficheiros_em("avaliacoes"), antes)
        self.assertEqual(
            Avaliacao.objects.get(user=self.u1).estrelas_globais, 4
        )
        # a base de dados também não aceita a segunda avaliação
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Avaliacao.objects.create(
                    user=self.u1, edicao=self.e1, estrelas_globais=2
                )
        # quem avalia não escreve a resposta nem escolhe o autor
        self.assertEqual(
            self.avaliar(
                self.u2,
                {
                    "estrelas_globais": 3,
                    "resposta": "falsa",
                    "user": self.o1.pk,
                },
            ),
            201,
        )
        de_u2 = Avaliacao.objects.get(user=self.u2)
        self.assertEqual(de_u2.resposta, "")
        self.assertEqual(Avaliacao.objects.count(), 3)

    def test_dados_invalidos_nao_gravam_nada(self):
        antes = ficheiros_em("avaliacoes")
        # etiquetas: têm de ser uma lista, sem repetições, só com textos da
        # lista do servidor
        for etiquetas in (
            {"a": 1},
            [{"a": 1}],
            [1, 2],
            ["Boa música", "Boa música"],
            ["Inventada"],
            "Boa música",
        ):
            dados = {
                "estrelas_globais": 3,
                "etiquetas": json.dumps(etiquetas),
                "fotografia": imagem("x.jpg"),
            }
            self.assertEqual(self.avaliar(self.u1, dados), 400)
        # corpo que não é um objeto
        self.client.force_login(self.u1)
        for corpo in ("[]", '"texto"', "5", "null"):
            self.assertEqual(
                self.client.post(
                    self.url, corpo, content_type="application/json"
                ).status_code,
                400,
            )
        self.client.logout()
        # comentário acima de 2000 caracteres, ficheiro que não é imagem e
        # fotografia acima de 5 MB
        self.assertEqual(
            self.avaliar(
                self.u1, {"estrelas_globais": 3, "comentario": "a" * 2001}
            ),
            400,
        )
        nao_imagem = SimpleUploadedFile("notas.txt", b"isto nao e uma imagem")
        self.assertEqual(
            self.avaliar(
                self.u1, {"estrelas_globais": 3, "fotografia": nao_imagem}
            ),
            400,
        )
        pesada = imagem("pesada.jpg", enchimento=5 * 1024 * 1024)
        self.assertEqual(
            self.avaliar(
                self.u1, {"estrelas_globais": 3, "fotografia": pesada}
            ),
            400,
        )
        self.assertEqual(Avaliacao.objects.count(), 0)
        self.assertEqual(ficheiros_em("avaliacoes"), antes)

    def test_fotografia_de_4_mb_e_aceite(self):
        # acima de 2,5 MB o Django guarda o envio num ficheiro temporário; a
        # avaliação tem de continuar a funcionar
        media = imagem("media.jpg", enchimento=4 * 1024 * 1024)
        self.assertEqual(
            self.avaliar(
                self.u1,
                {
                    "estrelas_globais": 4,
                    "comentario": "linha 1\r\nlinha 2",
                    "fotografia": media,
                },
            ),
            201,
        )
        avaliacao = Avaliacao.objects.get()
        self.assertEqual(avaliacao.comentario, "linha 1\nlinha 2")
        self.assertTrue(avaliacao.fotografia.name.startswith("avaliacoes/"))

    def test_respostas_recusadas(self):
        de_u2 = Avaliacao.objects.create(
            user=self.u2, edicao=self.e1, estrelas_globais=3
        )
        # resposta vazia, só com espaços, ausente, acima de 2000 caracteres ou
        # num corpo que não é um objeto
        for corpo in (
            {"resposta": ""},
            {"resposta": "   "},
            {},
            {"resposta": "a" * 2001},
            [],
        ):
            self.assertEqual(
                self.responder(self.o1, de_u2, json.dumps(corpo)), 400
            )
        # o organizador da edição sem validação não responde
        PerfilUtilizador.objects.filter(user=self.o1).update(
            organizador_validado=False
        )
        self.assertEqual(
            self.responder(
                self.o1, de_u2, json.dumps({"resposta": "Sem validação"})
            ),
            403,
        )
        de_u2.refresh_from_db()
        self.assertEqual(de_u2.resposta, "")
        # sem sessão, e avaliação que não existe
        url_resposta = f"/api/comunidade/avaliacao/{de_u2.pk}/resposta/"
        self.assertEqual(
            self.client.put(
                url_resposta, "{}", content_type="application/json"
            ).status_code,
            403,
        )
        PerfilUtilizador.objects.filter(user=self.o1).update(
            organizador_validado=True
        )
        self.client.force_login(self.o1)
        resposta = self.client.put(
            "/api/comunidade/avaliacao/999999/resposta/",
            "{}",
            content_type="application/json",
        )
        self.assertEqual(resposta.status_code, 404)

    def test_as_duas_rotas_respeitam_a_mesma_moderacao(self):
        ficha = f"/api/catalogo/edicoes/{self.e1.pk}/avaliacoes/"
        dados = {"estrelas_globais": 4, "comentario": "Boa festa"}
        self.client.force_login(self.o1)
        self.assertEqual(
            self.client.put(
                ficha, dados, content_type="application/json"
            ).status_code,
            403,
        )
        self.assertEqual(self.avaliar(self.u1, dados), 201)
        self.client.force_login(self.u1)
        self.assertEqual(self.client.get(ficha).json()["minha"]["estrelas"], 4)
        Avaliacao.objects.filter(user=self.u1).update(oculto=True)
        for url in (self.url, ficha):
            self.assertEqual(self.client.get(url).json()["avaliacoes"], [])
            resposta = self.client.put(
                url, dados, content_type="application/json"
            )
            self.assertEqual(resposta.status_code, 403)
            self.client.delete(url)
        self.assertTrue(Avaliacao.objects.filter(oculto=True).exists())
