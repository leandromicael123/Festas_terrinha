# Integração e percursos do Leandro

Revisão de 16 de dezembro de 2026 no branch `codex/integracao-festas`, sobre a integração `be86503`. Os requisitos correspondem às tarefas 05, 06, 07, 08 e 13 do documento de divisão de trabalho. Os testes usam preparação, ação e asserções sobre a interface e a API real.

## Interface integrada

| Percurso | Componentes ligados |
|---|---|
| Pesquisa | Cabeçalho, filtros, destaques, resultados, paginação, favoritos, mapa e calendário usam a mesma pesquisa. |
| Ficha | Histórico de edições, galeria, cartaz, vídeos, direções, avaliações por aspeto, respostas, publicações, gostos, comentários e denúncias. |
| Conta | Registo, sessão, perfil, interesses e favoritos. O acesso à conta abre sobre a ficha e conserva o endereço. |
| Organização | Pedido de validação, consulta do estado, criação e edição, cartaz e multimédia, aprovação e ligação à ficha. |
| Administração | Validação de organizadores, aprovação de edições e decisão de denúncias na administração Django. |

O pedido e a consulta de validação partilham `AcessoOrganizador` na conta e na área do organizador. Os controlos reutilizam `Botao` e os formulários usam `Dialogo`. Os nomes de conta longos têm abreviação visual na navegação móvel e quebra de linha no diálogo, conservando o nome acessível completo.

## Evidência por requisito

Os testes exercitam os cenários do PDF com contas, nomes e datas próprios, numa base isolada.

| Casos | Evidência automatizada |
|---|---|
| 05A | O registo é feito pela interface em `avaliacoes.spec.ts`. Em `leandro.spec.ts`, um pedido interrompido pode ser repetido. Após validação no Django, o organizador consegue criar edições e o pedido deixa de estar pendente. |
| 05B | A ficha mantém-se aberta depois de uma tentativa de entrada falhada e da nova tentativa com sucesso. Uma interrupção ao obter os favoritos mantém a sessão e a separação dos dados locais. Ver `leandro.spec.ts` e `contas/tests.py`. |
| 06A | O editor rejeita datas inválidas e anos duplicados, mantendo os campos preenchidos. A primeira fotografia da organização aparece na ficha, na lista e no calendário. Uma alteração volta a exigir aprovação. Ver `edicao.spec.ts` e `leandro.spec.ts`. |
| 06B | Em `catalogo/test_integracao.py` e `tests_cartaz.py`, outro organizador validado não pode editar a edição nem o cartaz. Uma tentativa de duplicar o ano de outra organização preserva a edição publicada. |
| 07A | Em `leandro.spec.ts`, a administração oculta a publicação, o comentário e a avaliação denunciados. A média passa de 4 para 3, a música fica sem média e a festa sai do filtro de quatro estrelas. |
| 07B | Um participante não consegue tomar uma decisão de moderação nem alterar o conteúdo visível. Ver `leandro.spec.ts` e `catalogo/test_integracao.py`. |
| 08A | Guardar interesses reordena as sugestões de imediato. Os favoritos de 2026 e 2030 aparecem juntos e o filtro por ano mantém-se ao recarregar. Ver `leandro.spec.ts`. O Django testa separadamente interesses, favoritos e avaliações. |
| 08B | Uma conta sem histórico recebe sugestões por data. Se a API falhar, continuam visíveis os destaques. As sugestões excluem edições passadas ou por aprovar. Ver `leandro.spec.ts` e `catalogo/test_integracao.py`. |
| 13A–B | A pesquisa combina termos, artista e filtros. Retirar a nota mínima recupera a festa após moderação. Ver `pesquisa.spec.ts`, `leandro.spec.ts` e `catalogo/test_integracao.py`. |
| 13C–E | Com «Hoje» e localização em Lisboa, a lista, o mapa e o calendário apresentam apenas Santo António. Ver `edicao.spec.ts`. A navegação e os limites das datas têm cobertura em `mobile.spec.ts`, `integracao.spec.ts` e `test_pesquisa.py`. |
| 13F–G | Em `leandro.spec.ts`, a localização pode ser recusada ou chegar depois da escolha manual de Porto. Ao retirar uma área sem resultados, o filtro «Hoje» mantém-se. |
| 13H | A localização usa o concelho do perfil em `integracao.spec.ts` e as coordenadas autorizadas em `edicao.spec.ts`. A pesquisa exclui edições por aprovar. |

## Resultados de 16 de dezembro de 2026

| Verificação | Resultado |
|---|---|
| Django | Passaram os 61 testes. O Django não encontrou problemas nas verificações do sistema. |
| Base de dados | `makemigrations --check --dry-run` e `migrate --check` passaram. O SQLite local foi verificado em modo de leitura. A integridade está confirmada e foram encontrados zero erros de chaves estrangeiras. |
| Python | O Ruff passou nos nove ficheiros Python alterados, com as regras E, F e I e o limite de 79 caracteres. |
| React e TypeScript | A verificação de tipos e a compilação de produção passaram. O Vite avisou que ignorou duas diretivas `use client` da biblioteca `lucide-react`. |
| Playwright | Passaram os 49 testes em Chromium, incluindo os 12 casos de `leandro.spec.ts`. A grelha e os controlos foram testados em nove larguras entre 320 e 1536 px. |
| Aplicação local | A API devolveu 12 edições de 2026. A pesquisa e a ficha da Romaria d’Agonia abriram a 390 e 1440 px sem deslocamento horizontal, erros de página ou respostas HTTP de erro. A 320 px, o fim do calendário e o rodapé ficam acessíveis acima da navegação inferior ao fazer scroll. |
| Docker Compose | A configuração passou em `docker compose config --quiet`. |

## Repetir a verificação

Em `backend/`, executar `python manage.py test` e `python manage.py makemigrations --check --dry-run`. Em `frontend/`, executar `npm run build` e `npm test`. Para repetir apenas os [novos percursos](../frontend/tests/leandro.spec.ts), executar `npm test -- tests/leandro.spec.ts`.

O servidor Playwright usa SQLite em memória, fotografias temporárias e contas exclusivas de teste. A data das recomendações nesse servidor é 16 de dezembro de 2026. As edições fictícias de 2030 permitem testar o futuro de forma repetível. Nenhum destes dados é carregado na base local ou no servidor normal.

As capturas de revisão ficam em `output/playwright/leandro-*.png`. A revisão usou Chromium com janelas de 320, 390 e 1440 px. Ficaram fora da verificação os dispositivos físicos, o arranque dos contentores Docker e o ZIP de entrega.
