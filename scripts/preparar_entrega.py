"""Cria um ZIP a partir do Git com uma base nova e sem dados pessoais."""

import argparse
import os
import secrets
import subprocess
import sys
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ / "output"
CAPTURAS = (
    "1366-2027", "390-2027", "1366-sugestoes", "390-sugestoes",
    "1366-notas", "390-notas", "390-alive",
    "1366-inicio", "1366-filtros", "1366-ficha",
    "390-inicio", "390-filtros", "390-ficha", "390-cartaz",
    "390-admin", "1366-admin",
)


def preparar_base(backend):
    ambiente = dict(
        os.environ,
        DJANGO_SETTINGS_MODULE="config.settings",
        DJANGO_SECRET_KEY=secrets.token_urlsafe(64),
        PYTHONDONTWRITEBYTECODE="1",
    )
    for argumentos in (
        ["migrate", "--noinput", "--verbosity", "0"],
        ["carregar_2026"],
        ["carregar_programas"],
        ["sincronizar_agenda", "--arquivo"],
        ["migrate", "--check"],
    ):
        subprocess.run(
            [sys.executable, "manage.py", *argumentos],
            cwd=backend,
            env=ambiente,
            check=True,
        )


def incluir(nome):
    caminho = Path(nome)
    return not (
        nome.startswith(("backend/media/", ".impeccable/"))
        or caminho.name.startswith((".env", ".django-secret"))
        or ".sqlite3" in caminho.name
    )


def criar(revisao, capturas):
    dados = subprocess.check_output(
        ["git", "archive", "--format=zip", revisao], cwd=RAIZ
    )
    SAIDA.mkdir(exist_ok=True)
    destino = SAIDA / "Festas-da-Terrinha.zip"
    with TemporaryDirectory(dir=SAIDA) as pasta:
        raiz = Path(pasta)
        with ZipFile(BytesIO(dados)) as codigo:
            nomes = [
                n for n in codigo.namelist()
                if not n.endswith("/") and incluir(n)
            ]
            codigo.extractall(raiz, members=nomes)
        preparar_base(raiz / "backend")
        with ZipFile(raiz / destino.name, "w", ZIP_DEFLATED) as pacote:
            for nome in nomes + ["backend/db.sqlite3"]:
                pacote.write(raiz / nome, nome)
            if capturas:
                for nome in CAPTURAS:
                    foto = f"entrega-chromium-{nome}.png"
                    pacote.write(
                        SAIDA / "playwright" / foto,
                        f"docs/capturas/{nome}.png",
                    )
        (raiz / destino.name).replace(destino)
    print(destino)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revisao", default="HEAD")
    parser.add_argument("--capturas", action="store_true")
    opcoes = parser.parse_args()
    criar(opcoes.revisao, opcoes.capturas)
