# Pesquisa de festas em Portugal

## O que mudou

A pesquisa combina os campos da festa e da edição com os nomes dos artistas no cartaz. O SQLite normaliza os termos em português, incluindo as pesquisas sem acentos. O Django filtra edições aprovadas e usa um índice por ano, aprovação e início. A lista tem 12 resultados por página. O mapa e o calendário pedem lotes de até 120 resultados e reúnem as páginas necessárias.

## Critérios de apresentação

- A [navegação do GetYourGuide](https://www.getyourguide.com/pt-pt/) inspirou a pesquisa junto à marca e a comparação direta de resultados com fotografia, data e localidade. Mantivemos o título da imagem fornecida e demos prioridade às festas na primeira vista.
- A [descrição do São João](https://aromariadeportugal.pt/l/sao-joao-do-porto/) e o [programa das Gualterianas](https://aromariadeportugal.pt/l/festas-gualterianas-em-guimaraes/) ajudam a distinguir a noite principal do programa completo. Em Guimarães a pesquisa começa a 24 de julho, com o artesanato. O fim de semana principal vai de 31 de julho a 3 de agosto.
- A [investigação do Baymard sobre filtros aplicados](https://baymard.com/research-articles/how-to-design-applied-filters) orientou o resumo removível acima dos resultados. Até 980 px, a categoria abre no painel de filtros e a ordenação fica junto ao botão «Filtros».
- A fila «Em destaque» segue a organização da [página de Lisboa do GetYourGuide](https://www.getyourguide.com/pt-pt/lisboa-l42/) e a descoberta por fotografia da [app Too Good To Go](https://www.toogoodtogo.com/en-gb/how-does-the-app-work). No telemóvel apresenta uma festa de cada vez com navegação por gesto e por botão. Uma pesquisa ou filtro leva diretamente à lista.
- A grelha começa pela seleção editorial de 2026. A fila destaca até oito edições por soma de favoritos de contas e avaliações públicas. Em caso de empate, dá prioridade às festas fora das primeiras quatro posições editoriais e ordena por data e identificador.
- Os registos de teste e as avaliações ocultas ficam excluídos dos comentários públicos, das médias e dos destaques. Se a última avaliação for retirada, volta a aparecer «Sem avaliações».

## Dados e direitos de reutilização

O [calendário](../backend/catalogo/calendario2026.json) guarda as ligações específicas de cada edição e os [ficheiros WebP](../frontend/public/festas) são servidos localmente. As coordenadas assinalam um ponto de referência de cada festa e não representam o perímetro do recinto. Nas festas de rua, a entrada livre refere-se ao espaço público. Refeições, bancadas e outras atividades podem ter preços próprios.

As fotografias são de arquivo do Wikimedia Commons, por vezes de anos anteriores. As sardinhas são uma imagem ilustrativa da preparação em Portugal. As fichas identificam fotógrafo, original e licença. As versões WebP têm resolução adaptada e o recorte varia com o ecrã. As adaptações mantêm a licença indicada para cada original. Ao substituir uma fotografia, atualizar em conjunto capa, autor_foto, fonte_foto, licenca e url_licenca. Para alterar dados já importados, editar a edição na administração Django. O comando de importação preserva edições existentes.
