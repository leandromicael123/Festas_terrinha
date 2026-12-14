from django.db import migrations


def categorias(apps, editor):
    interesse = apps.get_model("contas", "Interesse")
    for nome in (
        "Romarias",
        "Festas populares",
        "Feiras",
        "Gastronomia",
        "Festivais",
    ):
        interesse.objects.using(editor.connection.alias).get_or_create(
            nome=nome
        )


class Migration(migrations.Migration):
    dependencies = [("contas", "0002_perfilutilizador_pediu_validacao")]
    operations = [migrations.RunPython(categorias, migrations.RunPython.noop)]
