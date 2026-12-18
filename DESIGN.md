---
name: Festas da Terrinha
description: Pesquisa de festas e romarias em Portugal, com arquivo de 2026 e edições confirmadas em 2027.
colors:
  folha: "#002d17"
  verde: "#003e26"
  vermelho: "#cb0013"
  tinta: "#141615"
  texto: "#404342"
  verde-claro: "#edf5f0"
  hover: "#005934"
  estrela: "#ba5a00"
  linha: "#d4dfd7"
  risco: "#bbbfba"
  branco: "#ffffff"
  foco: "#006cb1"
  alerta: "#a00010"
typography:
  marca:
    fontFamily: "Bree Serif, Georgia, serif"
    fontSize: "clamp(32px, 3.08vw, 54px)"
    fontWeight: 400
    lineHeight: 0.86
    letterSpacing: "-0.04em"
  titulo:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(42px, 4.65vw, 82px)"
    fontWeight: 400
    lineHeight: 1.13
    letterSpacing: "-0.025em"
  resultado:
    fontFamily: "Archivo Variable, Arial, sans-serif"
    fontSize: "clamp(16px, 1.25vw, 22px)"
    lineHeight: 1.15
  data:
    fontSize: "1.07em"
    fontWeight: 750
  nome:
    fontSize: "1.36em"
    fontWeight: 800
    letterSpacing: "-0.025em"
rounded:
  campo: "5px"
  filtros: "6px"
  botao: "7px"
  foto: "9px"
  dialogo: "10px"
spacing:
  espaco: "clamp(16px, 1.34vw, 24px)"
  linhas: "clamp(22px, 1.6vw, 30px)"
components:
  principal:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.branco}"
    rounded: "{rounded.botao}"
    padding: "0.6em 1.15em"
  principal-hover:
    backgroundColor: "#005934"
  lupa:
    backgroundColor: "{colors.vermelho}"
    textColor: "{colors.branco}"
    rounded: "{rounded.botao}"
    width: "3.35em"
  lupa-hover:
    backgroundColor: "#ad0010"
  filtros:
    rounded: "{rounded.filtros}"
    padding: "0.3em 0.78em"
  campo:
    rounded: "{rounded.campo}"
    height: "46px"
    padding: "0 9px"
  categoria:
    textColor: "{colors.tinta}"
    padding: "0 2px"
  resultado:
    typography: "{typography.resultado}"
    textColor: "{colors.tinta}"
    width: "100%"
  favorito:
    size: "44px"
    textColor: "#111"
  favorito-ativo:
    textColor: "{colors.vermelho}"
---

# Sistema de design de Festas da Terrinha

Quem abre a pesquisa precisa de responder a três perguntas. Que festa é esta? Quando se realiza? Onde fica? O nome, a data e a localidade devem ser legíveis antes de abrir a ficha.

