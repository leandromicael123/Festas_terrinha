import { expect, test } from "@playwright/test";

test("cartaz com artistas, fontes e datas confirmadas de 2027", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("searchbox").fill("augusto canario");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.locator(".nome")).toHaveText("Romaria d’Agonia");
  await page.locator(".resultado").click();
  const programa = page.getByRole("region", { name: "Cartaz" });
  await expect(programa.getByRole("listitem")).toHaveCount(3);
  await programa.getByText("Ver os 7 horários").click();
  await expect(programa.getByRole("listitem").filter({ hasText: "Augusto Canário" })).toContainText(
    "22:00",
  );
  await expect(programa.getByRole("link")).toHaveAttribute(
    "href",
    "https://festasdagonia.com/programa/",
  );
  await programa.getByText("Ver menos").click();
  await expect(programa.getByRole("listitem")).toHaveCount(3);
  await page.goto("/");
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await page.getByLabel("Ano", { exact: true }).selectOption("2027");
  await page.getByText("Aplicar filtros").click();
  await expect(page.locator(".nome")).toHaveText(["Festa da Flor", "Festival da Sardinha"]);
  await page.locator(".resultado").first().click();
  await expect(page.getByText("Preço por confirmar")).toBeVisible();
  await page.getByLabel("Escolher edição").selectOption({ label: "2026" });
  await expect(page.locator(".edicao aside")).toContainText("2026");
});

test("imagens responsivas e alternativa quando falha uma miniatura", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/festas/mini/agonia-*.webp", (r) => r.abort());
  await page.goto("/");
  await page.locator(".grelha .resultado").filter({ hasText: "Agonia" }).scrollIntoViewIfNeeded();
  const imagens = page.locator(".grelha img");
  await expect
    .poll(() =>
      page
        .locator(".grelha .agonia")
        .evaluate(
          (el: HTMLImageElement) =>
            el.naturalWidth > 0 && el.currentSrc.endsWith("/festas/agonia.webp"),
        ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      imagens
        .nth(1)
        .evaluate(
          (el: HTMLImageElement) => el.naturalWidth > 0 && el.currentSrc.includes("/festas/mini/"),
        ),
    )
    .toBe(true);
  await expect(page.locator("body")).not.toContainText(/demonstração|exemplos fictícios/i);
});

for (const [width, height] of [
  [390, 844],
  [1366, 768],
]) {
  test(
    "ano atualiza os concelhos no painel e deixa a entrada acessível a " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/?ano=2027");
      await expect(page.locator(".resultado")).toHaveCount(2);
      await page.getByRole("button", { name: "Filtros", exact: true }).click();
      const painel = page.getByRole("dialog");
      const concelho = painel.getByRole("combobox", { name: "Concelho", exact: true });
      const ano = painel.getByRole("combobox", { name: "Ano", exact: true });
      await expect(concelho.locator("option")).toHaveText([
        "Todos os concelhos",
        "Funchal",
        "Portimão",
      ]);
      await ano.selectOption("2026");
      await concelho.selectOption("Porto");
      await ano.selectOption("2027");
      await expect(concelho).toHaveValue("");
      await expect(concelho.locator("option")).toHaveCount(3);
      await expect(painel.getByLabel("Paga")).toBeInViewport({ ratio: 1 });
      await painel.getByLabel("Paga").check({ trial: true });
      await concelho.selectOption("Funchal");
      await painel.getByText("Aplicar filtros").click();
      await expect(page.locator(".nome")).toHaveText("Festa da Flor");
    },
  );

  test("normalizar página, fechar filtros e voltar ao teclado a " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/?q=Porto&pagina=2");
    await expect(page.locator(".nome")).toHaveText("São João do Porto");
    await expect(page).toHaveURL(/\?q=Porto$/);
    const filtros = page.getByRole("button", { name: "Filtros", exact: true });
    await filtros.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(filtros).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Ordenar por")).toBeFocused();
    await filtros.click();
    await page.getByText("Aplicar filtros").click();
    await expect(filtros).toBeFocused();
    await page.goto("/?q=inexistente&pagina=300");
    await expect(page.getByText("Não encontrámos festas")).toBeVisible();
    await expect(page).toHaveURL(/\?q=inexistente$/);
  });

  test("salto após chegada das opiniões a " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    let concluir!: () => void;
    const aguardar = new Promise<void>((resolve) => {
      concluir = resolve;
    });
    await page.route("**/avaliacoes/**", async (route) => {
      const resposta = await route.fetch();
      const lista = await resposta.json();
      await aguardar;
      await route.fulfill({
        response: resposta,
        json: {
          ...lista,
          avaliacoes: Array.from({ length: 6 }, (_, i) => ({ ...lista.avaliacoes[0], id: i + 1 })),
        },
      });
    });
    await page.goto("/?q=lisboa");
    await page.locator(".ver-opinioes").click();
    await expect(page.getByText("A carregar avaliações…")).toBeVisible();
    concluir();
    await expect(page.locator(".opinioes article")).toHaveCount(6);
    await expect
      .poll(() => page.locator("#avaliacoes").evaluate((e) => e.getBoundingClientRect().top))
      .toBeLessThan(30);
  });
}
