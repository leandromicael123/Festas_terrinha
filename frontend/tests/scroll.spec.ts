import { expect, test } from "@playwright/test";

test("a lista completa cresce com scroll e conserva o ponto de leitura", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const pedidos: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.pathname.endsWith("/pesquisa/")) pedidos.push(url.searchParams.get("pagina") ?? "1");
  });
  await page.goto("/");
  const lista = page.locator(".grelha .resultado");
  await expect(lista).toHaveCount(12);
  await page.locator(".fim-lista").scrollIntoViewIfNeeded();
  await expect(lista).toHaveCount(14);
  await expect(page.getByText("Fim da lista")).toBeVisible();
  expect(pedidos.filter((p) => p === "2")).toHaveLength(1);
  await expect(lista.last()).toContainText("2027");
  await lista.last().click();
  await page.getByText("Voltar à pesquisa").click();
  await expect(lista).toHaveCount(14);
  await expect(lista.last()).toBeInViewport();
  await page.getByRole("searchbox").fill("Porto");
  await page.getByRole("searchbox").press("Enter");
  await expect(lista).toHaveCount(1);
  await expect(lista).toContainText("São João do Porto");
});

test("falha na página seguinte mantém a primeira e permite repetir", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", async (route) => {
    if (new URL(route.request().url()).searchParams.get("pagina") === "2") await route.abort();
    else await route.continue();
  });
  await page.goto("/");
  const lista = page.locator(".grelha .resultado");
  await expect(lista).toHaveCount(12);
  await page.locator(".fim-lista").scrollIntoViewIfNeeded();
  await expect(page.getByRole("alert")).toContainText("carregar mais festas");
  await expect(lista).toHaveCount(12);
  await page.unroute("**/edicoes/pesquisa/**");
  await page.getByText("Tentar novamente").click();
  await expect(lista).toHaveCount(14);
  await expect(lista.nth(12)).toBeFocused();
});

test("o botão de recurso elimina repetidos e termina na última página", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "IntersectionObserver");
  });
  await page.route("**/edicoes/pesquisa/**", async (route) => {
    const resposta = await route.fetch();
    const json = await resposta.json();
    if (new URL(route.request().url()).searchParams.get("pagina") === "2") {
      json.resultados.push(json.resultados[0]);
    }
    await route.fulfill({ response: resposta, json });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Carregar mais festas" }).click();
  await expect(page.locator(".grelha .resultado")).toHaveCount(14);
  await expect(page.getByRole("button", { name: "Carregar mais festas" })).toHaveCount(0);
});

test("uma resposta inválida não apaga as festas já carregadas", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", async (route) => {
    if (new URL(route.request().url()).searchParams.has("pagina"))
      await route.fulfill({ json: { total: -1 } });
    else await route.continue();
  });
  await page.goto("/");
  await page.locator(".fim-lista").scrollIntoViewIfNeeded();
  await expect(page.getByRole("alert")).toContainText("carregar mais festas");
  await expect(page.locator(".grelha .resultado")).toHaveCount(12);
});
