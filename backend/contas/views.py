import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.forms import UserCreationForm
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Interesse, PerfilUtilizador
from .serializers import InteresseSerializer, PerfilSerializer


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
    """Entrega o token CSRF atual após cada mudança de sessão."""
    user = request.user
    perfil = getattr(user, "perfil", None)
    return JsonResponse(
        {
            "user": {
                "id": user.pk,
                "username": user.get_username(),
                "organizador": bool(perfil and perfil.organizador_validado),
                "pendente": bool(
                    perfil
                    and perfil.pediu_validacao
                    and not perfil.organizador_validado
                ),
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
    if not perfil.organizador_validado and not perfil.pediu_validacao:
        perfil.pediu_validacao = True
        perfil.save(update_fields=["pediu_validacao"])
    return resposta_sessao(request)


@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def perfil(request):
    perfil, _ = PerfilUtilizador.objects.get_or_create(
        user=request.user, defaults={"nome_publico": "Participante"}
    )
    if request.method == "GET":
        serializer = PerfilSerializer(perfil)
        return Response(serializer.data)
    serializer = PerfilSerializer(perfil, data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET"])
@permission_classes([AllowAny])
def interesses(request):
    lista = Interesse.objects.order_by("nome")
    serializer = InteresseSerializer(lista, many=True)
    return Response(serializer.data)
