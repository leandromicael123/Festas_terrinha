import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const senha = "Teste-festas-8394";
const gestao = "/api/catalogo/gestao/";

test("Organizador importa festas, personaliza a página e modera comentários", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  const admin = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
  const visitante = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
  // O arquivo não altera as sugestões futuras dos outros participantes.
  const evento = dadosEdicao("Festa dos vizinhos", "2025-07-14");
  const outra = dadosEdicao("Feira da praça", "2025-07-22");
  let id = 0;
  try {
    await administrador(admin.request);
    await escrever(page.request, "/api/contas/sessao/", {
      username: "organizador_teste",
      password: "so-para-teste",
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/organizador");
    await page.getByText("Importar pela API").click();
    const modal = page.getByRole("dialog");
    const dados = modal.getByLabel("Dados JSON");
    const enviar = modal.getByText("Enviar para aprovação");
    await dados.fill("{");
    await enviar.click();
    await expect(modal.getByRole("alert")).toContainText("JSON inválido");
    await dados.fill("[]");
    await enviar.click();
    await expect(modal.getByRole("alert")).toContainText("1 e 30");
    await dados.fill(JSON.stringify([evento, { ...evento, nome: "FESTA DOS VIZINHOS" }]));
    await enviar.click();
    await expect(modal.getByRole("alert")).toContainText("Festa 2");
    await dados.fill(JSON.stringify([evento, outra]));
    await enviar.click();
    await expect(modal).toHaveCount(0);
    await expect(page.locator(".evento-org h2")).toContainText(evento.nome);
    id = Number(await page.getByLabel("Escolher edição").inputValue());
    await expect(page.locator(".numeros-org")).toContainText("Cliques");
    await page.getByText("Editar página pública").click();
    await page.getByLabel("Nome público").fill("Associação do Mercado");
    await page.getByRole("button", { name: "Texto", exact: true }).click();
    await page.getByLabel("Título do bloco").fill("A nossa história");
    await page.getByLabel("Conteúdo").fill("Organizamos festas de bairro.");
    await page.getByRole("button", { name: "Categoria", exact: true }).click();
    await page.getByLabel("Subir bloco").last().click();
    await page.getByText("Publicar alterações").click();
    await expect(page.getByRole("status").filter({ hasText: "Página publicada." })).toBeVisible();
    await rever(page, "blocos");
    const href = await page.getByText("Ver página pública").getAttribute("href");
    const publico = await visitante.newPage();
    await publico.goto(href!);
    await expect(publico.locator(".pagina-org")).toContainText("A nossa história");
    await expect(publico.locator(".pagina-org")).not.toContainText(evento.nome);
    await acao(admin.request, "catalogo/edicaofesta", "aprovar", id);
    await publico.reload();
    await publico.locator(".resultado").filter({ hasText: evento.nome }).first().click();
    await expect(publico.locator(".assinatura-org a")).toHaveText("Associação do Mercado");
    await publico.locator(".assinatura-org a").click();
    await expect(publico.locator(".identidade-org h1")).toHaveText("Associação do Mercado");
    await conta(visitante.request, "leitor_painel");
    const nota = await escrever(
      visitante.request,
      "/api/catalogo/edicoes/" + id + "/avaliacoes/",
      {
        estrelas_globais: 5,
        musica: 3,
        acessos: 4,
        comentario: "Bom acesso ao recinto.",
      },
      "PUT",
    );
    expect(nota.ok()).toBeTruthy();
    const urlPost = "/api/comunidade/publicacoes/" + id + "/";
    await escrever(visitante.request, urlPost, { texto: "Quem vem à festa?" });
    const [post] = await (await visitante.request.get(urlPost)).json();
    const res = await escrever(
      visitante.request,
      "/api/comunidade/publicacoes/" + post.id + "/comentarios/",
      { texto: "Eu vou com amigos." },
    );
    expect(res.ok()).toBeTruthy();
    await page.route("**/painel/?dias=7", (route) => route.abort());
    await page.getByText("As minhas festas").click();
    await expect(page.getByRole("alert")).toContainText("carregar as estatísticas");
    await page.unroute("**/painel/?dias=7");
    await page.getByText("Tentar novamente").click();
    await expect(page.getByText("Ver edição publicada")).toBeVisible();
    await expect(page.locator(".numeros-org dd").first()).toHaveText("1");
    await expect(page.locator(".numeros-org dd").last()).toHaveText("3,5");
    await expect(page.locator(".nota-org strong")).toHaveText(["3,0", "4,0"]);
    await page.getByLabel("Período do gráfico").selectOption("30");
    await expect(page.locator(".grafico-org > div")).toHaveCount(30);
    await rever(page, "comentarios");
    await page.setViewportSize({ width: 1366, height: 840 });
    await rever(page, "atividade");
    await page.getByLabel(/Remover comentário de/).click();
    await modal.getByText("Cancelar").click();
    await page.getByLabel(/Remover comentário de/).click();
    await modal.getByRole("button", { name: "Remover comentário", exact: true }).click();
    await expect(page.locator(".post-org")).toContainText(["Quem vem", "Bom acesso ao recinto."]);
    await expect(page.locator(".comentario-org")).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 780 });
    await page.getByLabel("Escolher edição").selectOption({ label: outra.nome + " · 2025" });
    await expect(page.locator(".evento-org h2")).toContainText(outra.nome);
    await expect(page.locator(".numeros-org dd").first()).toHaveText("0");
    await expect(page.locator(".post-org")).toHaveCount(0);
    await page.getByText("Cartaz e multimédia").click();
    await expect(modal.getByRole("heading").first()).toContainText(outra.nome);
    await rever(page, "mudanca-edicao");
  } finally {
    if (id) await escrever(page.request, gestao + id + "/", evento, "PUT");
    await visitante.close();
    await admin.close();
  }
});

