# Festas da Terrinha

Pesquisa de festas e romarias em Portugal por localidade, data, categoria e artista. A página inicial mostra as edições aprovadas que começam hoje ou mais tarde, por ordem de início. Cada uma das cinco categorias apresenta até quatro festas e dá acesso aos restantes resultados em «Ver mais». A lista completa carrega mais 12 edições de cada vez. O arquivo de 2026 inclui 12 edições e 45 horários. Na [agenda de 2027](http://127.0.0.1:5173/?ano=2027) estão 81 edições dos 18 distritos e das duas regiões autónomas na recolha de 17 de dezembro de 2026. A agenda inclui 26 ligações para cartazes e 243 atividades, 158 com hora publicada.

## Arranque com Docker

Na raiz do projeto, executar `docker compose up --build -d` e abrir [Festas da Terrinha](http://127.0.0.1:5173). O Compose aplica as migrações e carrega o calendário e os programas. A API fica disponível na porta 8001 do computador. O [guia Docker](DOCKER.md) inclui o ensaio de produção com HTTPS.

## Arranque local

Usar Python 3.12 e Node 22.12 ou posterior. No primeiro terminal, em PowerShell, executar a partir da raiz do projeto.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py carregar_2026
python manage.py carregar_programas
python manage.py sincronizar_agenda --arquivo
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

A base de trabalho fica em `backend/db.sqlite3`. As importações preservam os registos e decisões de moderação existentes. Em produção, só as opiniões visíveis de participantes contam para as médias. A média da edição dá o mesmo peso a cada aspeto com respostas. Se todos os aspetos estiverem sem resposta, usa-se a média das notas globais.

O serviço `agenda` do Docker consulta as quatro fontes de 2027 no arranque e depois de 24 em 24 horas. Para o mesmo efeito na instalação local, executar `python manage.py sincronizar_agenda --continuo` num terceiro terminal com o ambiente Python ativo em `backend/`. Para atualizar uma vez, omitir `--continuo`. O modo `--arquivo` preenche lacunas a partir da última recolha incluída no projeto.

As sugestões na ficha usam a proximidade entre datas e locais, a categoria e os artistas. Em desenvolvimento, o comando opcional `carregar_avaliacoes_demo` fornece opiniões de exemplo na mesma lista e nas médias. O resumo identifica a sua presença. O Docker local executa esse comando no arranque. Com `DEBUG=False`, a API exclui os exemplos das avaliações, das classificações e dos filtros.

Para conferir os dados com as APIs de Viana do Castelo e Barcelos, executar `python manage.py carregar_programas --online --simular`. A [documentação das fontes](backend/docs/arranque.md) explica o que é verificado e como importar. A consulta do site usa a base local.

Em «Entrar», escolher «Criar uma conta» para guardar favoritos e avaliar festas. Quem visita sem conta pode ler as avaliações e guardar favoritos no navegador. Cada pessoa pode publicar, editar e apagar a sua avaliação de cada edição.

## Perfil, calendário e comunidade

Na pesquisa, o botão Calendário identifica os dias com festas e permite abrir a ficha sem perder os filtros. No telemóvel fica junto de Filtros. Para atualizar o concelho e os interesses, abre o menu da conta e escolhe «Editar perfil e interesses».

Por defeito, a pesquisa começa no dia de hoje em Portugal continental. Com autorização já concedida, o site usa a localização atual num raio de 50 km. Para autorizar, escolhe «Perto de mim». Para voltar à agenda nacional, desativa «Até 50 km». O cálculo corre no navegador e a API recebe os identificadores das edições na área. Sem autorização, podes escolher manualmente o distrito ou o concelho. Em «Favoritos» aparecem as edições guardadas de todos os anos. Escolhe um ano em «Filtros» para consultar um mês ou um intervalo de datas. A lista, o mapa e o calendário mantêm essa seleção. Se o servidor demorar a confirmar a sessão, a página aguarda antes de mostrar os favoritos.

Na ficha podes partilhar texto e fotografias, comentar, colocar gostos e denunciar conteúdo. As avaliações aceitam notas por aspeto, etiquetas e uma fotografia. O organizador pode responder e gerir o programa em «Cartaz e multimédia».

Se já tiveres uma base do branch mobile ou da comunidade, consulta [como atualizar a base](database/docs/arranque.md) antes de executar as migrações.

## Organização e moderação

Podes pedir acesso de organizador no registo, no menu da conta ou na [área do organizador](http://127.0.0.1:5173/organizador). Depois da decisão da administração, escolhe «Verificar validação» para atualizar o estado do pedido. Se a ligação falhar, podes tentar novamente.

Para administrar o projeto localmente, cria um administrador com `python manage.py createsuperuser` no ambiente do backend e abre a [administração Django](http://127.0.0.1:5173/admin/). O painel mostra próximas edições, contas ativas, favoritos, avaliações públicas e indicadores por mês e categoria. Em «Por tratar» podes abrir as edições, os pedidos de organizador e as denúncias pendentes. Na lista de perfis, seleciona os pedidos confirmados e escolhe «Validar organizadores».

O gráfico de 7 ou 30 dias conta pedidos GET de fichas de festas concluídos com sucesso, excluindo contas da equipa. Uma pessoa pode consultar a mesma ficha várias vezes. O contador diário guarda apenas a data e o total a partir da migração `0005_consultas_diarias`. As avaliações de exemplo ficam fora das estatísticas.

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

- [Guião de apresentação, validação e entrega](docs/entrega.md)
- [Descoberta, recomendações e critérios de ordenação](docs/descoberta.md)
- [Identidade visual, paleta de cores e componentes](DESIGN.md)
- [Pesquisa, origem dos dados e decisões de desenho](docs/pesquisa.md)
- [Backend e sessão](backend/docs/arranque.md)
- [Frontend e filtros](frontend/docs/arranque.md)
- [Base de dados](database/docs/arranque.md)
- [Docker](DOCKER.md)
- [Arquitetura](docs/arquitetura.md)
- [Orientações para Codex](AGENTS.md) e [Claude](.claude/rules/projeto.md)

## Qualidade do código

Em `backend/`, com o ambiente virtual ativo, instalar as dependências de desenvolvimento
com `python -m pip install -r requirements-dev.txt`. Executar `ruff check`,
`python manage.py makemigrations --check --dry-run` e `python manage.py test`.

Em `frontend/`, executar `npm ci`, `npm run lint`, `npm run format:check`,
`npm run build` e `npm test`. Para aplicar a formatação, usar `npm run format`.

Consultar a [arquitetura e a migração de rotas](docs/arquitetura.md) antes
de alterar clientes que usam favoritos ou avaliações.
