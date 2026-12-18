# Arquitetura de Festas da Terrinha

React e TypeScript apresentam os dados da API Django REST Framework. Há um único projeto Django, um `manage.py` e uma ligação SQLite. O backend consulta os modelos de todas as apps pelo ORM.

| App | Modelos | Utilização |
|---|---|---|
| `contas` | PerfilUtilizador, Interesse e o User do Django | Identidade, nome público, preferências, validação do organizador e sessão. |
| `catalogo` | Festa, EdicaoFesta, ItemCartaz, MediaEdicao, ConsultasDiarias, AtividadeEdicao, PaginaOrganizador | Datas, recinto, coordenadas, aprovação, cartaz, multimédia oficial e contagem diária de consultas. |
| `comunidade` | Avaliacao, Post, MediaPost, ComentarioPost, LikePost, Favorito, Denuncia | Atividade dos participantes associada a uma conta e a uma edição. |

O organizador de uma edição é uma chave estrangeira para User. Avaliacao, Post e Favorito referenciam User e EdicaoFesta diretamente na mesma base. O perfil tem a relação 1:1 com User e uma relação N:M com Interesse. A divisão em apps permite trabalhar nas várias funcionalidades e aplicar todas as migrações com um único comando.

## Administração

A página [Visão geral](../backend/templates/admin/painel.html) usa [GestaoSite](../backend/config/admin_site.py) e as permissões de consulta de cada modelo. A agenda, a moderação e os gráficos são calculados pelo [painel](../backend/catalogo/painel.py). A série de 7 ou 30 dias conta pedidos GET de fichas disponíveis. Inclui visitas repetidas e acessos de testes locais. Exclui acessos da equipa autenticada. O registo de estatísticas contém apenas o dia e a contagem.

## Componentes React

O ponto de entrada monta um único [ContaProvider](../frontend/src/contexts/ContaContext.tsx).
Os componentes com acesso à conta chamam `useConta()`. A pesquisa, as fichas
e a área do organizador partilham a sessão. O estado dos favoritos só muda
depois de o servidor ou o armazenamento local confirmar a alteração.

- [App](../frontend/src/App.tsx) escolhe a página e gere os diálogos comuns.
- [useNavegacao](../frontend/src/hooks/useNavegacao.ts) sincroniza a pesquisa e o histórico do navegador.
- [usePesquisa](../frontend/src/hooks/usePesquisa.ts) coordena catálogo, sugestões e proximidade.
- [useSessao](../frontend/src/hooks/useSessao.ts) trata da autenticação e sincroniza [os favoritos](../frontend/src/hooks/useFavoritos.ts).
- [Tipos](../frontend/src/types/index.ts) descrevem os dados trocados entre a interface e a API.

## Migração de clientes

Os quatro endereços antigos de comunidade foram removidos. Os clientes externos devem atualizar as chamadas antes de instalar esta versão.

| Endereço anterior em `/api/comunidade/` | Endereço atual |
|---|---|
| `favoritos/` | `/api/contas/favoritos/` com `?detalhes=1` para a leitura detalhada |
| `favoritos/{edicao}/` | `/api/contas/favoritos/{edicao}/` |
| `avaliacoes/{edicao}/` | `/api/catalogo/edicoes/{edicao}/avaliacoes/` |
| `avaliacao/{avaliacao}/resposta/` | `/api/avaliacoes/{avaliacao}/resposta/` |

## Interface e API integradas

A sessão usa o cookie do Django e o token CSRF devolvido por `/api/contas/sessao/`. Os formulários de fotografias enviam `FormData`. O [cliente Axios](../frontend/src/services/http.ts) envia os cookies de sessão e permite cancelar pedidos anteriores. Os formulários distinguem respostas de validação de falhas de rede. O servidor determina a autoria por `request.user`.

| Área | Comportamento |
|---|---|
| Pesquisa | A [lista, o mapa e o calendário](../frontend/src/pages/Pesquisa.tsx) usam os mesmos parâmetros. A lista tem páginas de 12 edições. As outras vistas percorrem as páginas para apresentar o conjunto completo. O histórico do navegador guarda a vista e o dia escolhido. |
| Perfil | No menu da conta, «Editar perfil e interesses» permite alterar o nome público, a fotografia, a biografia, o concelho e os interesses. O servidor ignora alterações a privilégios. A preferência de localização atualiza a pesquisa. |
| Favoritos | A pesquisa autenticada usa `favoritos=1` e filtra pelo utilizador da sessão. O navegador guarda separadamente os favoritos de visitantes. A rota `/api/contas/favoritos/` devolve identificadores. Acrescentar `?detalhes=1` para obter os objetos completos. A combinação de utilizador e edição é única. |
| Publicações | Na ficha, «Partilhar experiência» envia texto e até seis fotografias de 5 MB cada. A ficha inclui contagem de gostos, estado da conta, autor, fotografias e comentários visíveis. O autor pode apagar o seu comentário. |
| Avaliações | A ficha usa PUT para criar ou atualizar. A mesma rota aceita POST para criação única. O organizador validado responde às avaliações da sua própria edição e não a pode avaliar. |
| Programa | Na área do organizador, «Cartaz e multimédia» edita as atuações e permite juntar ou retirar fotografias e vídeos. A organização pode preparar o programa antes de a edição ser aprovada. Nas edições já aprovadas as alterações de programa são públicas de imediato. As alterações aos dados da edição exigem nova aprovação. |

