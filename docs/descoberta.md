# Como escolher a próxima festa

Quem abre a página procura saber o que se passa numa terra, se pode ir nessa data e se vale a pena a deslocação. Uma boa visita pode acabar depressa, com a festa guardada e o trajeto aberto. Para avaliar a experiência importa medir se a pessoa encontra alternativas adequadas e consegue voltar ao ponto onde estava.

## O que se pode adaptar da Meta

A equipa do [Instagram Explore](https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/) descreve uma seleção inicial de candidatos, duas fases de classificação e uma revisão final da ordem. Cada fase reduz o número de escolhas antes de aplicar operações mais dispendiosas. A [explicação da Meta sobre as sugestões no Facebook e no Instagram](https://about.fb.com/news/2023/06/how-ai-ranks-content-on-facebook-and-instagram/) também distingue os sinais usados para ordenar conteúdos dos controlos que permitem ao visitante alterar o que vê.

Neste calendário há poucas dezenas de edições por ano e ainda não há informação de visitas conjuntas. Por isso, a ficha usa uma regra reproduzível. A pesquisa continua a responder ao que a pessoa escolheu e a página inicial mantém as sugestões pessoais já existentes para contas com interesses.

| Decisão do visitante | Aplicação na interface | Como verificar |
|---|---|---|
| Explorar sem ter uma festa em mente | A faixa de categorias fica acessível ao descer na lista. O toque, as setas e o teclado permitem chegar às cinco categorias e a «Todas». | A 320 px, avançar e recuar até ver cada nome completo. |
| Mudar de ideia | A categoria muda sem abrir o diálogo. A ordenação, a data e o concelho preservam-se. O ano e os filtros ativos podem ser removidos. | Mudar de categoria e voltar com o botão do navegador. |
| Comparar festas | Os mesmos componentes mostram fotografia, nome, localidade, data e favorito. Nas recomendações, cada resultado apresenta o principal motivo da seleção. | Abrir uma recomendação, guardar a festa e regressar à pesquisa. |
| Avaliar a deslocação | A classificação geral apresenta a quantidade de opiniões da edição. As notas opcionais aparecem separadas, com valores e barras na mesma escala. | Uma opinião sem nota de acessos não baixa a média dos acessos. |
| Decidir quando parar | O carrossel tem até seis opções, sem avanço automático. A lista tem páginas de doze, URL própria e regresso à pesquisa. | Comparar uma visita direta com uma pesquisa seguida de duas fichas. |

Os controlos seguem os princípios de navegação manual e por teclado das [orientações do W3C para carrosséis](https://www.w3.org/WAI/tutorials/carousels/). Em janelas com menos de 461 px de altura a faixa deixa de ficar fixa para libertar área útil.

## Como a ficha escolhe seis alternativas

O [seletor no Django](../backend/catalogo/semelhantes.py) considera até 500 edições aprovadas do mesmo ano, ordenadas por data e identificador. Exclui todas as edições da festa aberta. Lê apenas o necessário para calcular a afinidade e vai buscar fotografias e médias das seis selecionadas. Com candidatos, esta parte da ficha faz três consultas SQL, incluindo os artistas.

| Sinal | Pontos |
|---|---:|
| Pelo menos um intérprete ou grupo com o mesmo nome | 7 |
| Distância em linha reta inferior a 25 km | 5 |
| Distância de 25 a menos de 100 km | 2 |
| Mesma categoria | 4 |
| Datas sobrepostas ou com até sete dias de intervalo | 3 |

Os dois escalões de distância são exclusivos. Os pesos são escolhas de produto para esta versão. Uma atuação em comum pode superar a coincidência de categoria, mas uma festa próxima e na mesma semana pode ficar à frente de ambas. Datas mais próximas do início do ano e depois o identificador resolvem os empates. A primeira passagem escolhe um resultado por concelho. A segunda completa os lugares livres.

A faixa «Quem viu esta festa também viu» indica «Sugestões por semelhança». O título mantém-se em todas as fichas com sugestões. Não há recolha de histórico de visitas, contagem de pessoas ou estimativa de popularidade. A distância parte do recinto da festa aberta. Se apenas o ano coincidir, mostra-se «No mesmo ano».

## Limites e avaliação

- Quando o catálogo ultrapassar 500 edições por ano, a primeira seleção pode excluir festas tardias. Antes de aumentar esse limite, comparar os resultados com uma seleção por proximidade geográfica, data e artistas na própria base de dados.
- A escrita do nome dos artistas varia entre fontes. O emparelhamento ignora maiúsculas e minúsculas, preservando o restante texto. Rever à mão equivalências entre grupos e nomes de atuações conjuntas.
- Medir em provas de utilização quantas pessoas conseguem encontrar uma festa para uma data, comparar alternativas e voltar à pesquisa sem ajuda. Recolher os motivos de recomendações inadequadas. O tempo na página, por si só, também pode indicar desorientação.
- Os [testes da interface](../frontend/tests/descoberta.spec.ts) exercitam a navegação entre fichas, a leitura de classificações, os horários e as falhas de rede. Os [testes do catálogo](../backend/catalogo/test_agenda.py) verificam as fontes, a seleção e o número de consultas.