async function escrever(api: APIRequestContext, url: string, data: object, method = "POST") {
  const { csrfToken } = await (await api.get("/api/contas/sessao/")).json();
  return api.fetch(url, { method, data, headers: { "X-CSRFToken": csrfToken } });
}

async function conta(api: APIRequestContext, username: string) {
  const resposta = await escrever(api, "/api/contas/registo/", {
    username,
    password: senha,
    nome: username.slice(0, 60),
  });
  expect(resposta.ok()).toBeTruthy();
}

async function acao(api: APIRequestContext, modelo: string, action: string, id: number) {
  const { csrfToken } = await (await api.get("/api/contas/sessao/")).json();
  const resposta = await api.post(`/admin/${modelo}/`, {
    form: { csrfmiddlewaretoken: csrfToken, action, _selected_action: String(id) },
  });
  expect(resposta.ok()).toBeTruthy();
}

async function administrador(api: APIRequestContext) {
  expect(
    (
      await escrever(api, "/api/contas/sessao/", {
        username: "admin_teste",
        password: "so-para-teste",
      })
    ).ok(),
  ).toBeTruthy();
}

async function rever(page: Page, nome: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  await page.screenshot({ path: `../output/playwright/leandro-${nome}.png`, fullPage: true });
}

const dadosEdicao = (nome: string, data = "2030-07-14") => ({
  nome,
  categoria: "Romarias",
  localidade: "Lagos",
  concelho: "Lagos",
  distrito: "Faro",
  data_inicio: data,
  data_fim: data,
  recinto: "Jardim",
  latitude: 37.12,
  longitude: -8.67,
  preco: 0,
});