A [pesquisa de 2026](pesquisa.md) apresenta edições aprovadas. As fotografias de organização ficam na galeria e os vídeos abrem por ligação externa. Os exemplos de avaliação estão identificados e deixam de contar quando existem opiniões reais visíveis.

## Percursos do Leandro

| Tarefa | Percurso |
|---|---|
| 05 | O registo cria uma conta sem privilégios. O pedido de validação fica no perfil. A administração Django gere os acessos. |
| 06 | A área do organizador usa `/api/catalogo/gestao/` para listar e criar. Um PUT com o identificador altera apenas a edição do próprio organizador validado. O servidor retira a aprovação após cada alteração. |
| 07 | A denúncia em `/api/denuncias/<tipo>/<id>/` identifica uma publicação, comentário ou avaliação. A administração decide se fica visível. O conteúdo oculto sai das listagens, médias, filtros e sugestões. |
| 08 | A conta autenticada recebe até oito sugestões futuras por afinidade com a festa, categoria e interesses, com desempate por data e identificador. As avaliações a partir de quatro estrelas e os favoritos indicam afinidade. Sem edições futuras, a página conserva os destaques. |
| 13 | A pesquisa aceita termos do artista no cartaz, recinto, nome e área, com filtros de ano, intervalo, categoria, distrito, concelho, entrada e média mínima. |

O caminho `/festas/<id>` abre a edição em curso ou a próxima. Na ausência dessas edições, abre a última aprovada. O caminho `/edicoes/<id>` abre uma edição específica. A galeria agrega as imagens de arquivo documentadas em `frontend/src/galeria.json` e as fotografias de MediaEdicao. O cartaz usa os registos de ItemCartaz e apresenta as horas de Lisboa.

A opção «Perto de mim» do cabeçalho calcula no navegador a distância entre a posição autorizada e os recintos públicos. A pesquisa, as categorias, o mapa e o calendário recebem o mesmo conjunto de identificadores até 50 km. A pesquisa habitual usa `proximas=1`, com início a partir da data de Lisboa e desempate por identificador. Os anos explícitos e os favoritos permitem consultar edições anteriores.

Em «Na minha área», a preferência do perfil tem prioridade. Se não existir uma correspondência, o navegador pede autorização para comparar as coordenadas no dispositivo com os recintos disponíveis. Sugere o concelho do recinto mais próximo num raio aproximado de 20 km. Uma escolha manual posterior anula a sugestão em curso. O servidor recebe apenas os filtros escolhidos.

A pesquisa pública abre em 2026. Se o pedido indicar `favoritos=1` ou uma lista de `ids` sem ano nem datas, a API inclui todas as edições aprovadas guardadas. Nos favoritos, um ano escolhido explicitamente fica no endereço mesmo quando é 2026. O navegador aguarda a confirmação da sessão antes de escolher entre os favoritos locais e os da conta.

A [validação dos percursos do Leandro](validacao-leandro.md) documenta as alterações posteriores à integração inicial.

## Verificação da integração de 14 de dezembro de 2026

A integração combina o mobile `335302f` e a PR #1 `5d4fb03`. Para repetir as verificações automáticas, segue o [arranque do projeto](../README.md) e consulta os [casos de integração em TypeScript](../frontend/tests/integracao.spec.ts).

| Verificação | Resultado observado |
|---|---|
| Django | 60 testes passaram. Sem alterações de modelos pendentes nem problemas em `manage.py check`. |
| SQLite | Instalação nova e migrações em cópias das duas versões, da base histórica e da base local. Nas duas versões, uma publicação oculta e uma avaliação oculta com resposta mantiveram os valores. A denúncia de teste da versão mobile foi conservada. |
| Dados locais | Após a migração, a comparação com a cópia anterior não encontrou diferenças nas edições, avaliações, denúncias, favoritos, perfis ou utilizadores. O SQLite confirmou a integridade e não encontrou chaves estrangeiras inválidas. |
| React | `npm run build` passou. Os 37 testes TypeScript passaram em Chromium, incluindo falhas de ligação, pedidos sem resultados e navegação móvel. |
| Interface | Revisão em ecrãs simulados entre 320 e 1440 px, incluindo 620 e 621 px. O seletor de imagens usa português e a data do cartaz reutiliza o formato da pesquisa. |

Os testes de interface usam um servidor isolado com SQLite em memória e uma pasta temporária de imagens. A revisão não abrangeu dispositivos físicos, Docker nem o ZIP de entrega.
