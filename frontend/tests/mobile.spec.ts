import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test("zona e filtros partilham a seleção e preservam as datas", async ({ page }) => {
  await page.goto("/?inicio=2026-06-01&fim=2026-06-30");
  await expect(page.locator(".resultado")).toHaveCount(2);
  await page.getByRole("button", { name: "Escolher zona, Todo o país" }).tap();
  const painel = page.getByRole("dialog", { name: "Onde?" });
  await expect(painel.getByText("Categoria")).toHaveCount(0);
  await painel.getByRole("combobox", { name: "Concelho", exact: true }).selectOption("Lisboa");
  await painel.getByText("Aplicar zona").tap();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
  await page.getByRole("button", { name: "Filtros", exact: true }).tap();
  await expect(page.getByRole("combobox", { name: "Concelho", exact: true })).toHaveValue("Lisboa");
  await page.getByLabel("Fechar").tap();
  await page.getByLabel("Escolher zona, Lisboa").tap();
  await painel.getByText("Limpar").tap();
  await painel.getByText("Aplicar zona").tap();
  await expect(page.locator(".resultado")).toHaveCount(2);
  await expect(page).toHaveURL(/inicio=2026-06-01/);
});

test("navegação inferior e favoritos mantêm as ações acessíveis", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  await expect(nav.getByRole("button")).toHaveCount(4);
  await expect(nav.getByText("Explorar").locator("..")).toHaveAttribute("aria-current", "page");
  await page
    .locator(".grelha")
    .getByLabel(/Guardar nos favoritos.*Agonia/)
    .tap();
  await nav.getByText("Favoritos").tap();
  await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia"]);
  await page.locator(".resultado").tap();
  await expect(page.locator(".edicao")).toBeVisible();
  await nav.getByText("Explorar").tap();
  await expect(page.locator(".resultado")).toHaveCount(12);
  await page.locator(".resultado").last().scrollIntoViewIfNeeded();
  await expect(nav).toBeInViewport({ ratio: 1 });
  await nav.getByText("Entrar").tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Fechar").tap();
  await expect(nav.getByText("Entrar")).toBeVisible();
});

test("mudar de ecrã conserva a consulta e não duplica ações", async ({ page }) => {
  await page.goto("/?q=porto");
  await expect(page.locator(".nome")).toHaveText(["São João do Porto"]);
  for (const width of [320, 620, 621, 1024, 1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("button")).toHaveCount(width <= 620 ? 4 : 2);
    await expect(page.getByRole("searchbox")).toHaveValue("porto");
    await expect(page.getByRole("button", { name: /^Guardar nos favoritos/ })).toHaveCount(1);
    const medidas = await nav
      .getByRole("button")
      .evaluateAll((items) => items.map((item) => [item.clientWidth, item.clientHeight]));
    expect(medidas.every(([w, h]) => w >= 44 && h >= 44)).toBeTruthy();
  }
});
