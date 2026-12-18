"""Identidade pública, edição da página e gestão de uma festa."""

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import F, Sum
from django.shortcuts import get_object_or_404
from django.utils.timezone import localdate
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response

from comunidade.models import ComentarioPost, Favorito, LikePost
from comunidade.notas import ASPETOS, classificar
from comunidade.views import com_notas, publicacoes

from .models import AtividadeEdicao, EdicaoFesta, PaginaOrganizador
from .serializers import ResultadoSerializer


class Organizador(BasePermission):
    def has_permission(self, request, view):
        return getattr(
            getattr(request.user, "perfil", None),
            "organizador_validado",
            False,
        )


class Bloco(serializers.Serializer):
    tipo = serializers.ChoiceField(choices=["texto", "categoria", "destaque"])
    titulo = serializers.CharField(max_length=90)
    valor = serializers.CharField(max_length=800)


class Pagina(serializers.ModelSerializer):
    blocos = Bloco(many=True, max_length=12, required=False)
    cor = serializers.ChoiceField(choices=["verde", "vinho", "azul"])

    class Meta:
        model = PaginaOrganizador
        fields = ("nome", "descricao", "site", "cor", "localidade", "blocos")

    def validate_site(self, valor):
        if valor and not valor.startswith("https://"):
            raise serializers.ValidationError("Usa um endereço HTTPS.")
        return valor

    def validate_blocos(self, blocos):
        proprias = self.context["edicoes"]
        usados = set()
        for bloco in blocos:
            tipo, valor = bloco["tipo"], bloco["valor"]
            if tipo == "texto":
                continue
            if (tipo, valor) in usados:
                raise serializers.ValidationError("Este bloco já existe.")
            usados.add((tipo, valor))
            if tipo == "categoria":
                valido = proprias.filter(festa__categoria=valor).exists()
            else:
                valido = (
                    valor.isascii()
                    and valor.isdigit()
                    and len(valor) <= 15
                    and proprias.filter(pk=int(valor)).exists()
                )
            if not valido:
                raise serializers.ValidationError("Escolha indisponível.")
        return blocos


def pagina_conta(conta):
    pagina = getattr(conta, "pagina_festas", None)
    if pagina:
        return pagina
    perfil = getattr(conta, "perfil", None)
    return PaginaOrganizador(
        nome=getattr(perfil, "nome_publico", "") or "Organização",
        conta=conta,
    )


def identidade(edicao):
    if edicao.externa_id:
        nome = edicao.externa.nome
        chave = f"externa-{edicao.externa_id}"
    elif getattr(
        getattr(edicao.organizador, "perfil", None),
        "organizador_validado",
        False,
    ):
        nome = pagina_conta(edicao.organizador).nome
        chave = f"conta-{edicao.organizador_id}"
    else:
        nome = "Organização por confirmar"
        chave = f"arquivo-{edicao.festa_id}"
    return {"nome": nome, "chave": chave}


