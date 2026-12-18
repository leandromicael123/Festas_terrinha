# Pesquisa em React

Seguir o [arranque na raiz](../../README.md). O Vite encaminha /api e /media para o Django através de BACKEND_URL. A página inicial lê GET `/api/catalogo/edicoes/pesquisa/?proximas=1`. A lista anterior `/api/catalogo/edicoes/` continua disponível para as outras páginas.

## Contrato de pesquisa

| Parâmetro | Significado |
|---|---|
| q | Até 100 caracteres e 12 palavras. Procura no nome, localidade, concelho, distrito, recinto e artista sem distinguir maiúsculas, acentos ou apóstrofos. |
| proximas | `1` limita os resultados às edições que começam hoje ou mais tarde em Portugal continental. Por defeito ordena por data de início e identificador. |
| perto | Lista de identificadores das edições no raio de 50 km calculada pelo navegador. `0` significa que não há recintos na zona. |
| todos | `1` reúne os anos disponíveis. Incompatível com ano, inicio e fim. Sem outros parâmetros, a resposta inclui destaques e até quatro festas distintas por categoria. |
| ano, inicio, fim | Sem `todos`, ano por defeito de 2026 para a pesquisa normal e datas civis inclusivas em AAAA-MM-DD. Aceita limites independentes e festas que atravessam o intervalo. |
| concelho, nota | Concelho exato e média mínima de 1 a 5. |
| categoria, distrito | Valores exatos, incluindo regiões autónomas no campo distrito. |
| entrada | livre ou paga. Um preço nulo indica uma tarifa variável ou desconhecida e fica de fora dos dois filtros. |
| ordem | destaques, data, nome ou preco. Desempate pelo identificador. |
| pagina | Número a partir de 1. A lista acrescenta até 12 edições ao aproximar-se do fim ou ao ativar «Carregar mais festas». Mapa e calendário pedem todas as páginas com `vista=agenda`, até 120 edições por pedido. |
| ids | Até 100 identificadores separados por vírgula. A interface obtém os favoritos da conta ou do navegador. |

A resposta inclui total, distritos e resultados. Os tipos vivem em `src/types/index.ts`. Uma consulta inválida devolve 400. Ao mudar os filtros, a interface cancela o pedido anterior e atualiza o histórico. O parâmetro favoritos=1 é local à página, sem expor os identificadores na barra de endereços.

As fichas mostram a fonte do programa e atribuição fotográfica na galeria. Os mosaicos do mapa são externos e a lista continua disponível se falharem. Os testes estão em `tests/scroll.spec.ts`, `tests/pesquisa.spec.ts`, `tests/edicao.spec.ts` e `tests/avaliacoes.spec.ts`.

## Componentes e estilos

O ficheiro `src/main.tsx` carrega os estilos e monta `ContaProvider` e `App`.
As páginas estão em `src/pages/`. Para consultar a sessão num componente
usa `useConta()` de `src/contexts/ContaContext.tsx`. Só o fornecedor inicializa
`useSessao()`, para evitar pedidos repetidos ao Django.

Os serviços em `src/services/` agrupam o catálogo, a conta, a comunidade
e a gestão de eventos. `http.ts` usa Axios com cookies, cancelamento e limite
de 15 segundos. Usa `pedido<T>` para ler JSON e `enviar` quando o formulário
precisa de distinguir os códigos HTTP. Nos pedidos de escrita envia o token
CSRF da sessão. Para fotografias, envia `FormData` e deixa o navegador definir
o limite entre partes do formulário.

- `src/components/ui/` reúne os controlos partilhados. O componente `Botao` usa o tipo `button` por defeito. Indicar `type="submit"` para submeter um formulário. As variantes são `principal`, `texto`, `icone`, `contorno` e `simples`. Usar `aria-label` quando só houver um ícone.
- `Dialogo` usa o elemento nativo do navegador para gerir foco e Escape. Ao fechar, o foco volta ao controlo que abriu o painel. Em telemóvel abre na base do ecrã.
- `Programa` lista os primeiros três horários, com a opção de expandir e consultar as fontes. `Foto` seleciona a resolução com `srcset` e tenta a fotografia original se a miniatura falhar. Para gerar as variantes das capas em `public/festas/mini/`, executar `npm run imagens` e incluir `src/miniaturas.json` na mesma alteração.
- `Cabecalho` gere a apresentação da pesquisa e da navegação. `EscolherFiltros` aceita os modos `datas`, `local` e `filtros`. Os três recebem o mesmo estado de pesquisa.
- `CartaoFesta` serve a lista e o carrossel. Os componentes `Foto`, `Guardar` e `Pontuacao` vivem em `Festa.tsx` e podem ser usados separadamente.
- `src/styles/tema.css` define cores, espaços e dimensão mínima de toque. `src/components/ui/botoes.css` implementa as variantes. `src/styles/mobile.css` adapta a mesma árvore React até 620 px.
- `tests/mobile.spec.ts` verifica a zona e os filtros, os favoritos, a navegação inferior e a transição entre tamanhos de ecrã.

```tsx
<Botao variante="texto" onClick={fechar}>Cancelar</Botao>
<Botao variante="principal" type="submit">Guardar</Botao>
```
