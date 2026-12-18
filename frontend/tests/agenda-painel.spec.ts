import { expect, test } from "@playwright/test";

test("o cartão junta localidade e concelho sem repetir o sufixo do título", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", async (route) => {
    const resposta = await route.fetch();
    const json = await resposta.json();
    Object.assign(json.resultados[0], {
      nome_festa: "Auto dos Reis Magos em Figueira (Penafiel)",
      localidade: "Figueira",
      concelho: "Penafiel",
    });
    await route.fulfill({ response: resposta, json });
  });
  await page.goto("/");
  const festa = page.locator(".resultado").first();
  await expect(festa.locator(".nome")).toHaveText("Auto dos Reis Magos");
  await expect(festa.locator(".local")).toHaveText("Figueira, Penafiel");
});

test("início por data, sem título repetido, com arquivo no seletor de ano", async ({ page }) => {
  const url = page.waitForResponse((r) => r.url().includes("edicoes/pesquisa/"));
  await page.goto("/");
  const resposta = await url;
  expect(new URL(resposta.url()).searchParams.get("proximas")).toBe("1");
  const dados = await resposta.json();
  for (const chave of ["categorias", "resultados", "destaques"]) {
    const datas: string[] = dados[chave].map((e: { data_inicio: string }) => e.data_inicio);
    expect(datas.length).toBeGreaterThan(0);
    expect(datas.every((d) => d >= "2026-04-30")).toBe(true);
    if (chave !== "categorias") expect(datas).toEqual([...datas].sort());
  }
  await expect(page.getByText("Festas e romarias em Portugal")).toHaveCount(0);
  await expect(page.locator(".chamada").first()).toBeInViewport();
  await expect(page.locator(".ordem")).toHaveCount(0);
  for (const grupo of await page.locator(".amostras").all()) {
    const datas = await grupo
      .locator("time")
      .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")));
    expect(datas).toEqual([...datas].sort());
  }
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await page.getByLabel("Ano", { exact: true }).selectOption("2026");
  await page.getByText("Aplicar filtros").click();
  await expect(page.locator(".resultado")).toHaveCount(12);
});

test("posição autorizada limita todas as secções e admite voltar ao país", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 32.65, longitude: -16.91 });
  const pesquisa = page.waitForRequest((r) => r.url().includes("perto="));
  await page.goto("/");
  const pedido = await pesquisa;
  expect(pedido.url()).not.toMatch(/32.65|16.91/);
  await expect(page.locator(".resultado")).toHaveCount(2);
  await expect(page.locator(".chamada .terra")).toHaveText(["Funchal", "Funchal"]);
  await expect(page.locator(".amostra .terra")).toHaveText("Funchal");
  await page.getByRole("button", { name: /Ver mais em/ }).click();
  await expect(page.locator(".resultado")).toHaveCount(2);
  await page.getByText("Até 50 km").click();
  await expect(page.locator(".resultado").first()).toBeVisible();
  await expect(page.locator(".perto")).toHaveAttribute("aria-pressed", "false");
});

test("recusa de posição mantém a agenda e a escolha manual", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: (_ok: unknown, erro: () => void) => erro() },
    }),
  );
  await page.goto("/");
  await page.getByText("Perto de mim").click();
  await expect(page.getByText(/Não foi possível obter a localização/)).toBeVisible();
  await expect(page.locator(".resultado")).toHaveCount(12);
  await page.getByRole("button", { name: /Alterar zona/ }).click();
  await page.getByRole("combobox", { name: "Concelho", exact: true }).selectOption("Porto");
  await page.getByText("Aplicar zona").click();
  await expect(page.locator(".nome")).toHaveText("São João do Porto");
});

test("sem edições na área permite sair do raio", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 53.33, longitude: -6.25 });
  await page.goto("/");
  await expect(page.getByText("Não encontrámos festas")).toBeVisible();
  await page.getByText("Ver todas", { exact: true }).click();
  await expect(page.locator(".resultado")).toHaveCount(12);
});

for (const width of [320, 390, 1366]) {
  test("administração, períodos e filas de trabalho a " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/admin/");
    await expect(page).toHaveURL(/admin\/login/);
    await page.locator("[name=username]").fill("admin_teste");
    await page.locator("[name=password]").fill("so-para-teste");
    await page.locator("[type=submit]").click();
    await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
    await expect(page.locator(".indicadores a")).toHaveCount(4);
    if (width <= 940) {
      await page.getByText("Menu de gestão").click();
      await expect(page.getByText("Voltar aos indicadores")).toBeInViewport();
      await page.getByText("Voltar aos indicadores").click();
    }
    await expect(page.locator(".colunas > div")).toHaveCount(7);
    await page.getByText("30 dias", { exact: true }).click();
    await expect(page.locator(".colunas > div")).toHaveCount(30);
    await page.getByText("Consultar valores diários").click();
    await expect(page.locator(".tabela tbody tr")).toHaveCount(30);
    await expect(page.locator(".categoria")).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const href of await page
      .locator(".pendente, .indicadores a")
      .evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).href))) {
      const r = await page.request.get(href, { maxRedirects: 0 });
      expect(r.status(), href).toBe(200);
    }
    await page.getByText("Denúncias por resolver").click();
    await expect(page).toHaveURL(/denuncia\/\?decidida__exact=0/);
    await page.getByText("Sair", { exact: true }).click();
    await page.goto("/admin/");
    await expect(page).toHaveURL(/admin\/login/);
  });
}
