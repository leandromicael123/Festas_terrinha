# Arrancar o backend

Executar em `backend/`, com o ambiente Python 3.12 ativo. A preparação do ambiente e o arranque com Docker estão no [README da raiz](../../README.md).

```sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py carregar_2026
python manage.py carregar_programas
python manage.py sincronizar_agenda --arquivo
python manage.py runserver
```

Django ouve por defeito em **http://127.0.0.1:8000**. Se a porta estiver reservada, usar a configuração alternativa do README. Para abrir a administração em `/admin/`, criar uma conta local com `python manage.py createsuperuser`. A conta de arquivo está inativa.

## API disponível

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/api/catalogo/edicoes/` | Lista pública de edições aprovadas, ordenadas por data e id. |
| GET | `/api/catalogo/edicoes/pesquisa/` | Sem parâmetros, consulta 2026. A página inicial usa `?proximas=1` para receber edições que começam hoje ou mais tarde, por ordem cronológica, e até quatro festas distintas por categoria. `perto` aceita até mil identificadores de edições para filtrar a zona calculada pelo navegador. `?todos=1` mantém o arquivo completo. Não se pode combinar `todos=1` com um ano ou intervalo. A lista tem até 12 resultados por página. Com `vista=agenda`, até 120. |
| POST | `/api/contas/registo/` | Cria a conta com username, password e nome público no campo nome. Inicia sessão e devolve o novo token CSRF. |
| GET | `/api/catalogo/edicoes/<id>/avaliacoes/` | Opiniões públicas, oito por página, e a do próprio utilizador autenticado. |
| PUT, DELETE | `/api/catalogo/edicoes/<id>/avaliacoes/` | Guarda ou remove a opinião da conta com sessão ativa. PUT recebe estrelas_globais de 1 a 5 e comentario até 1000 caracteres, que pode ficar vazio. |
| GET | `/api/contas/favoritos/` | Identificadores das edições aprovadas guardadas na conta em qualquer ano. |
| PUT ou DELETE | `/api/contas/favoritos/<id>/` | Guarda ou retira a edição da conta com sessão e CSRF. |
| GET | `/api/catalogo/edicoes/<id>/` | Dados de uma edição aprovada. Uma edição inexistente ou pendente devolve 404. |
| GET | `/api/contas/sessao/` | Devolve `user` (ou `null`) e `csrfToken`. Inicializa a proteção CSRF. |
| POST | `/api/contas/sessao/` | Recebe JSON com `username` e `password`. Devolve a conta e o novo token CSRF. |
| DELETE | `/api/contas/sessao/` | Termina a sessão. Devolve `user: null` e um token CSRF. |

No React, usar caminhos relativos a `/api/`. O Vite encaminha o pedido para o Django. O navegador envia o cookie de sessão no mesmo domínio. Nos pedidos de escrita, enviar o token mais recente no cabeçalho `X-CSRFToken`. Após entrar, usar o token devolvido pelo POST. O backend identifica o autor por `request.user`.

Um pedido de escrita sem CSRF válido é recusado com 403. No início de sessão, dados malformados devolvem 400 e credenciais inválidas devolvem 401. A escrita de publicações e do cartaz pertence às respetivas branches.

## Após alterar modelos

```sh
python manage.py makemigrations
python manage.py migrate
python manage.py check
python manage.py test
```

Guardar o modelo e a respetiva migração no mesmo commit. Os testes usam uma base temporária.

## Importação de programas

O [ficheiro de programas](../catalogo/programas.json) guarda 45 entradas de 2026 com data, hora, atividade, artista quando anunciado e ligação à fonte. A seleção cobre as 12 festas do arquivo. O carregamento normal usa estes dados locais mesmo sem ligação às agendas.

```sh
python manage.py carregar_programas --online --simular
python manage.py carregar_programas --online
```

O primeiro comando consulta duas APIs públicas e reverte as alterações à base. O segundo grava os registos em falta numa transação. Não substitui horários existentes nem volta a aprovar edições ocultadas.

- A [API da Romaria d’Agonia](https://festasdagonia.com/wp-json/wp/v2/pages?slug=programa) fornece sete horários do [programa de Viana do Castelo](https://festasdagonia.com/programa/).
- A [API do Município de Barcelos](https://www.cm-barcelos.pt/wp-json/wp/v2/posts/100916) fornece o horário de Mariza na [Festa das Cruzes](https://www.cm-barcelos.pt/2026/04/barcelos-em-contagem-decrescente-para-a-festa-das-cruzes/).

O importador lê o conteúdo publicado no WordPress, extrai horas e nomes para a seleção revista e compara os horários. Se faltar uma atuação, o horário divergir ou uma API falhar, o comando termina sem importação parcial. Rever a publicação original e corrigir a seleção antes de repetir. Os restantes 37 horários foram recolhidos das fontes ligadas em cada cartaz. A verificação do arquivo de 2026 é manual.

As datas da [Festa da Flor](https://www.visitmadeira.com/pt/a-acontecer/eventos/festa-da-flor/) e do [Festival da Sardinha](https://vivaportimao.pt/noticias/noticia?idNoticia=3046) em 2027 têm fonte própria. As fichas usam fotografias de arquivo e pontos de referência das festas. Os horários e preços de 2026 ficam associados à edição desse ano.

## Sincronização de 2027

O serviço `agenda` corre em separado do servidor web. As falhas externas ficam nos registos e a pesquisa usa a cópia local. A sincronização normal grava cada edição numa transação. As opções são as seguintes.

| Comando em backend/ | Operação |
|---|---|
| `python manage.py sincronizar_agenda --arquivo` | Carrega apenas edições em falta do [arquivo datado de 17 de dezembro de 2026](../catalogo/agenda/edicoes2027.json). |
| `python manage.py sincronizar_agenda --simular` | Consulta as fontes e reverte a escrita no fim. |
| `python manage.py sincronizar_agenda` | Faz uma atualização pela rede e mostra o balanço. |
| `python manage.py sincronizar_agenda --continuo` | Repete a atualização 24 horas após o fim da anterior. Usar só um processo por base. |

A pesquisa automática é feita através das APIs REST do WordPress. O [cliente HTTP](../catalogo/agenda/cliente.py) restringe os pedidos aos quatro domínios em HTTPS, limita o tamanho das respostas, pagina os resultados e rejeita redirecionamentos.

- [A Romaria de Portugal](https://aromariadeportugal.pt/wp-json/wp/v2/festa?search=2027&per_page=1) fornece datas e referências no campo `ar_datas`. O estado agendado, as datas e o local são conferidos com os dados estruturados da ficha. A recolha exclui datas estimadas.
- [Agenda de Concertos](https://agendadeconcertos.com/wp-json/wp/v2/festa?search=2027&per_page=1) permite descobrir festas pelo ano. As fichas públicas complementam a API com local, datas, cartazes e programa. Os cruzamentos conhecidos estão em [portugal.py](../catalogo/agenda/portugal.py).
- Os anúncios do [NOS Alive](https://nosalive.com/wp-json/wp/v2/posts?per_page=1) associam artistas aos dias de julho em Algés. Quando há várias fontes, cada atuação liga ao anúncio respetivo.
- O [ByAçores](https://byacores.com/wp-json/wp/v2/agenda?search=2027&per_page=1) publica os dados do [Grande Baile de Carnaval](https://byacores.com/agenda/sao-miguel/festividades/grande-baile-de-carnaval-2027-coliseu-micaelense-sgibpm/). A ficha apresenta a hora local de Ponta Delgada.

As duas últimas integrações tratam esses eventos específicos. As duas primeiras descobrem novos identificadores de festas. A lista de municípios da [GeoAPI de Portugal](https://geoapi.pt/) permite normalizar nomes. Os resultados da rede dependem dos campos publicados e da estrutura das páginas. Rever alterações de formato, novos cruzamentos e cancelamentos. Um programa mais curto ou a falta de um cartaz previamente recolhido requer revisão. A ausência de uma festa na API não a apaga.

A chave externa identifica a origem e o ano. Uma assinatura dos dados importados protege correções locais. Edições ocultadas, transferidas ou já existentes na mesma festa mantêm a decisão local. A ficha de uma edição aprovada inclui `cartaz_url`, `cartaz` e até seis `semelhantes`. Cada sugestão contém o motivo da seleção. A resposta das avaliações inclui `total`, `exemplos`, `media_estrelas` e as médias por aspeto calculadas sobre todas as páginas visíveis. A média da edição é a média aritmética dos aspetos com respostas. Se todos estiverem vazios, usa-se a média das estrelas globais. Em produção (`DEBUG=False`), a API exclui os exemplos mesmo que já constem na base.

## Horários e fotografias

Quando apenas se conhece o dia, `ItemCartaz.dia` substitui `inicio`. Uma restrição na base exige exatamente um dos dois campos. O formulário da organização continua a exigir hora. As atuações dos Açores usam `Atlantic/Azores` e as da Madeira usam `Atlantic/Madeira`.

As [capas de 2027](../catalogo/agenda/capas.json) têm autor, referência e licença. São imagens de arquivo da festa, da região ou do tema. Foram convertidas para WebP e redimensionadas. A galeria faz o recorte no ecrã. As miniaturas são geradas com `npm run imagens` em `frontend/`. Só as capas revistas são incluídas localmente. Uma festa nova pode usar o manjerico até ter fotografia licenciada. Os cartazes ligam ao original publicado pela fonte.


As datas de uma edição são datas civis. Para as atuações, `ItemCartaz.inicio` guarda data e hora com fuso. O projeto usa `USE_TZ = True` e `TIME_ZONE = "Europe/Lisbon"`. Em Lisboa, uma atuação às 21h de 15 de junho corresponde às 20h UTC.

Pillow está incluída nas dependências para os campos `ImageField`. Os ficheiros ficam em `backend/media/`, servidos em `/media/` no ambiente de desenvolvimento. SQLite guarda o caminho do ficheiro.