@never_cache
@api_view(["GET", "PUT"])
@permission_classes([Organizador])
def editar_pagina(request):
    pagina = pagina_conta(request.user)
    if request.method == "PUT":
        dados = Pagina(
            pagina,
            data=request.data,
            context={"edicoes": request.user.edicoes_organizadas.all()},
        )
        dados.is_valid(raise_exception=True)
        dados.save()
    return Response(Pagina(pagina).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def pagina_publica(request, tipo, pk):
    if pk > 2**63 - 1:
        return Response(status=404)
    edicoes = EdicaoFesta.objects.filter(aprovada=True).select_related("festa")
    if tipo == "conta":
        conta = get_object_or_404(
            get_user_model(),
            pk=pk,
            is_active=True,
            perfil__organizador_validado=True,
        )
        pagina = pagina_conta(conta)
        edicoes = edicoes.filter(organizador=conta, externa=None)
    elif tipo == "externa":
        pagina = get_object_or_404(PaginaOrganizador, pk=pk, conta=None)
        edicoes = edicoes.filter(externa=pagina)
    elif tipo == "arquivo":
        edicoes = edicoes.filter(festa_id=pk, externa=None).exclude(
            organizador__perfil__organizador_validado=True
        )
        evento = edicoes.first()
        if not evento:
            return Response(status=404)
        pagina = PaginaOrganizador(
            nome="Organização por confirmar",
            descricao=f"Edições de {evento.festa.nome} no arquivo.",
        )
    else:
        return Response(status=404)
    festas = ResultadoSerializer(com_notas(edicoes), many=True).data
    dados = Pagina(pagina).data
    permitidos = {
        "categoria": {e["categoria"] for e in festas},
        "destaque": {str(e["id"]) for e in festas},
    }
    dados["blocos"] = [
        b
        for b in dados["blocos"]
        if b["tipo"] == "texto" or b["valor"] in permitidos[b["tipo"]]
    ]
    return Response({**dados, "festas": festas, "hoje": localdate()})


def incrementar(edicao, campo):
    dia = localdate()
    registos = AtividadeEdicao.objects.filter(edicao=edicao, dia=dia)
    if not registos.update(**{campo: F(campo) + 1}):
        _, criado = AtividadeEdicao.objects.get_or_create(
            edicao=edicao, dia=dia, defaults={campo: 1}
        )
        if not criado:
            registos.update(**{campo: F(campo) + 1})


@api_view(["POST"])
@permission_classes([AllowAny])
def clique(request, pk):
    edicao = get_object_or_404(EdicaoFesta, pk=pk, aprovada=True)
    if not request.user.is_staff and edicao.organizador_id != request.user.pk:
        incrementar(edicao, "cliques")
    return Response(status=204)


@never_cache
@api_view(["GET"])
@permission_classes([Organizador])
def painel_edicao(request, pk):
    edicoes = classificar(
        request.user.edicoes_organizadas.all(), incluir_exemplos=False
    )
    edicao = get_object_or_404(edicoes, pk=pk)
    dias = 30 if request.GET.get("dias") == "30" else 7
    hoje = localdate()
    primeiro = hoje - timedelta(days=dias - 1)
    valores = {
        a.dia: a for a in edicao.atividade.filter(dia__range=(primeiro, hoje))
    }
    serie = []
    for i in range(dias):
        dia = primeiro + timedelta(days=i)
        linha = valores.get(dia)
        serie.append(
            {
                "dia": dia,
                "consultas": linha.consultas if linha else 0,
                "cliques": linha.cliques if linha else 0,
            }
        )
    totais = edicao.atividade.aggregate(
        cliques=Sum("cliques", default=0),
        consultas=Sum("consultas", default=0),
    )
    posts = publicacoes(edicao, request.user)
    return Response(
        {
            **totais,
            "serie": serie,
            "media": edicao.media_real,
            "aspetos": {
                nome: getattr(edicao, f"media_{nome}") for nome in ASPETOS
            },
            "favoritos": Favorito.objects.filter(edicao=edicao).count(),
            "gostos": LikePost.objects.filter(
                post__edicao=edicao, post__oculto=False
            ).count(),
            "publicacoes": posts,
            "avaliacoes": [
                {
                    "autor": getattr(
                        getattr(n.user, "perfil", None),
                        "nome_publico",
                        "Participante",
                    ),
                    "nota": n.estrelas_globais,
                    "texto": n.comentario,
                    "resposta": n.resposta,
                }
                for n in edicao.avaliacoes.filter(
                    oculto=False, demonstracao=False
                )
                .select_related("user__perfil")
                .order_by("-pk")
            ],
        }
    )


@api_view(["DELETE"])
@permission_classes([Organizador])
@transaction.atomic
def remover_comentario(request, pk, comentario):
    alvo = get_object_or_404(
        ComentarioPost,
        pk=comentario,
        post__edicao_id=pk,
        post__edicao__organizador=request.user,
        post__oculto=False,
        oculto=False,
    )
    alvo.oculto = True
    alvo.save(update_fields=["oculto"])
    return Response(status=204)
