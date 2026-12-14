import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.forms import UserCreationForm
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods

from .models import PerfilUtilizador


@never_cache
@csrf_protect
@require_http_methods(["POST"])
def registo(request):
    if request.user.is_authenticated:
        return JsonResponse({"detail": "Já tens sessão iniciada."}, status=400)
    try:
        campos = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        campos = None
    if not isinstance(campos, dict) or not all(
        isinstance(campos.get(chave), str)
        for chave in ("username", "password", "nome")
    ):
        return JsonResponse({"detail": "Preenche os dados."}, status=400)
    nome = campos["nome"].strip()
    if not 1 <= len(nome) <= 60:
        return JsonResponse({"detail": "Verifica o nome público."}, status=400)
    form = UserCreationForm(
        {
            "username": campos["username"],
            "password1": campos["password"],
            "password2": campos["password"],
        }
    )
    if not form.is_valid():
        return JsonResponse(
            {"detail": next(iter(form.errors.values()))[0]}, status=400
        )
    try:
        with transaction.atomic():
            user = form.save()
            PerfilUtilizador.objects.create(
                user=user,
                nome_publico=nome,
                pediu_validacao=campos.get("organizador") is True,
            )
    except IntegrityError:
        return JsonResponse({"detail": "Nome indisponível."}, status=400)
    login(request, user)
    return resposta_sessao(request)


@never_cache
@csrf_protect
@require_http_methods(["GET", "POST", "DELETE"])
def sessao(request):
    if request.method == "POST":
        try:
            dados = json.loads(request.body)
        except (ValueError, UnicodeDecodeError):
            dados = None
        if not isinstance(dados, dict) or not all(
            isinstance(dados.get(k), str) for k in ("username", "password")
        ):
            return JsonResponse(
                {"detail": "Indica username e password."}, status=400
            )
        user = authenticate(
            request, username=dados["username"], password=dados["password"]
        )
        if user is None:
            return JsonResponse(
                {"detail": "Credenciais inválidas."}, status=401
            )
        login(request, user)
    elif request.method == "DELETE":
        logout(request)
    return resposta_sessao(request)


def resposta_sessao(request):
    user = request.user
    perfil = getattr(user, "perfil", None)
    return JsonResponse(
        {
            "user": {
                "id": user.pk,
                "username": user.get_username(),
                "organizador": bool(perfil and perfil.organizador_validado),
                "pendente": bool(perfil and perfil.pediu_validacao),
                "localidade": perfil.localidade_preferida if perfil else "",
                "admin": user.is_staff,
            }
            if user.is_authenticated
            else None,
            "csrfToken": get_token(request),
        }
    )


@never_cache
@csrf_protect
@require_http_methods(["POST"])
def pedir_validacao(request):
    if not request.user.is_authenticated:
        return JsonResponse({}, status=403)
    perfil, _ = PerfilUtilizador.objects.get_or_create(
        user=request.user, defaults={"nome_publico": "Participante"}
    )
    perfil.pediu_validacao = True
    perfil.save(update_fields=["pediu_validacao"])
    return resposta_sessao(request)
