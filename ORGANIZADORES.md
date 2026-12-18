# Gestão de festas

Uma conta validada entra em [Área do organizador](http://127.0.0.1:5173/organizador).
Escolhe a edição para mudar o cartaz, ver as estatísticas e consultar a conversa.
Uma nova edição ou uma alteração dos dados da edição volta a passar por aprovação.

## Estatísticas e moderação

- Um clique corresponde à abertura de uma festa a partir de um cartão. A consulta
  conta cada pedido GET bem-sucedido da ficha, incluindo acessos diretos e recargas.
  Uma abertura pode gerar as duas contagens. Os números não representam pessoas únicas.
- O gráfico mostra os últimos 7 ou 30 dias, incluindo hoje, pela data de Lisboa.
  Os totais acumulam desde a instalação da migração 0006. Não se recuperam
  acessos anteriores e não se registam identificadores individuais nestes contadores.
  As contas da administração e a própria organização ficam de fora.
- Favoritos, gostos, comentários visíveis e média de avaliações refletem o estado
  atual. A média dá o mesmo peso a cada aspeto avaliado. Quando ninguém
  avaliou aspetos individuais, usa as estrelas globais. Ignora avaliações
  de exemplo e avaliações ocultas.
- O organizador pode ocultar comentários de publicações das suas edições.
  A administração mantém o registo no Django. A moderação das avaliações
  continua reservada à administração.

## Importação

Em **Importar pela API**, cola um objeto JSON ou uma lista com até 30 objetos.
Também podes escolher um ficheiro JSON. Para automatizar a partir de um cliente
autenticado, usa a sessão Django da conta validada e obtém o campo
`csrfToken` em `GET /api/contas/sessao/`. Conserva os cookies e envia
`X-CSRFToken` e `Content-Type: application/json` no pedido
`POST /api/catalogo/gestao/`.

O exemplo abaixo serve apenas para uma base de testes isolada.

```json
[
  {
    "nome": "Feira de teste",
    "categoria": "Feiras",
    "localidade": "Lagos",
    "concelho": "Lagos",
    "distrito": "Faro",
    "data_inicio": "2030-07-14",
    "data_fim": "2030-07-14",
    "recinto": "Jardim de teste",
    "latitude": 37.12,
    "longitude": -8.67
  }
]
```

Categorias disponíveis — Romarias, Festas populares, Feiras, Gastronomia e
Festivais. Os campos `descricao` e `preco` são opcionais. Um preço nulo
indica preço desconhecido. Zero significa entrada livre.

A resposta 201 devolve o identificador e `aprovada: false` para cada edição.
Se uma linha falhar, o lote inteiro é revertido. O nome da festa, a localidade,
o concelho e o ano identificam uma edição. A validação ignora diferenças de
maiúsculas, acentos e pontuação. Para criar outro ano, envia o identificador
`festa` de uma festa tua em vez dos campos de identificação e descrição.
Edita uma edição com `PUT /api/catalogo/gestao/{id}/`.

## Página pública

Em **Editar página pública**, escolhe nome, localidade, site HTTPS, texto e
cor. Podes ordenar até 12 blocos de texto, categoria ou destaque. Confirma a
pré-visualização e seleciona **Publicar alterações**. Apenas as edições aprovadas
aparecem na página. Um bloco de texto é público assim que for publicado.

No Django, seleciona uma conta validada ou escolhe uma organização externa.
O botão + junto ao campo permite criar uma entidade com nome próprio.
As entidades externas não recebem credenciais.

Em bases existentes executa `python manage.py migrate` e
`python manage.py associar_organizacoes` em `backend/`. Este segundo comando
preenche as ligações em falta na conta de arquivo com as fontes registadas
em [organizacoes.json](backend/catalogo/agenda/organizacoes.json).
As novas importações leem também o nome indicado no campo `organizer`
dos dados estruturados de A Romaria de Portugal. Sem atribuição conhecida, a
ficha indica «Organização por confirmar» e agrupa apenas as edições dessa festa.

## Verificação local

Em `backend/`, executa `python manage.py makemigrations --check --dry-run` e
`python manage.py test`. Os testes de `catalogo.test_organizadores` cobrem
lotes atómicos, permissões, cliques, consultas, médias, comentários,
visibilidade da página e atribuição de organizações externas.

Em `frontend/`, executa `npm run build` e `npm test`. Os testes de
`leandro.spec.ts`, `edicao.spec.ts` e `integracao.spec.ts` percorrem o
formulário, o importador, a aprovação, a página pública, o painel e a
moderação com sessões separadas. A base do Playwright é temporária.
As capturas de telemóvel usam dimensões de ecrã simuladas no Chromium.
