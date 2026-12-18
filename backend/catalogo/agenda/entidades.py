import json
from pathlib import Path

from catalogo.models import PaginaOrganizador

FONTES = json.loads(
    Path(__file__).with_name("organizacoes.json").read_text(encoding="utf-8")
)


def associar(edicao, nome=None):
    if edicao.externa_id:
        return
    chave = edicao.chave_externa or f"{edicao.ano}-{edicao.capa}"
    valor = FONTES.get(chave, {}).get("nome") or nome
    if not isinstance(valor, str) or not 1 <= len(valor.strip()) <= 120:
        return
    existentes = PaginaOrganizador.objects.filter(
        conta=None, nome__iexact=valor.strip()
    )
    if existentes.count() > 1:
        return
    edicao.externa = existentes.first() or PaginaOrganizador.objects.create(
        nome=valor.strip()
    )
