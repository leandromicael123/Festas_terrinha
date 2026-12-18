# Festas da Terrinha

Guia para a apresentação de 18 de dezembro de 2026 no ramo `codex/integracao-festas`. As tarefas 05, 06, 07, 08 e 13 estão discriminadas na [matriz de casos de utilização do Leandro](validacao-leandro.md).

## Arranque

Extrair o pacote numa pasta nova. Com o Docker em execução, abrir um terminal nessa pasta e executar `docker compose up -d --build`. Quando o Django estiver disponível, abrir [a pesquisa](http://127.0.0.1:5173/). O [README](../README.md) descreve a instalação direta com Python e Node.

O pacote inclui o código, as migrações, os dados de arquivo em `backend/db.sqlite3`, as fotografias e uma pasta de capturas em `docs/capturas`. O catálogo inicial tem 12 edições de 2026, 45 atividades com horário nesse ano e 81 edições de 2027 com 243 atividades, das quais 158 têm hora publicada. A única conta da base incluída no ZIP pertence ao arquivo e está inativa. No arranque local, o Docker acrescenta 34 avaliações de exemplo com autores inativos. Criar os participantes na interface. Para administrar a instalação local, executar `docker compose exec backend python manage.py createsuperuser`.

## Percurso para apresentar em aula

| Caso | Ação | Resultado a observar |
|---|---|---|
| 13 | No arquivo de 2026, pesquisar [augusto canario](http://127.0.0.1:5173/?q=augusto%20canario&ano=2026) sem acentos. Abrir a Romaria d’Agonia e expandir o cartaz. | Uma festa em Viana do Castelo. O concerto de Augusto Canário & Amigos aparece a 19 de agosto às 22h, entre sete horários com fonte. |
| 13 | Voltar ao início, escolher 2027 em «Filtros» e filtrar pelo Funchal. Consultar a edição de 2026 na ficha. | Aparecem apenas os concelhos com edições desse ano. Os preços e o programa de 2026 ficam na respetiva edição. |
| 13 | Na secção «Festivais», escolher «Ver mais». Abrir uma festa e seguir uma sugestão da ficha. | Cada recomendação explica a semelhança. «Voltar à pesquisa» recupera o filtro anterior. |
| 13 | Desativar «Até 50 km» se estiver selecionado e descer até à última edição em «Todas as festas». Abrir a ficha e voltar. | O catálogo cresce em grupos de doze. Ao regressar, a última edição continua visível. |
| 13 | Escolher 2027, procurar «Paris Paloma» e abrir o NOS Alive. | A ficha mostra o dia da atuação e «Hora por anunciar». |
| 13 | Escolher agosto de 2026. Alternar entre a lista, o mapa e o calendário. Testar uma pesquisa sem correspondência e limpar os filtros. | A data mantém-se nas três vistas. O estado vazio permite regressar à pesquisa. Se a localização for recusada, pode escolher-se o concelho manualmente. |
| 13 | Escolher «Perto de mim» e permitir a localização. Alternar entre calendário, mapa e lista. | As edições no raio de 50 km ficam disponíveis nas três vistas. Se faltar autorização, a escolha manual continua disponível. |
| Administração | Consultar o painel, alternar entre 7 e 30 dias e abrir «Pedidos de organizador». | A lista corresponde à contagem de pedidos por validar. Os gráficos usam os dados do catálogo e as consultas registadas desde a instalação do contador diário. |
| 05 e 08 | Criar uma conta, guardar uma festa, escolher interesses e voltar a entrar. | O favorito persiste. As sugestões só incluem edições futuras aprovadas. Uma conta sem histórico recebe sugestões por data. |
| 05 e 06 | Pedir acesso de organizador. Validar o perfil na [administração](http://127.0.0.1:5173/admin/) numa janela privada. Criar uma edição e aprová-la. | A publicação depende da aprovação. Outra organização não a pode editar. Uma alteração volta a exigir aprovação. |
| 07 | Publicar uma avaliação com nota global, música e comentário. Usar outra conta para a denunciar. Ocultar na administração. | A avaliação deixa de aparecer na ficha e de contar para as médias e para o filtro de nota mínima. |

Para repetir os percursos com dados isolados, executar `npm test` em `frontend/` depois da instalação descrita no README. Os casos de permissão recusada, falha de ligação e recuperação usam um servidor de teste separado. Nenhuma conta de teste fica na base do pacote.

## Dados e fontes

O [calendário de 2026](../backend/catalogo/calendario2026.json) guarda as fontes e licenças de cada capa. Os [programas](../backend/catalogo/programas.json) distinguem a data de uma edição dos horários das atividades. A [importação por API](../backend/docs/arranque.md) cobre sete horários da Romaria d’Agonia e o concerto de Mariza na Festa das Cruzes. A agenda de 2027 cruza quatro fontes externas. A [análise da descoberta](descoberta.md) explica a ordenação das recomendações. As fotografias de arquivo podem representar anos anteriores.

## Verificações de 18 de dezembro

| Área | Evidência |
|---|---|
| Django | 83 testes passaram. `makemigrations --check --dry-run` não encontrou alterações. O Ruff verificou os ficheiros Python alterados com E, F e I e 79 caracteres por linha. |
| React | `npm run build` passou. O Vite ignorou duas diretivas `use client` de `lucide-react`. A suite de 77 testes TypeScript em Chromium inclui o painel, a geolocalização, o carregamento progressivo, as edições no mesmo local e a recuperação de falhas de ligação e de respostas inválidas. |
| Navegadores | Pesquisa por artista, filtros, ficha e expansão do programa em Chromium, WebKit e Firefox. Revisão em janelas de 320, 390, 1366 e 1440 px. As capturas do pacote usam Chromium a 390 e 1366 px. |
| Imagens | As miniaturas adaptam-se à largura disponível e recorrem à imagem original se uma variante falhar. |
| APIs | `python manage.py carregar_programas --online --simular` confirmou os horários nas duas fontes. Repetir a importação na base preenchida apresentou zero inserções. |
| Docker | Ensaio HTTPS local com Caddy e Gunicorn. Registo, cookies seguros, persistência de favoritos, API e ficheiros da administração verificados. O [guia Docker](../DOCKER.md) explica os avisos W005 e W021. |
| Pacote | Extração numa pasta nova, integridade SQLite sem erros, migrações aplicadas e arranque com Docker Compose. O pacote inclui 93 edições e 288 entradas de programa. |

Ainda falta testar em equipamentos físicos. Num Android e num iPhone, verificar o teclado aberto ao pesquisar, o seletor de data, o gesto de arrastar os destaques, o envio de uma fotografia, a geolocalização permitida e recusada e a distância da barra inferior à zona de gestos. Usar HTTPS para testar as permissões no dispositivo.

## Recriar e verificar o pacote

Na raiz do repositório, com as dependências do backend instaladas e o ambiente Python ativo, executar `python scripts/preparar_entrega.py`. O programa usa o último commit local e gera `output/Festas-da-Terrinha.zip` com uma base nova. A opção `--capturas` inclui as dezasseis imagens previamente revistas em `output/playwright/entrega-chromium-*.png`. O ZIP de código descarregado pelo GitHub não inclui a base gerada pelo script.

Ao extrair, confirmar que `docker compose exec backend python manage.py migrate --check` termina sem erros. A [consulta inicial](http://127.0.0.1:5173/api/catalogo/edicoes/pesquisa/?proximas=1) respeita a data corrente. A 18 de dezembro de 2026 devolveu 81 edições, 12 na primeira página. O [arquivo](http://127.0.0.1:5173/api/catalogo/edicoes/pesquisa/?todos=1) inclui também as 12 edições anteriores. Reiniciar o backend e confirmar que os totais se mantêm.
