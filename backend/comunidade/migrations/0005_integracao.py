"""Reconcilia os dois históricos SQLite e as instalações novas."""

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def completar_esquema(apps, editor):
    # O SQLite recria tabelas ao adicionar campos pelo ORM. Uma recriação
    # antes de reconhecer todos os campos apagaria os do outro histórico.
    conexao = editor.connection
    if conexao.vendor != "sqlite":
        raise RuntimeError("Esta migração requer SQLite.")
    with conexao.cursor() as cursor:

        def colunas(tabela):
            return {
                c.name
                for c in conexao.introspection.get_table_description(
                    cursor, tabela
                )
            }

        if "oculta" in colunas("comunidade_avaliacao"):
            editor.execute(
                "ALTER TABLE comunidade_avaliacao "
                "RENAME COLUMN oculta TO oculto"
            )

        booleano = "bool NOT NULL DEFAULT 0"
        for tabela, campo, tipo in (
            ("comunidade_post", "oculto", booleano),
            ("comunidade_comentariopost", "oculto", booleano),
            ("comunidade_avaliacao", "oculto", booleano),
            ("comunidade_avaliacao", "demonstracao", booleano),
            ("comunidade_avaliacao", "resposta", "text NOT NULL DEFAULT ''"),
        ):
            if campo not in colunas(tabela):
                editor.execute(
                    f"ALTER TABLE {tabela} ADD COLUMN {campo} {tipo}"
                )
        if "comunidade_denuncia" not in conexao.introspection.table_names():
            editor.create_model(apps.get_model("comunidade", "Denuncia"))


class Migration(migrations.Migration):
    dependencies = [
        ("comunidade", "0003_avaliacao_oculto_avaliacao_resposta_and_more"),
        ("comunidade", "0004_avaliacao_avaliacao_unica_por_conta"),
    ]
    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AddField(
                    model_name="avaliacao",
                    name="demonstracao",
                    field=models.BooleanField(default=False, editable=False),
                ),
                migrations.AddField(
                    model_name="avaliacao",
                    name="oculto",
                    field=models.BooleanField(default=False),
                ),
                migrations.AddField(
                    model_name="avaliacao",
                    name="resposta",
                    field=models.TextField(blank=True),
                ),
                migrations.AddField(
                    model_name="comentariopost",
                    name="oculto",
                    field=models.BooleanField(default=False),
                ),
                migrations.AddField(
                    model_name="post",
                    name="oculto",
                    field=models.BooleanField(default=False),
                ),
                migrations.CreateModel(
                    name="Denuncia",
                    fields=[
                        (
                            "id",
                            models.BigAutoField(
                                auto_created=True,
                                primary_key=True,
                                serialize=False,
                                verbose_name="ID",
                            ),
                        ),
                        ("motivo", models.CharField(max_length=500)),
                        ("data", models.DateTimeField(auto_now_add=True)),
                        ("decidida", models.BooleanField(default=False)),
                        (
                            "autor",
                            models.ForeignKey(
                                on_delete=django.db.models.deletion.CASCADE,
                                to=settings.AUTH_USER_MODEL,
                            ),
                        ),
                        (
                            "avaliacao",
                            models.ForeignKey(
                                null=True,
                                on_delete=django.db.models.deletion.CASCADE,
                                to="comunidade.avaliacao",
                            ),
                        ),
                        (
                            "comentario",
                            models.ForeignKey(
                                null=True,
                                on_delete=django.db.models.deletion.CASCADE,
                                to="comunidade.comentariopost",
                            ),
                        ),
                        (
                            "post",
                            models.ForeignKey(
                                null=True,
                                on_delete=django.db.models.deletion.CASCADE,
                                to="comunidade.post",
                            ),
                        ),
                    ],
                ),
            ]
        ),
        migrations.RunPython(completar_esquema),
        # O Django recria a tabela com uma única restrição, já com todos
        # os campos. Duplicados interrompem a transação sem apagar dados.
        migrations.AddConstraint(
            model_name="avaliacao",
            constraint=models.UniqueConstraint(
                fields=("user", "edicao"), name="avaliacao_unica_por_edicao"
            ),
        ),
    ]
