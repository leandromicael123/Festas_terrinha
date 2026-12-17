from zoneinfo import ZoneInfo


def zona_da_festa(distrito):
    nome = {
        "Açores": "Atlantic/Azores",
        "Madeira": "Atlantic/Madeira",
    }.get(distrito, "Europe/Lisbon")
    return ZoneInfo(nome)
