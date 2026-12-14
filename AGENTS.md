# Festas da Terrinha

## Antes de alterar a interface
- Lê PRODUCT.md e DESIGN.md, revê a página atual e identifica a tarefa do visitante. Usa as duas skills [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) e [impeccable](https://github.com/pbakaus/impeccable). Lê os respetivos SKILL.md. Se faltarem, indica como as instalar e segue estas regras no entretanto.
- Usa a organização do GetYourGuide e a cultura local de A Romaria de Portugal como referências. Justifica as decisões pelo conteúdo e pela utilização em Portugal. Escreve em português europeu, sem slogans, fragmentos repetitivos ou títulos de marketing.
- Dá prioridade à pesquisa, à data e à localidade. Usa fotografias reais com proveniência e licença. Confirma os dados de cada edição e identifica o ano. Não inventes preços, classificações, popularidade ou datas futuras.
- Evita gradientes decorativos, transparências tipo vidro, emojis, sombras fortes, cantos excessivos, cartões aninhados, controlos em cápsula por defeito, secções de abertura redundantes, tipografia SaaS genérica e animações sem função.
- Verifica a página renderizada em desktop e telemóvel. Corrige cortes, desalinhamentos e falhas de foco, contraste, toque, scroll e teclado. Testa também carregamento, erro e zero resultados.

## Código e testes obrigatórios
- Em Python segue a PEP 8, com quatro espaços, nomes em snake_case, imports agrupados, funções pequenas e linhas de até 79 caracteres. Usa o ORM e valida os parâmetros no Django. Inclui migrações e testes de integração ao alterar dados ou contratos. Não substituas bases locais nem alterações alheias.
- Escreve e executa casos de teste em TypeScript para cada comportamento novo ou corrigido da interface. Cada caso tem preparação, ação e asserções observáveis. Cobre sucesso, limites, entradas inválidas, falhas de rede e regressões relevantes. Testes Python complementam os de TypeScript.
- Em backend/ executa python manage.py test e python manage.py makemigrations --check --dry-run. Em frontend/ executa npm run build e npm test. Consulta README.md para a configuração. Regista as verificações e as limitações que ficaram por resolver.
