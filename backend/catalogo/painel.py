"""Indicadores disponíveis segundo as permissões de cada conta da equipa."""

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count
from django.db.models.functions import TruncMonth
from django.urls import reverse
from django.utils.timezone import localdate

from comunidade.models import Avaliacao, Denuncia, Favorito
from contas.models import PerfilUtilizador

from .models import ConsultasDiarias, EdicaoFesta


def barras(pares):
    topo = max((n for _, n in pares), default=0) or 1
    return [
        {"nome": nome, "total": n, "percentagem": round(100 * n / topo)}
        for nome, n in pares
    ]


def consultas(hoje, dias):
    inicio = hoje - timedelta(days=dias - 1)
    registos = dict(
        ConsultasDiarias.objects.filter(dia__range=(inicio, hoje)).values_list(
            "dia", "total"
        )
    )
    datas = [inicio + timedelta(days=i) for i in range(dias)]
    return {
        "dias": dias,
        "inicio": inicio,
        "total": sum(registos.values()),
        "serie": barras([(dia, registos.get(dia, 0)) for dia in datas]),
    }


def calendario(proximas):
    grupos = (
        proximas.values("festa__categoria")
        .annotate(n=Count("pk"))
        .order_by("-n", "festa__categoria")
    )
    meses = (
        proximas.annotate(mes=TruncMonth("data_inicio"))
        .values("mes")
        .annotate(n=Count("pk"))
        .order_by("mes")
    )
    return {
        "categorias": barras(
            [(g["festa__categoria"], g["n"]) for g in grupos]
        ),
        "meses": barras([(m["mes"], m["n"]) for m in meses]),
        "proximas": proximas.select_related("festa")[:5],
    }


def estatisticas(request, site):
    hoje = localdate()
    dias = 30 if request.GET.get("dias") == "30" else 7
    dados = {"hoje": hoje, "indicadores": [], "pendentes": []}

    def autorizado(modelo):
        return site.get_model_admin(modelo).has_view_or_change_permission(
            request
        )

    def linha(grupo, modelo, titulo, filtro="", **campos):
        if not autorizado(modelo):
            return
        meta = modelo._meta
        rota = f"admin:{meta.app_label}_{meta.model_name}_changelist"
        dados[grupo].append(
            {
                "nome": titulo,
                "total": modelo.objects.filter(**campos).count(),
                "url": reverse(rota) + filtro,
            }
        )

    if autorizado(EdicaoFesta):
        proximas = EdicaoFesta.objects.filter(
            aprovada=True, data_inicio__gte=hoje
        )
        dados.update(calendario(proximas))
        dados["consultas"] = consultas(hoje, dias)
        linha(
            "indicadores",
            EdicaoFesta,
            "Próximas edições",
            f"?aprovada__exact=1&data_inicio__gte={hoje}",
            aprovada=True,
            data_inicio__gte=hoje,
        )
    linha(
        "indicadores",
        get_user_model(),
        "Contas ativas",
        "?is_active__exact=1",
        is_active=True,
    )
    linha("indicadores", Favorito, "Favoritos guardados")
    linha(
        "indicadores",
        Avaliacao,
        "Avaliações públicas",
        "?oculto__exact=0&demonstracao__exact=0",
        oculto=False,
        demonstracao=False,
    )
    linha(
        "pendentes",
        EdicaoFesta,
        "Edições para aprovar",
        "?aprovada__exact=0",
        aprovada=False,
    )
    linha(
        "pendentes",
        PerfilUtilizador,
        "Pedidos de organizador",
        "?pediu_validacao__exact=1&organizador_validado__exact=0",
        pediu_validacao=True,
        organizador_validado=False,
    )
    linha(
        "pendentes",
        Denuncia,
        "Denúncias por resolver",
        "?decidida__exact=0",
        decidida=False,
    )
    return dados
