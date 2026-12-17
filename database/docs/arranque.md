# Base SQLite de Festas da Terrinha

A base de trabalho é `backend/db.sqlite3`. O Git guarda os modelos e as migrações. Cada elemento da equipa altera apenas a sua base local.

## Inicializar ou atualizar

Com o ambiente Python ativo, executar em `backend/`:

```sh
python manage.py migrate
python manage.py carregar_2026
python manage.py carregar_programas
python manage.py sincronizar_agenda --arquivo
python manage.py showmigrations contas catalogo comunidade
```

As migrações criam as tabelas, índices e chaves estrangeiras. O comando `carregar_2026` acrescenta 12 edições com fontes e fotografias. O comando `carregar_programas` acrescenta os horários e duas edições de 2027. O comando `sincronizar_agenda --arquivo` acrescenta outras 79 edições a partir da recolha revista. A migração `0004_agenda_externa` inclui uma chave de origem única, uma assinatura para proteger alterações locais e uma restrição que distingue um dia anunciado de uma hora exata. Consultar o [guia de sincronização](../../backend/docs/arranque.md).

A cópia histórica `database/db_demo.sqlite3` é anterior à pesquisa. Iniciar uma base limpa com as migrações acima. O comando legado `carregar_demo` destina-se exclusivamente aos testes isolados.

## Atualizar a partir de qualquer dos dois branches

Antes de mudar uma base com dados, para o servidor e guarda uma cópia da base SQLite e da pasta de imagens. No branch de integração executa `python manage.py migrate` até ao fim. Confirma com `python manage.py showmigrations` que `comunidade.0005_integracao` e `contas.0003_interesses` estão aplicadas. Não é preciso importar outra base nem usar `--fake`.

A equipa tinha duas sequências de migrações divergentes após `comunidade.0001_initial`. Os nomes intermédios foram mantidos como marcadores para reconhecer os dois históricos. As operações estão consolidadas em `0005_integracao`, específica de SQLite. Esta migração reconhece as colunas existentes, converte `oculta` em `oculto`, mantém respostas e denúncias e normaliza a unicidade por conta e edição. Uma base antiga com pares duplicados requer revisão dos dados antes de concluir a migração. Não se apagam avaliações automaticamente.

A migração de integração não é reversível pelo Django. Para regressar a um branch antigo, trabalhar a partir da respetiva cópia anterior. A migração de interesses acrescenta as cinco categorias da pesquisa, mantendo os interesses existentes.

## Relações entre aplicações

| Origem | Relação |
|---|---|
| PerfilUtilizador | Uma conta por perfil. Vários interesses por perfil. Campo público: `nome_publico`. |
| EdicaoFesta | `festa` referencia Festa e `organizador` referencia User. A lista pública mostra apenas edições aprovadas. |
| Avaliacao, Post e Favorito | `user` e `edicao` são chaves estrangeiras para User e EdicaoFesta. |
| MediaPost, ComentarioPost e LikePost | Referenciam o Post. O par conta/publicação é único nos gostos. |
| Favorito | O par conta/edição é único. |

Com `python manage.py shell`, as edições aprovadas podem ser consultadas com `from catalogo.models import EdicaoFesta` e `EdicaoFesta.objects.filter(aprovada=True).values("id", "recinto", "data_inicio")`.

## Preparar o ZIP

O [guião da entrega](../../docs/entrega.md) descreve a criação de um ZIP com uma base nova em `backend/db.sqlite3`, as fotografias de arquivo e as migrações. A cópia histórica, chaves, contas pessoais e imagens submetidas localmente ficam fora do pacote.