for (const width of [390, 1440]) {
  test(`05 e 06: validação, criação, aprovação e reaprovação a ${width}`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const nome = `organizador_${width}_${"a".repeat(80)}`;
    await conta(page.request, nome);
    await page.goto("/organizador");
    await page.getByLabel(nome, { exact: true }).click();
    const contaAberta = page.getByRole("dialog");
    expect(await contaAberta.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await page.keyboard.press("Escape");
    await page.route("**/contas/validacao/", (r) => r.abort(), { times: 1 });
    await page.getByText("Pedir acesso de organizador", { exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Tenta novamente");
    await page.getByText("Pedir acesso de organizador", { exact: true }).click();
    await expect(page.getByRole("status")).toContainText("pendente");
    await rever(page, `validacao-${width}`);
    expect((await escrever(page.request, gestao, dadosEdicao("Sem permissão"))).status()).toBe(403);
    const perfil = await (await page.request.get("/api/contas/perfil/")).json();
    const admin = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
    try {
      await administrador(admin.request);
      await acao(admin.request, "contas/perfilutilizador", "validar", perfil.id);
      await page.getByText("Verificar validação").click();
      await page.getByText("Criar festa", { exact: true }).click();
      const sessao = await (await page.request.get("/api/contas/sessao/")).json();
      expect(sessao.user).toMatchObject({ organizador: true, pendente: false });
      const editor = page.getByRole("dialog");
      const dados = dadosEdicao(`Arraial de teste ${width}`);
      for (const [campo, valor] of Object.entries(dados)) {
        const el = editor.locator(`[name="${campo}"]`);
        if (campo === "categoria") await el.selectOption(String(valor));
        else await el.fill(String(valor));
      }
      await editor.getByLabel("Início").fill("2201-01-01");
      await editor.getByText("Enviar para aprovação").click();
      await expect(editor.getByLabel("Início")).toBeFocused();
      await editor.getByLabel("Início").fill(dados.data_inicio);
      await editor.getByLabel("Fim").fill("2030-07-13");
      await editor.getByText("Enviar para aprovação").click();
      await expect(editor.getByRole("alert")).toContainText("Confirma as datas");
      await expect(editor.getByRole("alert")).toBeFocused();
      await expect(editor.getByRole("alert")).toBeInViewport();
      await rever(page, `editor-${width}`);
      await editor.getByLabel("Fim").fill(dados.data_fim);
      await editor.getByText("Enviar para aprovação").click();
      await expect(editor).toHaveCount(0);
      const [edicao] = await (await page.request.get(gestao)).json();
      expect((await page.request.get(`/api/catalogo/edicoes/${edicao.id}/ficha/`)).status()).toBe(
        404,
      );
      await page.getByText("Cartaz e multimédia").click();
      await editor.locator("input[type=file]").setInputFiles("public/festas/agonia.webp");
      await editor.getByText("Juntar fotografia").click();
      const foto = editor.getByAltText("Fotografia da edição");
      await expect(foto).toBeVisible();
      const caminho = await foto.getAttribute("src");
      await page.keyboard.press("Escape");
      await acao(admin.request, "catalogo/edicaofesta", "aprovar", edicao.id);
      await page.reload();
      await expect(page.getByText("Ver edição publicada")).toBeVisible();
      await rever(page, `gestao-${width}`);
      await page.getByText("Ver edição publicada").click();
      await expect(page.locator(".edicao h1")).toHaveText(dados.nome);
      await expect(page.locator(".galeria img")).toHaveAttribute("src", caminho!);
      await page.goto(`/?ano=2030&q=${encodeURIComponent(dados.nome)}`);
      await expect(page.locator(".resultado img")).toHaveAttribute("src", caminho!);
      await page.getByRole("button", { name: "Calendário", exact: true }).click();
      await expect(page.locator(".agenda-lista img")).toHaveAttribute("src", caminho!);
      await page.goto("/organizador");
      await page.getByText("Editar edição", { exact: true }).click();
      await editor.getByLabel("Recinto").fill("Praça nova");
      await editor.getByText("Enviar para aprovação").click();
      await expect(page.getByText("A aguardar aprovação")).toBeVisible();
      expect((await page.request.get(`/api/catalogo/edicoes/${edicao.id}/ficha/`)).status()).toBe(
        404,
      );
    } finally {
      await admin.close();
    }
  });

  test(`08: interesses reordenam sugestões futuras a ${width}`, async ({ page, browser }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.setFixedTime(new Date("2026-12-16T12:00:00Z"));
    const admin = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
    const org = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
    const criadas: { id: number; dados: ReturnType<typeof dadosEdicao> }[] = [];
    try {
      await administrador(admin.request);
      await escrever(org.request, "/api/contas/sessao/", {
        username: "organizador_teste",
        password: "so-para-teste",
      });
      for (const [nome, categoria, dia] of [
        ["Feira próxima", "Feiras", "01"],
        ["Romaria seguinte", "Romarias", "20"],
      ]) {
        const dados = { ...dadosEdicao(`${nome} ${width}`, `2030-08-${dia}`), categoria };
        const resposta = await escrever(org.request, gestao, dados);
        expect(resposta.status()).toBe(201);
        const { id } = await resposta.json();
        criadas.push({ id, dados });
        await acao(admin.request, "catalogo/edicaofesta", "aprovar", id);
      }
      await conta(page.request, `sugestoes_${width}`);
      await page.goto("/");
      const nomes = page.locator(".destaques .chamada b");
      await expect(page.getByText("Sugestões para ti")).toBeVisible();
      const confirmadas = ["Festa da Flor", "Festival da Sardinha"];
      await expect(nomes).toHaveText([
        ...confirmadas,
        `Feira próxima ${width}`,
        `Romaria seguinte ${width}`,
      ]);
      await page.getByLabel(`sugestoes_${width}`, { exact: true }).click();
      await page.getByText("Editar perfil e interesses").click();
      await page.getByRole("checkbox", { name: "Romarias", exact: true }).check();
      await page.getByText("Guardar perfil").click();
      await expect(page.getByText("Perfil guardado")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(nomes).toHaveText([
        `Romaria seguinte ${width}`,
        ...confirmadas,
        `Feira próxima ${width}`,
      ]);
      await rever(page, `sugestoes-${width}`);
      await page
        .locator(".destaques")
        .getByLabel(/Guardar nos favoritos.*Romaria seguinte/)
        .click();
      await expect(
        page.locator(".destaques").getByLabel(/Retirar dos favoritos.*Romaria seguinte/),
      ).toBeVisible();
      await page
        .locator(".grelha")
        .getByLabel(/Guardar nos favoritos.*Agonia/)
        .click();
      await expect(
        page.locator(".grelha").getByLabel(/Retirar dos favoritos.*Agonia/),
      ).toBeVisible();
      await page.getByRole("button", { name: "Favoritos", exact: true }).click();
      await expect(page.locator(".resultado strong")).toHaveText([/2026$/, /2030$/]);
      await page.getByRole("button", { name: "Filtros", exact: true }).click();
      await page.getByLabel("Ano", { exact: true }).selectOption("2026");
      await page.getByText("Aplicar filtros").click();
      await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia"]);
      await page.reload();
      await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia"]);
      await page.getByLabel("Remover 2026", { exact: true }).click();
      await expect(page.locator(".resultado")).toHaveCount(2);
      await page
        .getByRole("button", { name: width === 390 ? "Mapa" : "Ver no mapa", exact: true })
        .click();
      await expect(page.locator(".locais button")).toHaveCount(2);
      await page.getByRole("button", { name: "Calendário", exact: true }).click();
      await expect(page.locator(".agenda-lista")).toContainText(`Romaria seguinte ${width}`);
      await page.locator(".agenda-lista button").click();
      await expect(page.locator(".edicao h1")).toHaveText(`Romaria seguinte ${width}`);
      await page.route("**/catalogo/sugestoes/", (r) => r.abort());
      await page.goto("/");
      await expect(page.getByText("Próximas festas", { exact: true })).toBeVisible();
      await expect(page.locator(".resultado")).toHaveCount(12);
    } finally {
      for (const item of criadas)
        await escrever(org.request, `${gestao}${item.id}/`, item.dados, "PUT");
      await org.close();
      await admin.close();
    }
  });

  test(`07: moderação retira conteúdo e recalcula a pesquisa a ${width}`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const admin = await browser.newContext({
      baseURL: "http://127.0.0.1:15173",
      viewport: { width, height: 900 },
    });
    const org = await browser.newContext({ baseURL: "http://127.0.0.1:15173" });
    let id: number | undefined;
    const dados = dadosEdicao(`Moderação de teste ${width}`);
    try {
      await administrador(admin.request);
      await escrever(org.request, "/api/contas/sessao/", {
        username: "organizador_teste",
        password: "so-para-teste",
      });
      const criada = await escrever(org.request, gestao, dados);
      expect(criada.status()).toBe(201);
      id = (await criada.json()).id;
      await acao(admin.request, "catalogo/edicaofesta", "aprovar", id!);
      await conta(page.request, `moderacao_${width}`);
      const notas = `/api/catalogo/edicoes/${id}/avaliacoes/`;
      expect(
        (
          await escrever(
            admin.request,
            notas,
            { estrelas_globais: 5, musica: 4, comentario: "Opinião para análise" },
            "PUT",
          )
        ).ok(),
      ).toBeTruthy();
      expect(
        (
          await escrever(
            page.request,
            notas,
            { estrelas_globais: 3, comentario: "Opinião mantida" },
            "PUT",
          )
        ).ok(),
      ).toBeTruthy();
      const pubs = `/api/comunidade/publicacoes/${id}/`;
      for (const texto of ["Publicação para análise", "Publicação mantida"]) {
        expect((await escrever(page.request, pubs, { texto })).status()).toBe(201);
      }
      const [mantida, ocultar] = await (await page.request.get(pubs)).json();
      const comentario = await (
        await escrever(page.request, `/api/comunidade/publicacoes/${mantida.id}/comentarios/`, {
          texto: "Comentário para análise",
        })
      ).json();
      const motivo = `Revisão de teste ${width}`;
      for (const [tipo, alvo] of [
        ["post", ocultar.id],
        ["comentario", comentario.id],
      ]) {
        expect(
          (await escrever(page.request, `/api/denuncias/${tipo}/${alvo}/`, { motivo })).status(),
        ).toBe(204);
      }
      await page.goto(`/edicoes/${id}`);
      await expect(page.locator(".opinioes .nota-geral b")).toHaveText("4,0 em 5");
      await page
        .locator(".opinioes article")
        .filter({ hasText: "Opinião para análise" })
        .getByText("Denunciar", { exact: true })
        .click();
      await page.getByLabel("Motivo da denúncia").fill(motivo);
      await page.getByText("Enviar denúncia").click();
      await expect(page.getByText("Denúncia enviada para análise")).toBeVisible();
      const recusada = await page.request.post("/admin/comunidade/denuncia/", {
        form: { action: "ocultar" },
        maxRedirects: 0,
      });
      expect([302, 403]).toContain(recusada.status());
      await page.reload();
      await expect(page.getByText("Publicação para análise", { exact: true })).toBeVisible();
      const painel = await admin.newPage();
      await painel.goto("/admin/comunidade/denuncia/");
      const linhas = painel.locator("#result_list tbody tr").filter({ hasText: motivo });
      await expect(linhas).toHaveCount(3);
      const { csrfToken } = await (await page.request.get("/api/contas/sessao/")).json();
      const semPermissao = await page.request.post("/admin/comunidade/denuncia/", {
        form: {
          csrfmiddlewaretoken: csrfToken,
          action: "ocultar",
          _selected_action: (await linhas
            .first()
            .locator("input.action-select")
            .getAttribute("value"))!,
        },
        maxRedirects: 0,
      });
      expect(semPermissao.status()).toBe(302);
      expect(semPermissao.headers().location).toContain("/admin/login/");
      await page.reload();
      await expect(page.getByText("Opinião para análise", { exact: true })).toBeVisible();
      for (const linha of await linhas.all()) await linha.locator("input.action-select").check();
      await painel.locator('select[name="action"]').selectOption("ocultar");
      await painel.locator('button[name="index"]').click();
      await page.reload();
      await expect(page.getByText("Publicação para análise", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Comentário para análise", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Opinião para análise", { exact: true })).toHaveCount(0);
      await expect(page.getByText("Publicação mantida", { exact: true })).toBeVisible();
      await expect(page.locator(".opinioes .nota-geral b")).toHaveText("3,0 em 5");
      await expect(page.getByRole("meter", { name: "Música" })).toHaveCount(0);
      await rever(page, `moderacao-${width}`);
      await page.goto(`/?ano=2030&q=${encodeURIComponent(dados.nome)}&nota=4`);
      await expect(page.getByText("Não encontrámos festas")).toBeVisible();
      await page.getByLabel("Remover 4 estrelas ou mais").click();
      await expect(page.locator(".nome")).toHaveText(dados.nome);
    } finally {
      if (id) await escrever(org.request, `${gestao}${id}/`, dados, "PUT");
      await org.close();
      await admin.close();
    }
  });
}

test("05: os favoritos aguardam a confirmação da sessão mesmo após uma falha", async ({ page }) => {
  await page.goto("/?q=porto");
  await page.getByLabel(/Guardar nos favoritos.*Porto/).click();
  await expect(page.getByLabel(/Retirar dos favoritos.*Porto/)).toBeVisible();
  await conta(page.request, "sessao_interrompida");
  let responder!: () => void;
  const aguardar = new Promise<void>((resolve) => {
    responder = resolve;
  });
  await page.route(
    "**/contas/sessao/",
    async (rota) => {
      await aguardar;
      await rota.abort();
    },
    { times: 1 },
  );
  await page.goto("/?favoritos=1");
  await expect(page.getByRole("status")).toContainText("A carregar favoritos");
  await expect(page.locator(".resultado")).toHaveCount(0);
  responder();
  await expect(page.getByRole("alert")).toContainText("Não foi possível confirmar a sessão");
  await expect(page.locator(".resultado")).toHaveCount(0);
  await page.getByText("Voltar a carregar a conta").click();
  await expect(page.getByLabel("sessao_interrompida", { exact: true })).toBeVisible();
  await expect(page.getByText("Ainda não guardaste festas")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("05: recuperar os favoritos mantém a sessão e separa os dados locais", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/?q=porto");
  await page.getByLabel(/Guardar nos favoritos.*Porto/).click();
  await expect(page.getByLabel(/Retirar dos favoritos.*Porto/)).toBeVisible();
  await conta(page.request, "falha_favoritos");
  await page.route("**/contas/favoritos/", (r) => r.abort(), { times: 1 });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("favoritos da conta");
  await expect(page.getByLabel("falha_favoritos", { exact: true })).toBeVisible();
  const guardar = page.getByLabel(/Guardar nos favoritos.*Porto/);
  await expect(guardar).toBeDisabled();
  await page.getByText("Voltar a carregar a conta").click();
  await expect(guardar).toBeEnabled();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByLabel("falha_favoritos", { exact: true }).click();
  await page.getByText("Sair", { exact: true }).click();
  await expect(page.getByLabel(/Retirar dos favoritos.*Porto/)).toBeVisible();
});

test("05B: credenciais erradas mantêm a ficha e permitem tentar novamente", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?q=porto");
  await page.locator(".resultado").click();
  const destino = page.url();
  await page.getByText("Entrar para avaliar", { exact: true }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Nome de utilizador").fill("visitante");
  await dialogo.getByLabel("Palavra-passe").fill("errada");
  await dialogo.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(dialogo.getByRole("alert")).toContainText("palavra-passe");
  await dialogo.getByLabel("Palavra-passe").fill("so-para-teste");
  await dialogo.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(dialogo).toHaveCount(0);
  await expect(page).toHaveURL(destino);
  await expect(page.getByText("Avaliar festa", { exact: true })).toBeVisible();
});

test("13: a escolha manual prevalece sobre a localização tardia", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (sucesso: PositionCallback) => {
          window.addEventListener(
            "localizacao-teste",
            () =>
              sucesso({
                coords: { latitude: 38.721, longitude: -9.14 },
              } as GeolocationPosition),
            { once: true },
          );
        },
      },
    }),
  );
  await page.goto("/");
  await expect(page.locator(".resultado")).toHaveCount(12);
  await page.getByText("Filtros", { exact: true }).click();
  const janela = page.getByRole("dialog");
  const concelho = janela.getByRole("combobox", { name: "Concelho", exact: true });
  await janela.getByText("Na minha área").click();
  await expect(janela.getByRole("status")).toContainText("A localizar");
  await concelho.selectOption("Porto");
  await page.evaluate(() => window.dispatchEvent(new Event("localizacao-teste")));
  await expect(janela.getByRole("status")).toHaveCount(0);
  await janela.getByText("Aplicar filtros").click();
  await expect(page.locator(".nome")).toHaveText(["São João do Porto"]);
});

