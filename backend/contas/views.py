import json

from django.contrib.auth import authenticate, login, logout
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Interesse, PerfilUtilizador
from .serializers import InteresseSerializer, PerfilSerializer


@never_cache
@csrf_protect
@require_http_methods(["GET", "POST", "DELETE"])
def sessao(request):
    if request.method == "POST":
        try:
            dados = json.loads(request.body)
        except (ValueError, UnicodeDecodeError):
            dados = None
        if not isinstance(dados, dict) or not all(isinstance(dados.get(k), str) for k in ("username", "password")):
            return JsonResponse({"detail": "Indica username e password."}, status=400)
        user = authenticate(request, username=dados["username"], password=dados["password"])
        if user is None:
            return JsonResponse({"detail": "Credenciais inválidas."}, status=401)
        login(request, user)
    elif request.method == "DELETE":
        logout(request)
    user = request.user
    return JsonResponse({
        "user": {"id": user.pk, "username": user.get_username()} if user.is_authenticated else None,
        "csrfToken": get_token(request),
    })


@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def perfil(request):
    try:
        perfil = PerfilUtilizador.objects.get(user=request.user)
    except PerfilUtilizador.DoesNotExist:
        perfil = PerfilUtilizador.objects.create(user=request.user, nome_publico=request.user.username)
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