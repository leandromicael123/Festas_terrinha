from django.db.models import Avg, Count, F, Q
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.response import Response

from catalogo.models import EdicaoFesta

from .models import Avaliacao, ComentarioPost, Denuncia, Post

ASPETOS = ("musica", "gastronomia", "precos", "organizacao", "acessos")


def com_notas(edicoes):
    real = Q(avaliacoes__oculto=False, avaliacoes__demonstracao=False)
    demo = Q(avaliacoes__oculto=False, avaliacoes__demonstracao=True)
    return edicoes.annotate(
        reais=Count("avaliacoes", filter=real, distinct=True),
        exemplos=Count("avaliacoes", filter=demo, distinct=True),
        media_real=Avg("avaliacoes__estrelas_globais", filter=real),
        media_demo=Avg("avaliacoes__estrelas_globais", filter=demo),
        interesse=F("reais") + Count("favorito", distinct=True),
    )


class Opiniao(serializers.Serializer):
    def get_fields(self):
        campos = super().get_fields()
        for aspeto in ASPETOS:
            campos[aspeto] = serializers.IntegerField(
                min_value=1, max_value=5, allow_null=True, default=None
            )
        return campos

    estrelas_globais = serializers.IntegerField(min_value=1, max_value=5)
    comentario = serializers.CharField(max_length=1000, allow_blank=True)


def apresentar(nota, leitor):
    perfil = getattr(nota.user, "perfil", None)
    return {
        "id": nota.pk,
        "nome": perfil.nome_publico if perfil else "Participante",
        "estrelas": nota.estrelas_globais,
        "aspetos": {campo: getattr(nota, campo) for campo in ASPETOS},
        "resposta": nota.resposta,
        "comentario": nota.comentario,
        "minha": nota.user_id == leitor.pk,
        "demonstracao": nota.demonstracao,
    }


@never_cache
@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticatedOrReadOnly])
def avaliacoes(request, pk):
    edicao = get_object_or_404(EdicaoFesta, pk=pk, aprovada=True)
    user = request.user
    if request.method == "DELETE":
        edicao.avaliacoes.filter(user=user, demonstracao=False).delete()
        return Response(status=204)
    if request.method == "PUT":
        if edicao.avaliacoes.filter(user=user, oculto=True).exists():
            return Response(status=403)
        dados = Opiniao(data=request.data)
        dados.is_valid(raise_exception=True)
        nota, _ = Avaliacao.objects.update_or_create(
            user=user, edicao=edicao, defaults=dados.validated_data
        )
        return Response(apresentar(nota, user))

    notas = edicao.avaliacoes.filter(oculto=False).select_related(
        "user__perfil"
    )
    if notas.filter(demonstracao=False).exists():
        notas = notas.filter(demonstracao=False)
    minha = None
    if user.is_authenticated:
        minha = notas.filter(user=user).first()
    paginador = PageNumberPagination()
    paginador.page_size = 8
    pagina = paginador.paginate_queryset(
        notas.order_by("demonstracao", "-pk"),
        request,
    )
    return Response(
        {
            "aspetos": notas.aggregate(
                **{campo: Avg(campo) for campo in ASPETOS}
            ),
            "minha": apresentar(minha, user) if minha else None,
            "avaliacoes": [apresentar(n, user) for n in pagina],
            "paginas": paginador.page.paginator.num_pages,
        }
    )


def publicacoes(edicao):
    itens = edicao.publicacoes.filter(oculto=False).select_related(
        "user__perfil"
    )
    return [
        {
            "id": p.pk,
            "texto": p.texto,
            "autor": getattr(
                getattr(p.user, "perfil", None), "nome_publico", "Participante"
            ),
            "comentarios": [
                {
                    "id": c.pk,
                    "texto": c.texto,
                    "autor": getattr(
                        getattr(c.user, "perfil", None),
                        "nome_publico",
                        "Participante",
                    ),
                }
                for c in p.comentarios.filter(oculto=False).select_related(
                    "user__perfil"
                )
            ],
        }
        for p in itens.order_by("-data")
    ]


@api_view(["POST"])
def denunciar(request, tipo, pk):
    modelos = {
        "post": Post.objects.filter(edicao__aprovada=True),
        "comentario": ComentarioPost.objects.filter(
            post__oculto=False, post__edicao__aprovada=True
        ),
        "avaliacao": Avaliacao.objects.filter(edicao__aprovada=True),
    }
    campo = serializers.CharField(max_length=500)
    motivo = campo.run_validation(request.data.get("motivo"))
    if tipo not in modelos:
        return Response(status=404)
    alvo = get_object_or_404(modelos[tipo], pk=pk, oculto=False)
    Denuncia.objects.get_or_create(
        autor=request.user,
        decidida=False,
        **{tipo: alvo},
        defaults={"motivo": motivo},
    )
    return Response(status=204)


@api_view(["PUT"])
def responder(request, pk):
    nota = get_object_or_404(Avaliacao, pk=pk, oculto=False)
    if nota.edicao.organizador_id != request.user.pk or not getattr(
        getattr(request.user, "perfil", None), "organizador_validado", False
    ):
        return Response(status=403)
    nota.resposta = serializers.CharField(max_length=1000).run_validation(
        request.data.get("texto")
    )
    nota.save(update_fields=["resposta"])
    return Response(status=204)
