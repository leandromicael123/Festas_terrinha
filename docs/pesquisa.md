# Pesquisa de festas em 2026

## O que mudou

A página original pedia todas as edições aprovadas, com duas festas de demonstração e sem pesquisa. A tabela Festa já distinguia localidade, concelho, distrito e categoria. A tabela EdicaoFesta já tinha datas, coordenadas, preço e aprovação. A nova consulta combina estes campos no Django e devolve uma página de cada vez. Um índice cobre ano, aprovação e início. O SQLite normaliza os termos em português também quando a pesquisa vem sem acentos.

## Critérios de apresentação

- A [navegação do GetYourGuide](https://www.getyourguide.com/pt-pt/) inspirou a pesquisa junto à marca e a comparação direta de resultados com fotografia, data e localidade. Mantivemos o título da imagem fornecida e demos prioridade às festas na primeira vista.
- A [descrição do São João](https://aromariadeportugal.pt/l/sao-joao-do-porto/) e o [programa das Gualterianas](https://aromariadeportugal.pt/l/festas-gualterianas-em-guimaraes/) ajudam a distinguir a noite principal do programa completo. Em Guimarães a pesquisa começa a 24 de julho, com o artesanato. O fim de semana principal vai de 31 de julho a 3 de agosto.
- A [investigação do Baymard sobre filtros aplicados](https://baymard.com/research-articles/how-to-design-applied-filters) orientou o resumo removível acima dos resultados. Até 980 px, a categoria abre no painel de filtros. Os controlos de filtragem e ordenação ficam lado a lado, sem uma faixa horizontal que corte os nomes das categorias. Duas colunas permitem comparar quatro festas sem perder a leitura.
- A fila «Em destaque» segue a organização da [página de Lisboa do GetYourGuide](https://www.getyourguide.com/pt-pt/lisboa-l42/) e a descoberta por fotografia e classificação da [app Too Good To Go](https://www.toogoodtogo.com/en-gb/how-does-the-app-work). No telemóvel apresenta duas festas completas, com deslize horizontal e botões para navegar. Uma pesquisa ou filtro leva diretamente à lista.
- A grelha começa pela seleção editorial de 2026. A fila destaca até oito edições por soma de favoritos de contas e avaliações reais, sem estimar assistência ou popularidade em tempo real. Em caso de empate, usa o número e a média dos exemplos, a prioridade editorial e o identificador.
- As avaliações de demonstração são fictícias e pertencem a contas inativas. Quando há pelo menos uma avaliação real numa edição, a lista de comentários, a contagem e a média dessa edição usam apenas avaliações reais. Se a última for removida, os exemplos voltam a aparecer.

## Dados e direitos de reutilização

O [calendário](../backend/catalogo/calendario2026.json) guarda as ligações específicas de cada edição e os [ficheiros WebP](../frontend/public/festas) são servidos localmente. As coordenadas assinalam um ponto de referência de cada festa e não representam o perímetro do recinto. Nas festas de rua, a entrada livre refere-se ao espaço público. Refeições, bancadas e outras atividades podem ter preços próprios.

As fotografias são de arquivo do Wikimedia Commons, por vezes de anos anteriores. As sardinhas são uma imagem ilustrativa da preparação em Portugal. As fichas identificam fotógrafo, original e licença. As versões WebP têm resolução adaptada e o recorte varia com o ecrã. As adaptações mantêm a licença indicada para cada original. Ao substituir uma fotografia, atualizar em conjunto capa, autor_foto, fonte_foto, licenca e url_licenca. Para alterar dados já importados, editar a edição na administração Django. O comando de importação preserva edições existentes.
