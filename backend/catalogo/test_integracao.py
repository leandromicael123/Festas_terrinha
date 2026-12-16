from datetime import timedelta
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.utils.timezone import localdate, now

from comunidade.models import Avaliacao, ComentarioPost, Denuncia, Post
from contas.models import Interesse, PerfilUtilizador

from .models import EdicaoFesta, ItemCartaz

GESTAO = "/api/catalogo/gestao/"
PESQUISA = "/api/catalogo/edicoes/pesquisa/"
JSON = "application/json"


class PercursosTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("carregar_2026", stdout=StringIO())
        cls.e = EdicaoFesta.objects.get(capa="agonia")
        cls.ficha = f"/api/catalogo/edicoes/{cls.e.pk}/ficha/"
        cls.user = get_user_model().objects.create_user("participante")
        cls.outro = get_user_model().objects.create_user("segundo")
        cls.admin = get_user_model().objects.create_superuser("admin")
        cls.perfil = PerfilUtilizador.objects.create(
            user=cls.user, nome_publico="Ana"
        )

    def acao(self, modelo, acao, identificador):
        opts = modelo._meta
        url = f"/admin/{opts.app_label}/{opts.model_name}/"
        return self.client.post(
            url, {"action": acao, "_selected_action": identificador}
        )

    def test_validacao_aprovacao_e_historico(self):
        dados = {
            "nome": "Festa do Jardim",
            "categoria": "Feiras",
            "localidade": "Lagos",
            "distrito": "Faro",
            "concelho": "Lagos",
            "data_inicio": "2026-09-01",
            "data_fim": "2026-09-02",
            "recinto": "Jardim",
            "latitude": 37,
            "longitude": -8,
            "preco": 0,
            "aprovada": True,
        }
        self.client.force_login(self.user)
        self.client.post("/api/contas/validacao/")
        self.acao(PerfilUtilizador, "validar", self.perfil.pk)
        self.assertEqual(
            self.client.post(GESTAO, dados, JSON).status_code, 403
        )
        self.client.force_login(self.admin)
        self.acao(PerfilUtilizador, "validar", self.perfil.pk)
        self.client.force_login(self.user)
        estado = self.client.post("/api/contas/validacao/").json()["user"]
        self.assertTrue(estado["organizador"])
        self.assertFalse(estado["pendente"])
        self.perfil.refresh_from_db()
        self.assertFalse(self.perfil.pediu_validacao)
        for ano in (1899, 2201):
            fora = dict(
                dados,
                data_inicio=f"{ano}-09-01",
                data_fim=f"{ano}-09-02",
            )
            resposta = self.client.post(GESTAO, fora, JSON)
            self.assertEqual(resposta.status_code, 400)
        resposta = self.client.post(GESTAO, dados, JSON)
        self.assertEqual(resposta.status_code, 201)
        pk = resposta.json()["id"]
        self.assertFalse(resposta.json()["aprovada"])
        url = f"{GESTAO}{pk}/"
        dados.update(recinto="Praça", preco=4, data_fim="2026-09-03")
        self.assertEqual(self.client.put(url, dados, JSON).status_code, 200)
        PerfilUtilizador.objects.create(
            user=self.outro, nome_publico="Rui", organizador_validado=True
        )
        self.client.force_login(self.outro)
        self.assertEqual(self.client.put(url, dados, JSON).status_code, 404)
        self.assertEqual(
            self.client.get(PESQUISA, {"q": "Jardim"}).json()["total"], 0
        )
        self.client.force_login(self.admin)
        self.acao(EdicaoFesta, "aprovar", pk)
        item = self.client.get(PESQUISA, {"q": "Jardim"}).json()["resultados"][
            0
        ]
        self.assertEqual(item["recinto"], "Praça")
        self.assertEqual(item["preco"], "4.00")
        self.client.force_login(self.user)
        dados.update(
            festa=item["festa"],
            data_inicio="2027-09-01",
            data_fim="2027-09-02",
        )
        novo = self.client.post(GESTAO, dados, JSON).json()
        self.client.force_login(self.admin)
        self.acao(EdicaoFesta, "aprovar", novo["id"])
        historico = self.client.get(
            f"/api/catalogo/festas/{item['festa']}/"
        ).json()
        self.assertEqual(
            [i["ano"] for i in historico["historico"]], [2027, 2026]
        )
        self.client.force_login(self.user)
        repetida = self.client.post(GESTAO, dados, JSON)
        self.assertEqual(repetida.status_code, 400)
        # A edição de 2027 pode ter passado a outra organização.
        EdicaoFesta.objects.filter(pk=novo["id"]).update(
            organizador=self.outro
        )
        for resposta in (
            self.client.post(GESTAO, dados, JSON),
            self.client.put(url, dados, JSON),
        ):
            self.assertEqual(resposta.status_code, 400)
            self.assertIn("Já existe uma edição", resposta.json()["detail"])
        original = EdicaoFesta.objects.get(pk=pk)
        self.assertEqual(original.ano, 2026)
        self.assertTrue(original.aprovada)

    def test_moderacao_recalcula_medias_e_pesquisa(self):
        alta = Avaliacao.objects.create(
            edicao=self.e, user=self.user, estrelas_globais=5, musica=4
        )
        Avaliacao.objects.create(
            edicao=self.e, user=self.outro, estrelas_globais=3
        )
        post = Post.objects.create(edicao=self.e, user=self.user, texto="um")
        outro = Post.objects.create(
            edicao=self.e, user=self.user, texto="dois"
        )
        comentario = ComentarioPost.objects.create(
            post=outro, user=self.outro, texto="comentário"
        )
        self.client.force_login(self.outro)
        for tipo, alvo in (
            ("post", post),
            ("comentario", comentario),
            ("avaliacao", alta),
        ):
            resp = self.client.post(
                f"/api/denuncias/{tipo}/{alvo.pk}/",
                {"motivo": "analisar"},
                JSON,
            )
            self.assertEqual(resp.status_code, 204)
        ids = list(Denuncia.objects.values_list("pk", flat=True))
        self.acao(Denuncia, "ocultar", ids)
        ItemCartaz.objects.create(
            edicao=self.e,
            artista="Banda Cana",
            inicio=now(),
            atividade="Baile",
        )
        filtros = {
            "q": "banda cana",
            "nota": 4,
            "concelho": "Viana do Castelo",
            "distrito": "Viana do Castelo",
            "entrada": "livre",
            "categoria": "Romarias",
            "inicio": "2026-08-20",
        }
        self.assertEqual(self.client.get(PESQUISA, filtros).json()["total"], 1)
        self.client.force_login(self.admin)
        self.acao(Denuncia, "ocultar", ids)
        self.assertEqual(self.client.get(PESQUISA, filtros).json()["total"], 0)
        dados = self.client.get(self.ficha).json()
        self.assertEqual(dados["notas"]["media"], 3)
        self.assertEqual(len(dados["publicacoes"]), 1)
        self.assertFalse(dados["publicacoes"][0]["comentarios"])
        notas = self.client.get(
            f"/api/catalogo/edicoes/{self.e.pk}/avaliacoes/"
        ).json()
        self.assertIsNone(notas["aspetos"]["musica"])

    def test_sugestoes_por_data_e_sinais_da_conta(self):
        hoje = localdate()
        EdicaoFesta.objects.update(aprovada=False)
        self.e.aprovada = True
        self.e.data_inicio = hoje - timedelta(days=2)
        self.e.data_fim = hoje - timedelta(days=1)
        self.e.save()
        for capa, dias in (("joao", 10), ("cruzes", 20)):
            data = hoje + timedelta(days=dias)
            EdicaoFesta.objects.filter(capa=capa).update(
                aprovada=True, data_inicio=data, data_fim=data
            )
        self.client.force_login(self.user)

        def ordem():
            return [
                r["capa"]
                for r in self.client.get("/api/catalogo/sugestoes/").json()
            ]

        self.assertEqual(ordem(), ["joao", "cruzes"])
        self.perfil.interesses.add(Interesse.objects.get(nome="Romarias"))
        self.assertEqual(ordem()[0], "cruzes")
        self.perfil.interesses.clear()
        self.user.favoritos.create(edicao=self.e)
        self.assertEqual(ordem()[0], "cruzes")
        self.user.favoritos.all().delete()
        Avaliacao.objects.create(
            user=self.user, edicao=self.e, estrelas_globais=5
        )
        self.assertEqual(ordem()[0], "cruzes")
