"""Exemplos fictícios destinados ao calendário de demonstração de 2026."""

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from catalogo.models import EdicaoFesta
from comunidade.models import Avaliacao
from contas.models import PerfilUtilizador

NOMES = ("Rita", "Manuel", "Inês", "Duarte", "Teresa")
EXEMPLOS = {
    "viagem": [
        (5, "Ficámos junto à muralha para ver o cortejo passar."),
        (4, "As crianças gostaram das oficinas. Havia fila para as tabernas."),
        (5, "O castelo iluminado valeu a subida ao fim da tarde."),
        (5, "Fomos dois dias para conseguir ver os espetáculos à noite."),
        (5, "A melhor parte foi conversar com os artesãos."),
    ],
    "cruzes": [
        (5, "Os tapetes de pétalas impressionam vistos de perto."),
        (5, "Gostei de procurar o arco da minha freguesia."),
        (4, "Fomos de comboio e fizemos o resto do caminho a pé."),
        (4, "A procissão foi o ponto alto para a minha família."),
    ],
    "coura": [
        (5, "Da encosta vê-se o palco todo."),
        (5, "A praia fluvial soube bem antes dos concertos."),
        (5, "Voltaria pela música e pelo ambiente junto ao rio."),
        (4, "Levem um casaco para os últimos concertos."),
    ],
    "gualterianas": [
        (5, "Fomos na segunda-feira para ver a Marcha. Ficámos até ao fim."),
        (4, "Vale a pena passar no Toural depois de escurecer."),
        (5, "A minha filha adorou os carros da Marcha."),
    ],
    "sardinha": [
        (5, "Comemos as sardinhas no pão junto ao rio."),
        (5, "Chegámos cedo e conseguimos mesa para os seis."),
        (5, "Voltámos no dia seguinte para o concerto."),
    ],
    "remedios": [
        (4, "Vimos a procissão da avenida. Convém chegar com tempo."),
        (5, "Subimos o escadório antes de a festa começar lá em baixo."),
        (4, "Muito movimento no centro no dia 8."),
    ],
    "agonia": [
        (5, "Vi o desfile das mordomas com a minha avó."),
        (4, "Na Ribeira ainda apanhámos os moradores a fazer os tapetes."),
    ],
    "joao": [
        (5, "Vimos o fogo da margem de Gaia."),
        (5, "O martelinho veio connosco até casa."),
    ],
    "antonio": [
        (4, "O arraial da coletividade foi a melhor parte da noite."),
        (4, "Em Alfama foi mais fácil andar a pé do que tentar estacionar."),
    ],
    "flor": [
        (5, "As crianças ficaram encantadas com os carros floridos."),
        (5, "Gostei dos tapetes na Avenida Arriaga."),
    ],
    "obidos": [
        (4, "Fomos trajados e aproveitámos o desconto do bilhete."),
        (3, "O torneio foi giro, mas esperámos muito para jantar."),
    ],
    "mateus": [
        (4, "A primeira paragem foi a banca das farturas."),
        (5, "Passámos a tarde nos divertimentos e ficámos para a música."),
    ],
}


class Command(BaseCommand):
    help = "Carrega opiniões fictícias, identificadas como demonstração."

    @transaction.atomic
    def handle(self, *args, **options):
        autores = []
        for i, nome in enumerate(NOMES):
            user, criado = get_user_model().objects.get_or_create(
                username=f"exemplo_terrinha_{i}",
                defaults={"is_active": False},
            )
            if criado:
                user.set_unusable_password()
                user.save(update_fields=["password"])
                PerfilUtilizador.objects.create(user=user, nome_publico=nome)
            elif user.is_active or user.has_usable_password():
                raise CommandError("Conta de exemplo indisponível.")
            autores.append(user)

        edicoes = EdicaoFesta.objects.filter(
            ano=2026, organizador__username="arquivo_terrinha", aprovada=True
        )
        for edicao in edicoes:
            for i, (nota, texto) in enumerate(EXEMPLOS.get(edicao.capa, [])):
                exemplo, _ = Avaliacao.objects.get_or_create(
                    user=autores[i],
                    edicao=edicao,
                    defaults={
                        "demonstracao": True,
                        "estrelas_globais": nota,
                        "comentario": texto,
                    },
                )
                if exemplo.demonstracao and exemplo.organizacao is None:
                    exemplo.organizacao = nota
                    exemplo.acessos = max(1, nota - (i % 3))
                    exemplo.precos = max(1, nota - 1)
                    if edicao.capa != "sardinha" or i:
                        exemplo.musica = min(5, nota + (i % 2))
                    if i % 2 == 0:
                        exemplo.gastronomia = min(5, nota + 1)
                    exemplo.save()
        self.stdout.write("Avaliações de demonstração disponíveis.")
