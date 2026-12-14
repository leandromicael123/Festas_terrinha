# Arquitetura de Festas da Terrinha

React e TypeScript apresentam os dados da API Django REST Framework. Há um único projeto Django, um `manage.py` e uma ligação SQLite. O backend consulta os modelos de todas as apps pelo ORM.

| App | Modelos | Utilização |
|---|---|---|
| `contas` | PerfilUtilizador, Interesse e o User do Django | Identidade, nome público, preferências, validação do organizador e sessão. |
| `catalogo` | Festa, EdicaoFesta, ItemCartaz, MediaEdicao | Datas, recinto, coordenadas, aprovação, cartaz e multimédia oficial. |
| `comunidade` | Avaliacao, Post, MediaPost, ComentarioPost, LikePost, Favorito | Atividade dos participantes associada a uma conta e a uma edição. |

O organizador de uma edição é uma chave estrangeira para User. Avaliacao, Post e Favorito referenciam User e EdicaoFesta diretamente na mesma base. O perfil tem a relação 1:1 com User e uma relação N:M com Interesse. A divisão em apps permite trabalhar nas várias funcionalidades e aplicar todas as migrações com um único comando.

**Pontos de integração.** As edições públicas já estão disponíveis na API. A sessão usa cookies Django e CSRF. O nome público está em `PerfilUtilizador.nome_publico`. Para a futura API de publicações, combinar `id`, `texto`, `data`, `autor_nome` e `fotos` (lista de URLs). Os gostos e comentários referenciam o id de Post.

A [pesquisa de 2026](pesquisa.md) usa a mesma consulta para a lista e o mapa. A API filtra as edições aprovadas e a conta determina os favoritos.

## Percursos do Leandro

| Tarefa | Percurso |
|---|---|
| 05 | O registo cria uma conta sem privilégios. O pedido de validação fica no perfil. A administração Django gere os acessos. |
| 06 | A área do organizador usa `/api/catalogo/gestao/` para listar e criar. Um PUT com o identificador altera apenas a edição do próprio organizador validado. O servidor retira a aprovação após cada alteração. |
| 07 | A denúncia em `/api/denuncias/<tipo>/<id>/` identifica uma publicação, comentário ou avaliação. A administração decide se fica visível. O conteúdo oculto sai das listagens, médias, filtros e sugestões. |
| 08 | A conta autenticada recebe até oito sugestões futuras por afinidade com a festa, categoria e interesses, com desempate por data e identificador. As avaliações a partir de quatro estrelas e os favoritos indicam afinidade. Sem edições futuras, a página conserva os destaques. |
| 13 | A pesquisa aceita termos do artista no cartaz, recinto, nome e área, com filtros de ano, intervalo, categoria, distrito, concelho, entrada e média mínima. |

O caminho `/festas/<id>` abre a edição em curso ou a próxima. Na ausência dessas edições, abre a última aprovada. O caminho `/edicoes/<id>` abre uma edição específica. A galeria agrega as imagens de arquivo documentadas em `frontend/src/galeria.json` e as fotografias de MediaEdicao. O cartaz usa os registos de ItemCartaz e apresenta as horas de Lisboa.

Em «Na minha área», a preferência do perfil tem prioridade. Se não existir uma correspondência, o navegador pede autorização para comparar as coordenadas no dispositivo com os recintos disponíveis. Sugere o concelho do recinto mais próximo num raio aproximado de 20 km. O visitante pode corrigir o concelho antes de aplicar. O servidor recebe apenas os filtros escolhidos.
