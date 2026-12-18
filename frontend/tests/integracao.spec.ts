import { expect, test, type Page } from "@playwright/test";

const foto = "public/festas/agonia.webp";
const base = "../output/playwright/integracao-";

async function entrar(page: Page, nome: string) {
  await page.getByLabel("Entrar", { exact: true }).click();
  const janela = page.getByRole("dialog");
  await janela.getByLabel("Nome de utilizador").fill(nome);
  await janela.getByLabel("Palavra-passe").fill("so-para-teste");
  await janela.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(janela).toHaveCount(0);
}

async function rever(page: Page, nome: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  await page.screenshot({ path: base + nome + ".png" });
}

for (const width of [320, 390, 1440]) {
  test("calendário conserva a data e os resultados a " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?q=porto");
    await expect(page.locator(".resultado")).toHaveCount(1);
    await page.getByRole("button", { name: "Calendário", exact: true }).click();
    await expect(page.locator(".agenda-lista")).toContainText("São João do Porto");
    await page.getByLabel("22 jun, 0 festas").click();
    await expect(page.locator(".agenda-lista")).toContainText("Sem festas");
    await page.getByLabel("24 jun, 1 festa").click();
    await rever(page, "calendario-" + width);
    await page.locator(".agenda-lista button").click();
    await expect(page.locator(".edicao h1")).toHaveText("São João do Porto");
    await page.getByText("Voltar à pesquisa").click();
    await expect(page.getByLabel("24 jun, 1 festa")).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Mês seguinte").click();
    await expect(page.locator(".mes")).toContainText("julho");
    await page.getByRole("button", { name: "Ver lista", exact: true }).click();
    await expect(page.locator(".nome")).toHaveText("São João do Porto");
  });
}

test("perfil, interesses, fotografia e recuperação de falha no telemóvel", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await entrar(page, "visitante");
  await page.getByLabel("visitante", { exact: true }).click();
  await page.route("**/contas/perfil/", (r) => r.abort(), { times: 1 });
  await page.getByText("Editar perfil e interesses").click();
  const janela = page.getByRole("dialog");
  await janela.getByText("Tentar novamente").click();
  await janela.getByLabel("Nome público").fill("Maria do Minho");
  await janela.getByLabel("Concelho preferido").fill("Lisboa");
  await janela.getByLabel("Romarias").check();
  await janela.locator("input[type=file]").setInputFiles(foto);
  await janela.getByText("Guardar perfil").click();
  await expect(janela.getByRole("status")).toHaveText("Perfil guardado");
  await rever(page, "perfil");
  await page.reload();
  await page.getByLabel("visitante", { exact: true }).click();
  await page.getByText("Editar perfil e interesses").click();
  await expect(janela.getByLabel("Romarias")).toBeChecked();
  await expect(janela.getByLabel("Nome público")).toHaveValue("Maria do Minho");
  await expect(janela.locator("img")).toBeVisible();
  await janela.getByLabel("Romarias").uncheck();
  await janela.getByText("Guardar perfil").click();
  await expect(janela.getByRole("status")).toHaveText("Perfil guardado");
  await page.keyboard.press("Escape");
  await page.getByText("Filtros", { exact: true }).click();
  await janela.getByText("Na minha área").click();
  await expect(janela.getByRole("combobox", { name: "Concelho", exact: true })).toHaveValue(
    "Lisboa",
  );
  const perfil = await page.request.get("/api/contas/perfil/");
  expect((await perfil.json()).interesses).toEqual([]);
});

test("publicar duas fotos, gostar, comentar e apagar com sessão real", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?q=agonia");
  await page.locator(".resultado").click();
  await entrar(page, "visitante");
  const pub = page.locator(".publicacoes");
  await pub.getByText("Partilhar experiência").click();
  await pub.getByLabel(/O que queres/).fill("O desfile na avenida");
  const campo = pub.locator("input[type=file]");
  await campo.setInputFiles(Array(7).fill(foto));
  await pub.getByText("Publicar", { exact: true }).click();
  await expect(pub.getByRole("alert")).toContainText("6 fotografias");
  await campo.setInputFiles([foto, "public/festas/agonia-0-0.webp"]);
  await page.route("**/comunidade/publicacoes/*/", (r) => r.abort(), { times: 1 });
  await pub.getByText("Publicar", { exact: true }).click();
  await expect(pub.getByRole("alert")).toContainText("contactar");
  await pub.getByText("Publicar", { exact: true }).click();
  await expect(pub.locator("article img")).toHaveCount(2);
  await pub.getByText("0 gostos").click();
  await expect(pub.getByText("1 gosto")).toBeVisible();
  await pub.getByText("Comentar").click();
  await pub.getByLabel("O teu comentário").fill("Junto à praça.");
  await pub.getByText("Publicar comentário").click();
  await expect(pub.getByText("Junto à praça.")).toBeVisible();
  await rever(page, "publicacao");
  await page.reload();
  await pub.getByText("1 gosto").click();
  await expect(pub.getByText("0 gostos")).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await pub.getByText("Apagar comentário").click();
  await expect(pub.getByText("Junto à praça.")).toHaveCount(0);
  await page.getByLabel("visitante", { exact: true }).click();
  await page.getByText("Sair", { exact: true }).click();
  await expect(pub.getByText("Denunciar")).toBeVisible();
  await expect(pub.locator("article img")).toHaveCount(2);
});