for (const width of [320, 1440]) {
  test(`13: localização recusada e área vazia preservam Hoje a ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.clock.setFixedTime(new Date("2026-06-24T10:00:00Z"));
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "geolocation", {
        value: { getCurrentPosition: (_ok: unknown, erro: () => void) => erro() },
      }),
    );
    await page.goto("/");
    await page.getByText("Filtros", { exact: true }).click();
    const janela = page.getByRole("dialog");
    await janela.getByText("Hoje", { exact: true }).click();
    await janela.getByText("Na minha área").click();
    await expect(janela.getByRole("status")).toHaveText("Escolhe o concelho manualmente.");
    await janela.getByRole("combobox", { name: "Concelho", exact: true }).selectOption("Porto");
    await janela.getByText("Aplicar filtros").click();
    await expect(page.locator(".nome")).toHaveText("São João do Porto");
    await page.getByText("Filtros", { exact: true }).click();
    await janela.getByRole("combobox", { name: "Concelho", exact: true }).selectOption("Portimão");
    await janela.getByText("Aplicar filtros").click();
    await expect(page.getByText("Não encontrámos festas")).toBeVisible();
    await page.getByLabel("Remover Portimão").click();
    await expect(page.locator(".nome")).toHaveText("São João do Porto");
    await expect(page).toHaveURL(/inicio=2026-06-24/);
    await page.getByRole("button", { name: "Calendário", exact: true }).click();
    await expect(page.locator(".agenda-lista")).toContainText("São João do Porto");
    await rever(page, `pesquisa-${width}`);
  });
}
