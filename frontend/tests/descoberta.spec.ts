import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1366]) {
  test("explorar categorias e voltar de uma sugestão a " + width + " px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const festivais = page.getByRole("region", { name: "Festivais", exact: true });
    await festivais.getByRole("button", { name: "Ver mais em Festivais" }).click();
    await expect(page.getByLabel("Remover Festivais")).toBeVisible();
    await expect(page.locator(".colecoes")).toHaveCount(0);
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    const pesquisa = page.url();
    await page.locator(".resultado").click();
    const sugestoes = page.getByRole("region", { name: "Quem viu esta festa também viu" });
    await expect(sugestoes).toContainText("Sugestões por semelhança");
    await expect(sugestoes.locator(".chamada")).toHaveCount(6);
    await expect(sugestoes.locator(".chamada")).not.toContainText(["Paredes de Coura"]);
    const titulo = await sugestoes.locator(".chamada b").first().innerText();
    await sugestoes.locator(".chamada").first().click();
    await expect(page.locator(".edicao h1")).toHaveText(titulo);
    await page.getByText("Voltar à pesquisa").click();
    await expect(page).toHaveURL(pesquisa);
    await expect(page.getByLabel("Remover Festivais")).toBeVisible();
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("Ver mais funciona com o teclado e Voltar recupera a posição", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const botao = page.getByRole("button", { name: "Ver mais em Feiras" });
  await botao.focus();
  await expect(botao).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Remover Feiras")).toBeVisible();
  await page.goBack();
  await expect(botao).toBeInViewport();
});

test("avaliações locais usam os cartões e a média dos aspetos", async ({ page }) => {
  await page.goto("/?q=obidos");
  const abrir = page.getByLabel("Avaliações de Mercado Medieval");
  await expect(abrir).toContainText("3,6 (2)");
  await abrir.click();
  const notas = page.locator(".opinioes");
  await expect(notas).toContainText("Avaliações de exemplo");
  await expect(notas.getByRole("article")).toHaveCount(2);
  await expect(notas.getByRole("meter")).toHaveCount(5);
  await expect(notas.locator(".nota-geral")).toContainText("3,6");
  await expect(page.getByLabel("Ver avaliações")).toContainText("3,6 (2)");
  const musica = notas.getByRole("meter", { name: "Música" });
  await expect(musica).toHaveAttribute("aria-valuetext", "4,0 em 5");
  const medida = await musica.evaluate((el) => el.firstElementChild!.clientWidth / el.clientWidth);
  expect(medida).toBeCloseTo(0.8, 2);
  await expect(notas.getByText("Ver exemplo de avaliações")).toHaveCount(0);
});

test("hora açoriana, atividade sem hora e falha recuperável da ficha", async ({ page }) => {
  await page.goto("/");
  await page.route("**/ficha/", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({
      response,
      json: {
        ...json,
        semelhantes: [],
        distrito: "Açores",
        cartaz_url: "https://agendadeconcertos.com/cartaz.jpg",
        cartaz: [
          { atividade: "Baile", inicio: "2027-02-06T00:00:00Z", dia: null, fonte: "" },
          { atividade: "Desfile", dia: "2027-02-07", inicio: null, fonte: "" },
        ],
      },
    });
  });
  await page.route("**/ficha/", (route) => route.abort(), { times: 1 });
  await page.locator(".resultado").first().click();
  await expect(page.getByRole("alert")).toContainText("Edição indisponível");
  await page.getByText("Tentar novamente").click();
  const cartaz = page.getByRole("region", { name: "Cartaz" });
  await expect(cartaz.getByRole("link")).toHaveAttribute("href", /cartaz.jpg$/);
  await expect(cartaz.locator("time").first()).toContainText("23:00");
  await expect(cartaz.locator("li").last()).toContainText("Hora por anunciar");
  await expect(cartaz.locator("li").last()).not.toContainText("00:00");
  await expect(page.locator(".relacionadas")).toHaveCount(0);
});
