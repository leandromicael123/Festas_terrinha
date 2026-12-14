# Base SQLite de Festas da Terrinha

A base de trabalho é `backend/db.sqlite3`. O Git guarda os modelos, as migrações e uma cópia de demonstração em `database/db_demo.sqlite3`. Cada elemento da equipa altera apenas a sua base local.

## Inicializar ou atualizar

Com o ambiente Python ativo, executar em `backend/`:

```sh
python manage.py migrate
python manage.py carregar_2026
python manage.py showmigrations contas catalogo comunidade
```

As migrações criam as tabelas, índices e chaves estrangeiras. O comando `carregar_2026` acrescenta 12 edições reais com fontes e fotografias e preserva as edições já existentes. O comando legado `carregar_demo` acrescenta duas edições fictícias de 2027 para testes. As duas contas de importação não permitem iniciar sessão.

A cópia em `database/db_demo.sqlite3` é anterior à pesquisa. Se a usares numa instalação nova, executa igualmente os comandos acima. Preserva sempre a base de trabalho existente.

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

O ZIP do GitHub inclui `database/db_demo.sqlite3`. Para entregar a versão do trabalho com registos próprios, extrair o código numa pasta limpa e incluir a base em `backend/db.sqlite3`, juntamente com as imagens de demonstração de `backend/media/`. Usar uma cópia de entrega apenas com dados de demonstração. Extrair o ZIP noutro diretório, aplicar as migrações e confirmar as edições pela API.