[Paleta](#paleta-de-cores) · [Tipografia](#tipografia) · [Disposição](#disposição) · [Componentes](#componentes) · [Verificação](#verificação)

## Identidade portuguesa

O [manjerico](frontend/public/manjerico.svg) acompanha o nome do site. As [bandeirinhas](frontend/public/bandeiras.svg) marcam o topo e a letra condensada do título lembra um cartaz de arraial. O resto da página usa fundo branco para que as cores das festas venham das fotografias.

A pesquisa e a organização das fichas seguem a referência do [GetYourGuide](https://www.getyourguide.com/pt-pt/lisboa-l42/). A descoberta por localização e fotografia no telemóvel inspira-se na [Too Good To Go](https://www.toogoodtogo.com/en-gb/how-does-the-app-work). A escolha dos motivos e o vocabulário de festas e romarias têm como referência [A Romaria de Portugal](https://aromariadeportugal.pt/).

## Paleta de cores

![Amostras de verde, vermelho, âmbar, neutros e cores de estado](docs/paleta.svg)

Os valores usados pela aplicação estão em [tema.css](frontend/src/styles/tema.css). Ao mudar uma cor, começa pela variável CSS e atualiza esta tabela e a ilustração.

| Cor | HEX | Variável CSS | Utilização |
|---|---|---|---|
| Folha | `#002D17` | `--folha` | Marca e títulos |
| Verde | `#003E26` | `--verde` | Botões principais, ligações e navegação ativa |
| Verde vivo | `#005934` | `--hover` | Botão principal sob o ponteiro |
| Verde claro | `#EDF5F0` | `--verde-claro` | Fundo da pesquisa no telemóvel |
| Vermelho | `#CB0013` | `--vermelho` | Datas da lista, favoritos e categoria selecionada |
| Âmbar | `#BA5A00` | `--estrela` | Estrelas de avaliação |
| Tinta | `#141615` | `--tinta` | Nomes de festas e texto principal |
| Cinza | `#404342` | `--texto` | Localidade e informação secundária |
| Branco | `#FFFFFF` | `--branco` | Fundo e texto sobre botões verdes |
| Linha | `#D4DFD7` | `--linha` | Separação da navegação e dos destaques |
| Contorno | `#BBBFBA` | `--risco` | Divisórias e contornos secundários |
| Foco | `#006CB1` | `--foco` | Contorno de teclado |
| Erro | `#A00010` | `--alerta` | Mensagens de erro |

As bandeirinhas usam verde `#007337`, vermelho `#E10118` e amarelo `#FFB800`. O amarelo fica reservado à ilustração. Na interface, o âmbar identifica as estrelas.

### Contraste

| Combinação | Contraste calculado |
|---|---:|
| Branco sobre o verde dos botões | 12,23:1 |
| Texto secundário sobre branco | 10,00:1 |
| Data vermelha sobre branco | 5,92:1 |
| Foco azul sobre branco | 5,56:1 |
| Estrela âmbar sobre branco | 4,62:1 |

Uma avaliação inclui o valor e a contagem. Os favoritos combinam preenchimento do coração e estado `aria-pressed`. A categoria ativa tem negrito e sublinhado. Estas indicações continuam a funcionar quando a pessoa tem dificuldade em distinguir as cores.

## Tipografia

| Família | Função | Aplicação |
|---|---|---|
| Bree Serif | Marca | Duas linhas, entre 32 e 54 px em ecrãs largos, 21 a 23 px na pesquisa móvel |
| Anton | Nome da edição | 36 px na ficha móvel |
| Archivo Variable | Formulários, navegação, resultados e avaliações | Peso 400 para leitura, 600 a 700 para ações, 780 a 800 para nomes e títulos de secção |

As famílias são servidas localmente através de Fontsource. No telemóvel, o campo de pesquisa usa 16 px e o nome da festa na lista varia entre 17 e 20 px. Os nomes longos podem ocupar duas ou mais linhas. Mantém as datas e as localidades legíveis.

## Disposição

| Largura da janela | Resultados | Destaques visíveis | Navegação |
|---|---|---|---|
| Até 620 px | Lista vertical com fotografia à esquerda | 1 | Barra inferior fixa |
| 621 a 800 px | 2 colunas | 3 | Cabeçalho em duas linhas |
| 801 a 1060 px | 3 colunas | 4 | Cabeçalho compacto |
| A partir de 1061 px | 4 colunas | 4 | Cabeçalho com texto e ícones |

**Computador.** O conteúdo ocupa 94,4% da janela, com o máximo de 1620 px. A pesquisa fica entre a marca e a conta. A grelha começa pela data, seguida do nome, da localidade e da avaliação. A ficha de uma edição tem galeria à esquerda e informação prática à direita.

**Telemóvel.** A zona fica junto à marca e a pesquisa ocupa a linha seguinte. O destaque mostra uma fotografia panorâmica, a data, o nome, a localidade e o preço quando conhecido. Pode ser percorrido com o dedo ou com as setas. Na lista, a fotografia quadrada mede entre 100 e 140 px. A barra inferior dá acesso a Explorar, Mapa, Favoritos e à conta.

As cinco categorias aparecem em secções verticais com «Ver mais». Cada linha mostra até duas festas em telemóvel, três entre 721 e 980 px e quatro acima de 980 px. A lista completa segue as categorias. A ligação de teclado «Saltar para os resultados» permite chegar-lhe diretamente. A lista carrega doze edições de cada vez e permite regressar ao ponto de leitura ao fechar uma ficha. Ao escolher uma zona, o visitante pode corrigir o concelho antes de aplicar. O filtro de datas mantém-se quando se muda a zona. O ano limita os distritos e concelhos no próprio painel. A partir de 700 px, a categoria e a avaliação mínima ficam lado a lado. Em telemóvel, o botão para aplicar permanece acessível durante a deslocação.

O cabeçalho reúne marca, pesquisa e conta. Uma única linha de ferramentas permite escolher a zona, limitar a procura a 50 km, abrir o calendário e o mapa e refinar os resultados. A ordenação aparece ao refinar a lista. A página começa pelas próximas festas sem repetir o nome do site nem destacar um ano fixo.

A [administração](backend/templates/admin/painel.html) usa a mesma marca, tipografia e paleta. Agrupa as ações por área e mostra filas de trabalho e gráficos com valores legíveis sem depender da cor. Em telemóvel o atalho «Menu de gestão» conduz à navegação por área.

### Espaçamento e formas

| Elemento | Medida |
|---|---|
| Margem lateral no telemóvel | `--margem` de 16 px |
| Espaço entre colunas | `--espaco` de 16 a 24 px |
| Área de toque de referência | `--toque` de 44 × 44 px |
| Barra inferior | 64 px mais a área segura do dispositivo |
| Raio dos campos, botões e fotos da grelha | 5, 7 e 9 px, respetivamente |
| Foco de teclado | Contorno de 3 px com afastamento de 2 px |

Usa espaço e divisórias finas para separar os resultados. Reserva o círculo para controlos como o coração sobre a fotografia. Evita cartões aninhados, sombras fortes, gradientes decorativos, efeitos de vidro, emojis e animações automáticas.

## Componentes

| Componente | Onde usar |
|---|---|
| [Botao](frontend/src/components/ui/Botao.tsx) | Ações principais, secundárias, com contorno ou apenas com ícone |
| [AcessoOrganizador](frontend/src/components/AcessoOrganizador.tsx) | Pedido de acesso, estado pendente e atualização da validação. Partilhado pelo menu da conta e pela área do organizador. |
| [Dialogo](frontend/src/components/ui/Dialogo.tsx) | Filtros, conta, galeria e denúncias. Abre na base do telemóvel |
| [Cabecalho](frontend/src/components/Cabecalho.tsx) | Marca, pesquisa, localização e navegação |
| [Categorias](frontend/src/components/Categorias.tsx) | Seleções por categoria com ligação para todos os resultados dessa categoria |
| [ListaFestas](frontend/src/components/ListaFestas.tsx) | Carregamento progressivo, recuperação de erros e regresso à mesma posição |
| [ResumoAvaliacoes](frontend/src/components/ResumoAvaliacoes.tsx) | Nota global, estrelas, número de opiniões por edição e barras de 0 a 5 em verde `#19805B` sobre `--linha` |
| [Destaques](frontend/src/components/Destaques.tsx) | Carrossel de destaques ou de recomendações com motivo e regresso à pesquisa |
| [BarraFiltros](frontend/src/components/BarraFiltros.tsx) | Localização, calendário, mapa, ordenação e remoção dos filtros ativos |
| [EscolherFiltros](frontend/src/components/EscolherFiltros.tsx) | Seleção de datas, de zona ou de todos os critérios |
| [CartaoFesta](frontend/src/components/CartaoFesta.tsx) | Um único componente para os destaques e os resultados |
| [Foto, Guardar e Pontuacao](frontend/src/components/Festa.tsx) | Fotografia, favoritos e avaliação reutilizáveis |
| [Programa](frontend/src/components/Programa.tsx) | Horários por dia, artistas, local da atividade e fontes. Mostra até três horários antes de expandir. |
| [Avaliacoes](frontend/src/components/Avaliacoes.tsx) | Médias por aspeto, comentários e formulário de avaliação |
| [Calendário](frontend/src/mapa/CalendarioEdicoes.tsx) | No computador, as festas do dia ficam junto ao mês. No telemóvel, ficam por baixo dos dias. |
| [DataCivil](frontend/src/components/ui/DataCivil.tsx) | Datas da pesquisa, das edições e das atuações com dia, mês e ano |
| [Fotografias](frontend/src/components/ui/Fotografias.tsx) | Seleção de imagens no perfil, no cartaz, nas publicações e nas avaliações |
| [Imagem](frontend/src/components/ui/Imagem.tsx) | Miniatura com ampliação por teclado ou toque |

### Botões

Usa a variante `principal` para a ação que conclui a tarefa. A variante `texto` serve para limpar ou cancelar, `contorno` para destacar uma ferramenta e `icone` para uma ação compacta. A variante predefinida é `simples`. Os estilos estão em [botoes.css](frontend/src/components/ui/botoes.css).

```tsx
<Botao variante="texto" onClick={limpar}>Limpar</Botao>
<Botao variante="principal" type="submit" disabled={invalido}>
  Aplicar filtros
</Botao>
<Botao variante="icone" aria-label="Fechar" onClick={fechar}>
  <X />
</Botao>
```

Por defeito, `Botao` usa `type="button"`. Indica `type="submit"` apenas para submeter um formulário. Usa ícones de Lucide e dá um nome acessível a cada ação sem texto.

## Fotografia e linguagem

- Confirma o programa, o local e o ano antes de publicar uma edição. Guarda os créditos e a licença no [calendário](backend/catalogo/calendario2026.json) e na [galeria](frontend/src/galeria.json).
- Escolhe fotografias reais. Verifica o enquadramento panorâmico, quadrado e de galeria. A data e o coração devem deixar o motivo principal visível.
- Quando a edição ainda não tem capa de arquivo, usa a primeira fotografia da organização na lista e no calendário. A galeria identifica a origem da fotografia. Se faltar uma imagem ou o carregamento falhar, mostra o manjerico na miniatura.
- Inclui o ano nas sugestões e nos favoritos, onde podem aparecer várias edições da mesma festa. Apresenta os eventos por ordem de início e deixa o ano de arquivo acessível no painel de filtros.
- Usa português europeu e verbos diretos como «Guardar nos favoritos» e «Como chegar». Escreve as datas como «12 e 13 jun» ou «29 jul a 9 ago». Indica o ano na ficha e no calendário.
- Mostra «Entrada livre» apenas quando o preço confirmado é zero. Na ausência de preço, usa «Preço por confirmar». Sem opiniões publicadas, oferece a ação «Avaliar» na lista e mostra «Sem avaliações» na ficha. Calcula a média das notas por aspeto, ignorando os aspetos sem resposta. Se só existirem classificações globais, usa a média dessas classificações. Os exemplos usam a apresentação das outras avaliações no ambiente local e ficam identificados no resumo. Em produção, exclui-os da lista, dos destaques e das médias.

## Verificação

- [ ] Rever a pesquisa, os destaques, o mapa e uma ficha em ecrãs pequenos e grandes. Verificar os limites de 620 e 621 px.
- [ ] Percorrer os controlos com o teclado, fechar os diálogos com Escape e confirmar que o foco regressa à ação inicial.
- [ ] Confirmar que o último resultado pode ser lido acima da barra inferior e que a rotação do ecrã preserva a pesquisa.
- [ ] Testar o carregamento, a falha de ligação, os resultados vazios e a recuperação da pesquisa.
- [ ] Executar `npm run build` e `npm test` em `frontend/`. Consultar os [casos de teste mobile](frontend/tests/mobile.spec.ts) e o [guia de arranque](README.md).
