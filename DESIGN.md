---
name: Festas da Terrinha
description: Pesquisa de festas e romarias em Portugal no calendário de 2026.
colors:
  folha: "#002d17"
  verde: "#003e26"
  vermelho: "#cb0013"
  tinta: "#141615"
  texto: "#404342"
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

## Overview

**O cartaz de arraial**

As bandeirinhas, o manjerico e a letra condensada do título evocam os cartazes das festas populares portuguesas. Abaixo do cabeçalho, o fundo branco deixa ver as cores de cada festa.

A data ocupa sempre a primeira linha sob a fotografia. Assim, quem já escolheu um fim de semana pode percorrer a grelha e comparar localidades sem abrir cada ficha.

- Pesquisa por festa ou localidade junto à escolha das datas.
- Fotografia, data, nome e localidade alinhados à esquerda.
- Acesso ao mapa junto ao título da lista.

## Colors

O verde de folha identifica a marca e o título. O verde dos botões assinala ações como «Ver no mapa» e «Aplicar filtros». O vermelho destaca a data, a lupa, o coração preenchido e o traço da categoria selecionada. A localidade usa cinzento escuro. Reserva o azul para o foco do teclado e o vermelho mais escuro para alertas.

## Typography

Usa Bree Serif na marca de duas linhas e Anton no título principal. Usa Archivo Variable nos controlos e resultados. O nome da festa pode ocupar várias linhas. Até 620 px, o nome mede entre 17 e 21 px e a data mede 14 px, passando a 13 px até 359 px.

## Layout

Centra o conteúdo em 94,4% da largura disponível, até 1620 px. A grelha passa de quatro para três colunas até 1060 px e para duas até 800 px. A pesquisa ocupa a segunda linha até 800 px. Até 620 px, as margens laterais medem 16 px. Abaixo de 510 px, a fotografia passa da proporção 1,42 para 1,17.

Até 980 px, mantém apenas Filtros e a ordenação na mesma linha. A categoria é o primeiro campo do painel de filtros e a seleção pode ser removida acima dos resultados. No mapa, a lista de localidades passa da direita para baixo da cartografia.

## Elevation & Depth

Separa os resultados com espaço e as ferramentas com linhas finas. Os diálogos escurecem a página por trás e mantêm o botão de fechar visível durante a deslocação. Até 620 px, abrem junto à base do ecrã.

## Shapes

Usa cantos ligeiramente arredondados nas fotografias, nos controlos retangulares e nos diálogos. Sobre a fotografia, o coração tem fundo branco circular e uma área de toque de 44 × 44 px. Nas categorias, o contorno de foco de 3 px fica no interior do botão.

## Components

- Na descoberta, mostra cinco destaques em ecrãs largos e dois no telemóvel. Usa a data em fundo verde sobre a fotografia, com acesso direto à ficha, aos favoritos e às avaliações. Identifica as classificações fictícias com «Demonstração».

- **Pesquisa.** Mantém a lupa à direita. Até 379 px, o calendário conserva o nome acessível quando o texto «Quando?» fica oculto.
- **Filtros.** Realça a categoria ativa com negrito e sublinhado. Apresenta as datas como dia, mês e ano. Se o intervalo estiver invertido, explica o erro e desativa a aplicação dos filtros.
- **Resultados.** Ao passar o ponteiro, sublinha o nome. Separa o botão de guardar do botão que abre a ficha. Na ficha, indica o ano, a fonte da edição, o autor da fotografia e a licença.
- **Estados.** Anuncia o carregamento. Quando a pesquisa falha, oferece «Tentar novamente». Quando não há correspondências, sugere outra localidade ou outras datas e permite «Ver todas».

## Do's and Don'ts

### Do

- **Mantém** a data e a localidade legíveis fora da fotografia na grelha principal.
- **Usa** o manjerico quando falta a fotografia ou o carregamento falha.

### Don't

- **Evita** sombras, gradientes e molduras em torno de cada resultado.
- **Não atribuas** à fotografia o ano da edição sem confirmação.
