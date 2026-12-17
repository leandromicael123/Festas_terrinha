import io
import json
import os
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image

from contas.models import PerfilUtilizador

from .models import EdicaoFesta, ItemCartaz, MediaEdicao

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
class CartazTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_demo", stdout=io.StringIO())
        User = get_user_model()
        cls.u1 = User.objects.create_user("u1", password="so-para-os-testes")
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
        # E1 decorre a 12 e 13 de junho de 2027
        cls.e1 = EdicaoFesta.objects.get(festa__nome="Arraial do Largo")
        cls.e1.organizador = cls.o1
        cls.e1.save()
        # o exemplo do grupo já traz uma atuação; os testes partem de um cartaz
        # vazio
        cls.e1.cartaz.all().delete()
        cls.url_cartaz = f"/api/catalogo/cartaz/{cls.e1.pk}/"
        cls.url_multimedia = f"/api/catalogo/multimedia/{cls.e1.pk}/"

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(PASTA_MEDIA, ignore_errors=True)

    def atuacao(self, atividade, inicio):
        return {
            "artista": "Banda do Largo",
            "atividade": atividade,
            "inicio": inicio,
        }

    def test_anunciar_hora_local_numa_atuacao_dos_acores(self):
        self.client.force_login(self.o1)
        self.e1.festa.distrito = "Açores"
        self.e1.festa.save()
        item = ItemCartaz.objects.create(
            edicao=self.e1, dia=self.e1.data_fim, atividade="Concerto"
        )
        dados = self.client.get(self.url_cartaz).json()[0]
        self.assertIsNone(dados["inicio"])
        self.assertEqual(dados["dia"], "2027-06-13")
        resposta = self.client.put(
            f"/api/catalogo/itemcartaz/{item.pk}/",
            json.dumps(self.atuacao("Concerto", "2027-06-13T23:45")),
            content_type="application/json",
        )
        self.assertEqual(resposta.status_code, 204)
        item.refresh_from_db()
        self.assertIsNone(item.dia)
        self.assertEqual(item.inicio.isoformat(), "2027-06-13T23:45:00+00:00")

    def test_09a_atuacoes_por_ordem_uma_foto_e_um_video(self):
        self.client.force_login(self.o1)
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Concerto", "2027-06-12T22:00")
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Marchas", "2027-06-12T20:00")
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"fotografia": imagem("largo.jpg")}
            ).status_code,
            201,
        )
        video = {"video_url": "https://example.org/video-do-arraial"}
        self.assertEqual(
            self.client.post(self.url_multimedia, video).status_code, 201
        )
        self.client.logout()
        cartaz = self.client.get(self.url_cartaz).json()
        self.assertEqual(
            [item["atividade"] for item in cartaz], ["Marchas", "Concerto"]
        )
        # as horas voltam com o fuso de Lisboa, tal como foram inseridas
        self.assertEqual(cartaz[1]["inicio"], "2027-06-12T22:00:00+01:00")
        multimedia = self.client.get(self.url_multimedia).json()
        self.assertTrue(
            multimedia[0]["fotografia"].startswith("/media/edicoes/")
        )
        self.assertEqual(multimedia[1]["video_url"], video["video_url"])

    def test_09b_outro_organizador_validado_nao_altera_o_cartaz(self):
        item = ItemCartaz.objects.create(
            edicao=self.e1,
            artista="Banda do Largo",
            atividade="Concerto",
            inicio="2027-06-12T21:00:00+01:00",
        )
        url_item = f"/api/catalogo/itemcartaz/{item.pk}/"
        corpo = json.dumps(self.atuacao("Alterado", "2027-06-12T23:00"))
        self.client.force_login(self.o2)
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Intruso", "2027-06-12T23:00")
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.put(
                url_item, corpo, content_type="application/json"
            ).status_code,
            403,
        )
        self.assertEqual(self.client.delete(url_item).status_code, 403)
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"video_url": "https://example.org/v"}
            ).status_code,
            403,
        )
        self.client.logout()
        self.assertEqual(
            [i["atividade"] for i in self.client.get(self.url_cartaz).json()],
            ["Concerto"],
        )

    def test_organizador_altera_e_apaga(self):
        item = ItemCartaz.objects.create(
            edicao=self.e1,
            atividade="Concerto",
            inicio="2027-06-12T21:00:00+01:00",
        )
        url_item = f"/api/catalogo/itemcartaz/{item.pk}/"
        self.client.force_login(self.o1)
        corpo = json.dumps(
            self.atuacao("Concerto de encerramento", "2027-06-13T23:30")
        )
        self.assertEqual(
            self.client.put(
                url_item, corpo, content_type="application/json"
            ).status_code,
            204,
        )
        item.refresh_from_db()
        self.assertEqual(item.atividade, "Concerto de encerramento")
        self.assertEqual(item.edicao, self.e1)
        self.assertEqual(self.client.delete(url_item).status_code, 204)
        self.assertEqual(ItemCartaz.objects.filter(edicao=self.e1).count(), 0)

    def test_atuacao_tem_de_ficar_dentro_dos_dias_da_edicao(self):
        self.client.force_login(self.o1)
        # do primeiro minuto do primeiro dia ao último minuto do último dia
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Abertura", "2027-06-12T00:00")
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Fecho", "2027-06-13T23:59")
            ).status_code,
            201,
        )
        for fora in (
            "2027-06-11T23:59",
            "2027-06-14T00:00",
            "2031-01-01T10:00",
        ):
            self.assertEqual(
                self.client.post(
                    self.url_cartaz, self.atuacao("Fora das datas", fora)
                ).status_code,
                400,
            )
        # os dias contam-se na hora de Lisboa: 23:30 UTC de 11 de junho já são
        # 00:30 de dia 12
        self.assertEqual(
            self.client.post(
                self.url_cartaz,
                self.atuacao("Madrugada", "2027-06-11T23:30:00Z"),
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Fora", "2027-06-13T23:30:00Z")
            ).status_code,
            400,
        )
        self.assertEqual(ItemCartaz.objects.filter(edicao=self.e1).count(), 3)
        # alterar também não deixa sair dos dias da edição
        item = ItemCartaz.objects.get(atividade="Fecho")
        url_item = f"/api/catalogo/itemcartaz/{item.pk}/"
        corpo = json.dumps(self.atuacao("Fecho", "2027-06-14T01:00"))
        self.assertEqual(
            self.client.put(
                url_item, corpo, content_type="application/json"
            ).status_code,
            400,
        )
        # a atuação continua às 23:59 de dia 13, hora de Lisboa (22:59 em UTC,
        # como fica na base de dados)
        item.refresh_from_db()
        self.assertEqual(item.inicio.isoformat(), "2027-06-13T22:59:00+00:00")

    def test_recusas(self):
        # sem sessão e participante
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Sem sessão", "2027-06-12T20:00")
            ).status_code,
            403,
        )
        self.client.force_login(self.u1)
        self.assertEqual(
            self.client.post(
                self.url_cartaz,
                self.atuacao("Participante", "2027-06-12T20:00"),
            ).status_code,
            403,
        )
        # organizador da edição sem validação
        PerfilUtilizador.objects.filter(user=self.o1).update(
            organizador_validado=False
        )
        self.client.force_login(self.o1)
        self.assertEqual(
            self.client.post(
                self.url_cartaz,
                self.atuacao("Sem validação", "2027-06-12T20:00"),
            ).status_code,
            403,
        )
        PerfilUtilizador.objects.filter(user=self.o1).update(
            organizador_validado=True
        )
        # dados inválidos no cartaz
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("", "2027-06-12T20:00")
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("Sem hora", "")
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                self.url_cartaz, self.atuacao("a" * 181, "2027-06-12T20:00")
            ).status_code,
            400,
        )
        self.assertEqual(ItemCartaz.objects.filter(edicao=self.e1).count(), 0)

    def test_multimedia_recusada_nao_grava_nada(self):
        self.client.force_login(self.o1)
        antes = ficheiros_em("edicoes")
        # nem fotografia nem vídeo, os dois ao mesmo tempo, e endereço só com
        # espaços
        self.assertEqual(
            self.client.post(self.url_multimedia, {}).status_code, 400
        )
        ambos = {
            "fotografia": imagem("a.jpg"),
            "video_url": "https://example.org/v",
        }
        self.assertEqual(
            self.client.post(self.url_multimedia, ambos).status_code, 400
        )
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"video_url": "   "}
            ).status_code,
            400,
        )
        # ficheiro que não é imagem, fotografia acima de 5 MB e fotografia
        # enviada como texto
        nao_imagem = SimpleUploadedFile("notas.txt", b"isto nao e uma imagem")
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"fotografia": nao_imagem}
            ).status_code,
            400,
        )
        pesada = imagem("pesada.jpg", enchimento=5 * 1024 * 1024)
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"fotografia": pesada}
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"fotografia": "largo.jpg"}
            ).status_code,
            400,
        )
        # endereços que não são http nem https
        for endereco in (
            "isto nao e um endereco",
            "ftp://example.org/v.mp4",
            "javascript:alert(1)",
        ):
            self.assertEqual(
                self.client.post(
                    self.url_multimedia, {"video_url": endereco}
                ).status_code,
                400,
            )
        self.assertEqual(MediaEdicao.objects.count(), 0)
        self.assertEqual(ficheiros_em("edicoes"), antes)

    def test_endereco_de_video_com_maiusculas_no_inicio_e_aceite(self):
        self.client.force_login(self.o1)
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"video_url": "HTTPS://example.org/video"}
            ).status_code,
            201,
        )
        self.assertEqual(
            MediaEdicao.objects.get().video_url, "HTTPS://example.org/video"
        )

    def test_corpo_que_nao_e_um_objeto_e_recusado(self):
        item = ItemCartaz.objects.create(
            edicao=self.e1,
            atividade="Concerto",
            inicio="2027-06-12T21:00:00+01:00",
        )
        url_item = f"/api/catalogo/itemcartaz/{item.pk}/"
        self.client.force_login(self.o1)
        for corpo in ("[]", '"texto"', "5", "null"):
            self.assertEqual(
                self.client.post(
                    self.url_cartaz, corpo, content_type="application/json"
                ).status_code,
                400,
            )
            self.assertEqual(
                self.client.put(
                    url_item, corpo, content_type="application/json"
                ).status_code,
                400,
            )
            self.assertEqual(
                self.client.post(
                    self.url_multimedia, corpo, content_type="application/json"
                ).status_code,
                400,
            )
        self.assertEqual(ItemCartaz.objects.filter(edicao=self.e1).count(), 1)
        self.assertEqual(MediaEdicao.objects.count(), 0)

    def test_edicao_por_aprovar_so_e_visivel_para_o_organizador(self):
        self.e1.aprovada = False
        self.e1.save()
        self.assertEqual(self.client.get(self.url_cartaz).status_code, 404)
        self.assertEqual(self.client.get(self.url_multimedia).status_code, 404)
        self.client.force_login(self.o2)
        self.assertEqual(self.client.get(self.url_cartaz).status_code, 404)
        self.client.force_login(self.o1)
        self.assertEqual(self.client.get(self.url_cartaz).status_code, 200)
        self.assertEqual(
            self.client.post(
                self.url_cartaz,
                self.atuacao("Antes da aprovação", "2027-06-12T20:00"),
            ).status_code,
            201,
        )

    def test_apagar_multimedia_retira_a_fotografia_do_disco(self):
        self.client.force_login(self.o1)
        antes = ficheiros_em("edicoes")
        # uma fotografia de 4 MB é aceite
        media_foto = imagem("largo.jpg", enchimento=4 * 1024 * 1024)
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"fotografia": media_foto}
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                self.url_multimedia, {"video_url": "https://example.org/v"}
            ).status_code,
            201,
        )
        self.assertEqual(ficheiros_em("edicoes"), antes + 1)
        foto = MediaEdicao.objects.exclude(fotografia="").get()
        video = MediaEdicao.objects.get(fotografia="")
        # outro organizador validado não apaga
        self.client.force_login(self.o2)
        self.assertEqual(
            self.client.delete(
                f"/api/catalogo/mediaedicao/{foto.pk}/"
            ).status_code,
            403,
        )
        self.assertEqual(ficheiros_em("edicoes"), antes + 1)
        # o organizador da edição apaga o registo e o ficheiro
        self.client.force_login(self.o1)
        self.assertEqual(
            self.client.delete(
                f"/api/catalogo/mediaedicao/{foto.pk}/"
            ).status_code,
            204,
        )
        self.assertEqual(
            self.client.delete(
                f"/api/catalogo/mediaedicao/{video.pk}/"
            ).status_code,
            204,
        )
        self.assertEqual(MediaEdicao.objects.count(), 0)
        self.assertEqual(ficheiros_em("edicoes"), antes)

    def test_nao_encurtar_edicao_sobre_atuacao(self):
        self.client.force_login(self.o1)
        self.client.post(
            self.url_cartaz, self.atuacao("Baile", "2027-06-13T21:00")
        )
        dados = {
            "data_inicio": "2027-06-12",
            "data_fim": "2027-06-12",
            "recinto": self.e1.recinto,
            "latitude": str(self.e1.latitude),
            "longitude": str(self.e1.longitude),
            "preco": 0,
        }
        resposta = self.client.put(
            f"/api/catalogo/gestao/{self.e1.pk}/",
            dados,
            content_type="application/json",
        )
        self.assertEqual(resposta.status_code, 400)
        self.e1.refresh_from_db()
        self.assertEqual(self.e1.data_fim.isoformat(), "2027-06-13")
