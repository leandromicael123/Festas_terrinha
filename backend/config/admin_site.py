from django.contrib.admin import AdminSite
from django.contrib.admin.apps import AdminConfig


class GestaoConfig(AdminConfig):
    default_site = "config.admin_site.GestaoSite"


GRUPOS = {
    "catalogo": "Agenda",
    "comunidade": "Comunidade",
    "contas": "Perfis",
    "auth": "Acessos",
}
NOMES = {
    "PaginaOrganizador": "Organizações externas",
    "EdicaoFesta": "Edições de festas",
    "ItemCartaz": "Programa e artistas",
    "MediaEdicao": "Fotografias e vídeos",
    "Avaliacao": "Avaliações",
    "ComentarioPost": "Comentários",
    "Denuncia": "Denúncias",
    "LikePost": "Gostos",
    "MediaPost": "Imagens de publicações",
    "Post": "Publicações",
    "PerfilUtilizador": "Perfis e organizações",
}


class GestaoSite(AdminSite):
    site_header = "Festas da Terrinha"
    site_title = "Administração de Festas da Terrinha"
    index_title = "Visão geral"
    index_template = "admin/painel.html"

    def get_app_list(self, request, app_label=None):
        grupos = super().get_app_list(request, app_label)
        for grupo in grupos:
            chave = grupo["app_label"]
            grupo["name"] = GRUPOS.get(chave, grupo["name"])
            for modelo in grupo["models"]:
                nome = modelo["object_name"]
                modelo["name"] = NOMES.get(nome, modelo["name"])
        ordem = {nome: i for i, nome in enumerate(GRUPOS)}
        return sorted(grupos, key=lambda g: ordem.get(g["app_label"], 99))

    def index(self, request, extra_context=None):
        from catalogo.painel import estatisticas

        contexto = estatisticas(request, self)
        return super().index(request, {**contexto, **(extra_context or {})})
