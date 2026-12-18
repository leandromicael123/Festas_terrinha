import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test("destaques, ficha e filtros a " + width + " px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const faixa = page.getByRole("region", { name: "Próximas festas" });
    const items = faixa.getByRole("listitem");
    await expect(items).toHaveCount(8);
    await expect(items.nth(width > 620 ? 3 : 0)).toBeInViewport({ ratio: 0.99 });
    if (width <= 620) await expect(items.nth(1)).not.toBeInViewport();
    await faixa.getByLabel("Mais destaques").click();
    await expect(items.first()).not.toBeInViewport();
    if (width <= 620) await expect(faixa.locator(".posicao")).toHaveText("2 / 8");
    await faixa.getByLabel("Destaques anteriores").click();
    await expect(items.first()).toBeInViewport({ ratio: 0.99 });
    await items.filter({ hasText: "Santo António" }).locator(".chamada").click();
    await page.getByLabel("Ver avaliações").click();
    await expect(page.getByRole("article").first()).toBeVisible();
    await page.getByText("Voltar à pesquisa").click();
    await page.getByRole("searchbox").fill("Porto");
    await page.getByLabel("Pesquisar", { exact: true }).click();
    await expect(faixa).toHaveCount(0);
    await expect(page.locator(".resultado")).toHaveCount(1);
  });
}

test("falha e recuperação da leitura das avaliações", async ({ page }) => {
  await page.route("**/avaliacoes/**", (r) => r.abort(), { times: 1 });
  await page.goto("/");
  await page.getByLabel(/Avaliações em destaque de Santo António/).click();
  const dialogo = page.locator(".opinioes");
  await expect(dialogo.getByRole("alert")).toContainText("carregar as avaliações");
  await dialogo.getByText("Tentar novamente").click();
  await expect(dialogo.getByRole("article").first()).toContainText("Opinião da conta de teste");
});

test("só a opinião publicada fica visível até à remoção", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?q=agonia");
  const abrir = page.getByLabel(/Avaliações de Romaria/);
  const ficha = page.locator(".opinioes");
  const conta = page.getByRole("dialog");
  await expect(abrir).toContainText("Avaliar");
  await abrir.click();
  await expect(ficha.getByText("Sem avaliações")).toBeVisible();
  await expect(ficha.getByRole("article")).toHaveCount(0);
  await ficha.getByText("Entrar para avaliar").click();
  await conta.getByText("Criar uma conta").click();
  await conta.getByLabel("Nome público nas avaliações").fill("Alice");
  await conta.getByLabel("Nome de utilizador").fill("avaliador" + Date.now());
  await conta.getByLabel("Palavra-passe").fill("ContaTeste!72x");
  await conta.getByText("Criar conta", { exact: true }).click();
  await ficha.getByText("Avaliar festa").click();
  await expect(ficha.getByText("Publicar avaliação")).toBeDisabled();
  await ficha.getByLabel("3 estrelas").check();
  await ficha.getByRole("combobox", { name: "Música" }).selectOption("4");
  await ficha.getByLabel(/Comentário/).fill("O desfile foi memorável.");
  await page.route("**/avaliacoes/", (route) => route.abort(), { times: 1 });
  await ficha.getByText("Publicar avaliação").click();
  await expect(ficha.getByRole("alert")).toBeVisible();
  await expect(ficha.getByLabel(/Comentário/)).toHaveValue("O desfile foi memorável.");
  await ficha.getByText("Publicar avaliação").click();
  await expect(ficha.getByRole("article")).toHaveCount(1);
  await expect(ficha.getByRole("article")).toContainText("O desfile foi memorável");
  await expect(ficha.getByRole("article")).toContainText("Música4/5");
  await expect(ficha).not.toContainText("Demonstração");
  await expect(ficha.locator(".linha-nota")).toContainText("4,0 em 5");
  await page.reload();
  await ficha.getByText("Editar avaliação").click();
  await expect(ficha.getByLabel("3 estrelas")).toBeChecked();
  await ficha.getByLabel("5 estrelas").check();
  await ficha.getByText("Guardar alterações").click();
  await expect(ficha.locator(".linha-nota")).toContainText("4,0 em 5");
  await ficha.getByText("Remover", { exact: true }).click();
  await ficha.getByText("Confirmar remoção").click();
  await expect(ficha.getByText("Sem avaliações")).toBeVisible();
  await expect(ficha).not.toContainText(/demonstração|fictícios/i);
  await expect(ficha.getByRole("article")).toHaveCount(0);
});