test("avaliação com etiquetas e fotografia conserva os detalhes ao editar", async ({ page }) => {
  await page.goto("/?q=porto");
  await page.locator(".resultado").click();
  await entrar(page, "visitante");
  const notas = page.locator(".opinioes");
  await notas.getByText("Avaliar festa").click();
  await notas.getByLabel("4 estrelas").check();
  await notas.getByLabel("Boa música").check();
  await notas.locator("input[type=file]").setInputFiles(foto);
  await notas.getByText("Publicar avaliação").click();
  await expect(notas.locator("article")).toHaveCount(1);
  await expect(notas.locator("article")).toContainText("Boa música");
  await notas.getByText("Editar avaliação").click();
  await expect(notas.getByLabel("Boa música")).toBeChecked();
  await notas.getByLabel("5 estrelas").check();
  await notas.getByText("Guardar alterações").click();
  await expect(notas.locator("article img")).toBeVisible();
  await notas.locator("article img").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await notas.getByText("Remover", { exact: true }).click();
  await notas.getByText("Confirmar remoção").click();
  await expect(notas).toContainText("Sem avaliações");
});

test("editor de cartaz e multimédia respeita datas e aceita fotografias e vídeos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/organizador");
  await entrar(page, "organizador_teste");
  await page.getByText("Criar festa").click();
  const editor = page.getByRole("dialog");
  for (const [nome, valor] of Object.entries({
    nome: "Festa do Mercado",
    localidade: "Lagos",
    concelho: "Lagos",
    distrito: "Faro",
    data_inicio: "2026-07-14",
    data_fim: "2026-07-15",
    recinto: "Mercado",
    latitude: "37.12",
    longitude: "-8.67",
    preco: "0",
  }))
    await editor.locator('[name="' + nome + '"]').fill(valor);
  await editor.getByText("Enviar para aprovação").click();
  await page.route(
    "**/api/catalogo/cartaz/*/",
    async (route) => {
      const resposta = await route.fetch();
      const dia = { id: 300, atividade: "Desfile", artista: "", inicio: null, dia: "2026-07-14" };
      await route.fulfill({ response: resposta, json: [dia] });
    },
    { times: 1 },
  );
  await page
    .locator(".gestao article")
    .filter({ hasText: "Festa do Mercado" })
    .getByText("Cartaz e multimédia")
    .click();
  await expect(editor.locator(".atuacoes")).toContainText("14/07/2026");
  await expect(editor.locator(".atuacoes")).toContainText("Hora por anunciar");
  await editor.locator(".atuacoes").getByText("Alterar").click();
  await expect(editor.locator("[type=date]")).toHaveValue("2026-07-14");
  await expect(editor.getByLabel("Hora de início")).toHaveValue("");
  await editor.locator(".editor-cartaz").getByText("Cancelar").click();
  await editor.getByLabel("Atividade").fill("Baile");
  const data = editor.locator("[type=date]");
  await data.fill("2026-07-16");
  expect(await data.evaluate((el) => (el as HTMLInputElement).validity.rangeOverflow)).toBe(true);
  await data.fill("2026-07-14");
  await editor.getByLabel("Hora de início").fill("21:00");
  await editor.getByText("Acrescentar atuação").click();
  await expect(editor.locator(".atuacoes")).toContainText("Baile");
  await editor.getByLabel("Endereço do vídeo").fill("https://example.org/video");
  await editor.getByText("Juntar vídeo").click();
  await expect(editor.locator(".editor-multimedia-lista")).toContainText(
    "https://example.org/video",
  );
  await editor.locator("input[type=file]").setInputFiles(foto);
  await editor.getByText("Juntar fotografia").click();
  await expect(editor.locator("img")).toBeVisible();
  await rever(page, "editor");
  expect(await editor.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
});

test("a sessão usa os favoritos da conta e atualiza a lista ao retirar", async ({ page }) => {
  await page.goto("/?q=porto");
  await entrar(page, "visitante");
  await page
    .locator(".grelha")
    .getByLabel(/Guardar nos favoritos/)
    .click();
  await expect(page.locator(".grelha").getByLabel(/Retirar dos favoritos/)).toBeVisible();
  await page.getByLabel("visitante", { exact: true }).click();
  await page.getByText(/Os meus favoritos/).click();
  await expect(page.locator(".nome")).toHaveText(["São João do Porto"]);
  await page
    .locator(".grelha")
    .getByLabel(/Retirar dos favoritos/)
    .click();
  await expect(page.getByText("Ainda não guardaste festas")).toBeVisible();
});

test("calendário e mapa incluem resultados da segunda página", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", async (route) => {
    const resposta = await route.fetch();
    const dados = await resposta.json();
    if (new URL(route.request().url()).searchParams.get("pagina") === "2") {
      const primeira = await page.request.get("/api/catalogo/edicoes/pesquisa/");
      const modelo = (await primeira.json()).resultados[0];
      dados.resultados = [
        {
          ...modelo,
          id: 8001,
          nome_festa: "Teste de paginação",
          data_inicio: "2026-09-15",
          data_fim: "2026-09-16",
        },
      ];
    }
    await route.fulfill({ response: resposta, json: { ...dados, total: 13 } });
  });
  await page.goto("/?ano=2026");
  await expect(page.locator(".resultado")).toHaveCount(12);
  await page.getByText("Calendário", { exact: true }).click();
  await expect(page.locator(".agenda-lista")).toContainText("Teste de paginação");
  await page.getByText("Ver no mapa").click();
  await expect(page.locator(".locais button")).toHaveCount(13);
});

test("área do organizador recupera de uma falha de ligação", async ({ page }) => {
  await page.goto("/organizador");
  await page.route("**/catalogo/gestao/", (r) => r.abort());
  await entrar(page, "organizador_teste");
  await expect(page.getByRole("alert")).toContainText("ler as edições");
  await page.unroute("**/catalogo/gestao/");
  await page.getByText("Tentar novamente").click();
  await expect(page.getByText("Criar festa")).toBeVisible();
});
