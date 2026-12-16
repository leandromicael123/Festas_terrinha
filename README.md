# Festas da Terrinha

Pesquisa de festas e romarias em Portugal. A demonstração mostra 12 edições reais de 2026 com fotografias, fontes, mapa e favoritos. A ordenação inicial é editorial. As edições passadas continuam visíveis para permitir consultar todo o ano.

## Arranque com Docker

Na raiz do projeto, executar `docker compose up --build -d` e abrir [Festas da Terrinha](http://127.0.0.1:5173). O Compose aplica migrações e carrega o calendário e as avaliações de demonstração. A API fica disponível na porta 8001 do computador.

## Arranque local

Usar Python 3.12 e Node 22.12 ou posterior. No primeiro terminal, em PowerShell, executar a partir da raiz do projeto.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py carregar_2026
python manage.py carregar_avaliacoes_demo
python manage.py runserver 127.0.0.1:8001
```

Num segundo terminal, executar a partir da raiz.

```powershell
Set-Location frontend
npm ci
$env:BACKEND_URL="http://127.0.0.1:8001"
npm run dev -- --host 127.0.0.1
```

Abrir [a pesquisa](http://127.0.0.1:5173/) ou [os resultados de junho](http://127.0.0.1:5173/?inicio=2026-06-01&fim=2026-06-30). A porta 8001 evita a reserva de portas do Windows neste computador. Para a porta padrão 8000, usar `python manage.py runserver` e omitir a variável BACKEND_URL. Em Linux ou macOS ativar o ambiente com `source .venv/bin/activate` e usar `export BACKEND_URL=http://127.0.0.1:8001`.

A base de trabalho fica em `backend/db.sqlite3`. O comando `carregar_2026` preserva edições existentes e decisões de moderação. O comando opcional `carregar_avaliacoes_demo` acrescenta exemplos fictícios identificados na interface.

Em «Entrar», escolher «Criar uma conta» para guardar favoritos e avaliar festas. Quem visita sem conta pode ler as avaliações e guardar favoritos no navegador. Cada pessoa pode publicar, editar e apagar a sua avaliação de cada edição.

## Perfil, calendário e comunidade

Na pesquisa, o botão Calendário identifica os dias com festas e permite abrir a ficha sem perder os filtros. No telemóvel fica junto de Filtros. Para atualizar o concelho e os interesses, abre o menu da conta e escolhe «Editar perfil e interesses».

A pesquisa abre no calendário de 2026. Em «Favoritos» aparecem as edições guardadas de todos os anos. Escolhe um ano em «Filtros» para consultar um mês ou um intervalo de datas. A lista, o mapa e o calendário mantêm essa seleção. Se o servidor demorar a confirmar a sessão, a página aguarda antes de mostrar os favoritos.

Na ficha podes partilhar texto e fotografias, comentar, colocar gostos e denunciar conteúdo. As avaliações aceitam notas por aspeto, etiquetas e uma fotografia. O organizador pode responder e gerir o programa em «Cartaz e multimédia».

Se já tiveres uma base do branch mobile ou da comunidade, consulta [como atualizar a base](database/docs/arranque.md) antes de executar as migrações.

## Organização e moderação

Podes pedir acesso de organizador no registo, no menu da conta ou na [área do organizador](http://127.0.0.1:5173/organizador). Depois da decisão da administração, escolhe «Verificar validação» para atualizar o estado do pedido. Se a ligação falhar, podes tentar novamente.

Para administrar o projeto localmente, cria um administrador com `python manage.py createsuperuser` no ambiente do backend e abre a [administração Django](http://127.0.0.1:5173/admin/). Na lista de perfis, seleciona os pedidos confirmados e escolhe «Validar organizadores».

Cada criação ou alteração de edição precisa de aprovação. Na administração, selecionar a edição e escolher «Aprovar edições». Na lista de denúncias, rever o texto e escolher «Ocultar conteúdo» ou «Manter conteúdo». A [arquitetura](docs/arquitetura.md) descreve as regras de acesso e a pesquisa.

## Verificação

Em `backend/`, com o ambiente ativo, executar `python manage.py test` e `python manage.py makemigrations --check --dry-run`. Em `frontend/`, executar os seguintes comandos.

```sh
npx playwright install chromium
npm run build
npm test
```

Os testes TypeScript iniciam Vite na porta 15173 e Django na 18000 com SQLite em memória. Usam uma cache do Vite separada da aplicação local. Os [percursos do Leandro](docs/validacao-leandro.md) identificam os testes de contas, aprovação, moderação, recomendações e pesquisa. O servidor de teste só deve ser usado localmente.

## Guias

- [Identidade visual, paleta de cores e componentes](DESIGN.md)
- [Pesquisa, origem dos dados e decisões de desenho](docs/pesquisa.md)
- [Backend e sessão](backend/docs/arranque.md)
- [Frontend e filtros](frontend/docs/arranque.md)
- [Base de dados](database/docs/arranque.md)
- [Docker](DOCKER.md)
- [Arquitetura](docs/arquitetura.md)
- [Orientações para Codex](AGENTS.md) e [Claude](.claude/rules/projeto.md)
