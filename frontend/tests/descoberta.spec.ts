import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1366]) {
  test("explorar categorias e voltar de uma sugestão a " + width + " px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const barra = page.getByRole("group", { name: "Categorias" });
    await expect(page.locator(".resultado")).toHaveCount(12);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(barra).toBeInViewport();
    if (width < 620) {
      const avancar = page.getByRole("button", { name: "Mais categorias" });
      await avancar.click();
      await expect(page.getByLabel("Categorias anteriores")).toBeVisible();
      for (let passo = 0; passo < 4 && await avancar.isVisible(); passo++) await avancar.click();
    }
    const ultima = barra.getByText("Festivais", {exact: true});
    await expect(ultima).toHaveCSS("opacity", "1");
    await ultima.click();
    await expect(ultima).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    const pesquisa = page.url();
    await page.locator(".resultado").click();
    const sugestoes = page.getByRole("region", {name: "Quem viu esta festa também viu"});
    await expect(sugestoes).toContainText("Sugestões por semelhança");
    await expect(sugestoes.locator(".chamada")).toHaveCount(6);
    await expect(sugestoes.locator(".chamada")).not.toContainText(["Paredes de Coura"]);
    const titulo = await sugestoes.locator(".chamada b").first().innerText();
    await sugestoes.locator(".chamada").first().click();
    await expect(page.locator(".edicao h1")).toHaveText(titulo);
    await page.getByText("Voltar à pesquisa").click();
    await expect(page).toHaveURL(pesquisa);
    await expect(ultima).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("o foco percorre todas as categorias inteiras e aplica a última com Enter", async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.goto("/");
  await expect(page.locator(".resultado")).toHaveCount(12);
  await page.evaluate(() => document.fonts.ready);
  const botoes = page.getByRole("group", {name: "Categorias"}).getByRole("button");
  await botoes.first().focus();
  for (let i = 1; i < 6; i++) {
    await page.keyboard.press("Tab");
    await expect(botoes.nth(i)).toBeFocused();
    await expect(botoes.nth(i)).toHaveCSS("opacity", "1");
    await expect(botoes.nth(i)).toBeInViewport({ratio: .99});
  }
  await page.keyboard.press("Enter");
  await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
});

test("exemplo local de críticas sem alterar os valores públicos", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Avaliações de Romaria/).click();
  const notas = page.locator(".opinioes");
  await notas.getByText("Ver exemplo de avaliações").click();
  await expect(notas).toContainText("opiniões fictícias");
  await expect(notas.getByRole("article")).toHaveCount(3);
  await expect(notas.getByRole("meter")).toHaveCount(5);
  const musica = notas.getByRole("meter", { name: "Música" });
  await expect(musica).toHaveAttribute("aria-valuetext", "4,7 em 5");
  const medida = await musica.evaluate(el => el.firstElementChild!.clientWidth / el.clientWidth);
  expect(medida).toBeCloseTo(14/15, 2);
  await notas.getByText("Fechar exemplo").click();
  await expect(notas.getByRole("meter")).toHaveCount(0);
  await expect(notas).toContainText("Sem avaliações");
  await page.reload();
  await expect(notas).toContainText("Sem avaliações");
});

test("hora açoriana, atividade sem hora e falha recuperável da ficha", async ({ page }) => {
  await page.goto("/");
  await page.route("**/ficha/", async route => {
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({ response, json: {
      ...json, semelhantes: [], distrito: "Açores",
      cartaz_url: "https://agendadeconcertos.com/cartaz.jpg",
      cartaz: [
        {atividade: "Baile", inicio: "2027-02-06T00:00:00Z", dia: null, fonte: ""},
        {atividade: "Desfile", dia: "2027-02-07", inicio: null, fonte: ""},
      ],
    }});
  });
  await page.route("**/ficha/", route => route.abort(), {times: 1});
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
