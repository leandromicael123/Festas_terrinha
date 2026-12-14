import { expect, test } from "@playwright/test";
import { datas, inicial, lerFiltros, parametros } from "../src/pesquisa";

test("datas civis, mudança de mês e endereço da pesquisa", () => {
  expect(datas("2026-06-12", "2026-06-12")).toBe("12 jun");
  expect(datas("2026-06-12", "2026-06-13")).toBe("12 e 13 jun");
  expect(datas("2026-07-24", "2026-08-03")).toBe("24 jul a 3 ago");
  const criterios = { ...inicial, q: "Óbidos", categoria: "Feiras", favoritos: "1" };
  expect(lerFiltros(parametros(criterios))).toEqual(criterios);
  expect(parametros(criterios, [])).toContain("ids=0");
});

test("pesquisa sem acentos, detalhe e histórico", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("sao joao");
  await page.getByRole("button", { name: "Pesquisar" }).click();
  await expect(page.locator(".resultado")).toHaveCount(1);
  await page.locator(".resultado").click();
  const ficha = page.locator(".edicao");
  await expect(ficha).toContainText("23 e 24 jun de 2026");
  await expect(ficha.getByText("Consultar programa")).toHaveAttribute("href", /^https:/);
  await page.getByText("Voltar à pesquisa").click();
  await expect(ficha).toHaveCount(0);
  await page.goBack();
  await expect(page.locator(".resultado")).toHaveCount(12);
  await expect(page.getByRole("searchbox")).toHaveValue("");
});

test("combina distrito, entrada e categoria, retira um filtro e ordena", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Feiras", exact: true }).click();
  await expect(page.locator(".resultado")).toHaveCount(3);
  await page.getByText("Filtros", { exact: true }).click();
  await page.getByLabel("Distrito ou região autónoma").selectOption("Leiria");
  await page.getByLabel("Paga").check();
  await page.getByText("Aplicar filtros").click();
  await expect(page.locator(".resultado")).toHaveText(/Mercado Medieval/);
  await page.getByRole("button", { name: "Remover Leiria" }).click();
  await page.getByLabel("Ordenar por").selectOption("preco");
  await expect(page.locator(".nome")).toHaveText(["Viagem Medieval", "Mercado Medieval"]);
  await page.reload();
  await expect(page.locator(".resultado")).toHaveCount(2);
});

test("intervalo invertido, último dia incluído e mês completo", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Escolher datas/).click();
  const caixa = page.getByRole("dialog");
  await caixa.getByLabel("De", { exact: true }).fill("2026-08-23");
  await caixa.getByLabel("Até").fill("2026-08-22");
  await expect(caixa.getByText("Aplicar datas")).toBeDisabled();
  await caixa.getByLabel("Até").fill("2026-08-23");
  await caixa.getByText("Aplicar datas").click();
  await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia", "Feira de São Mateus"]);
  await page.getByLabel(/Escolher datas/).click();
  await caixa.getByLabel("Mês completo").selectOption("06");
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("06");
  await caixa.getByText("Aplicar datas").click();
  await expect(page.locator(".nome")).toHaveText(["São João do Porto", "Santo António"]);
  await page.getByLabel(/Escolher datas/).click();
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("06");
  await caixa.getByLabel("Até").fill("2026-06-15");
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("");
});

test("falha temporária, nova tentativa e pesquisa vazia", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", route => route.abort(), { times: 1 });
  await page.goto("/?q=inexistente");
  await page.getByText("Tentar novamente").click();
  await expect(page.getByRole("status")).toContainText("Não encontrámos festas");
  await page.getByRole("button", { name: "Ver todas", exact: true }).click();
  await expect(page.locator(".resultado")).toHaveCount(12);
});

test("favoritos locais e da conta ficam separados, com sessão e CSRF reais", async ({ page }) => {
  await page.goto("/");
  await page.locator(".grelha").getByLabel(/Guardar nos favoritos.*Agonia/).click();
  await page.reload();
  await expect(page.locator(".grelha").getByLabel(/Retirar dos favoritos.*Agonia/)).toBeVisible();
  await page.getByLabel("Entrar").click();
  await page.getByLabel("Nome de utilizador").fill("visitante");
  await page.getByLabel("Palavra-passe").fill("so-para-teste");
  await page.getByRole("dialog").getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator(".grelha").getByLabel(/Guardar nos favoritos.*Agonia/)).toBeVisible();
  await page.locator(".grelha").getByLabel(/Guardar nos favoritos.*Santo António/).click();
  await expect(page.locator(".grelha").getByLabel(/Retirar dos favoritos.*Santo António/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Favoritos", exact: true }).click();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
  await page.getByLabel("visitante").click();
  await page.getByText("Sair", { exact: true }).click();
  await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia"]);
});

test("mapa agrupa festas próximas e amplia a área escolhida", async ({ page }) => {
  const niveis: number[] = [];
  await page.route("https://tile.openstreetmap.org/**", route => {
    niveis.push(Number(new URL(route.request().url()).pathname.split("/")[1]));
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  await expect(page.locator(".locais button")).toHaveCount(12);
  const grupo = page.locator(".grupo").first();
  await expect(grupo).toBeVisible();
  await expect(page.locator(".locais [role=alert]")).toBeVisible();
  const inicial = Math.max(...niveis);
  await grupo.click();
  await expect.poll(() => Math.max(...niveis)).toBeGreaterThan(inicial);
});

test("mapa acompanha a lista e abre a ficha mesmo sem mosaicos", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", route => route.abort());
  await page.goto("/?q=lisboa");
  await page.getByText("Ver no mapa").click();
  await expect(page.locator(".marcador")).toHaveCount(1);
  await page.locator(".locais button").click();
  await expect(page.locator(".edicao")).toContainText("Avenida da Liberdade");
  await page.getByText("Voltar à pesquisa").click();
  await page.getByText("Ver lista").click();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
});

for (const largura of [320, 390, 412, 600, 768, 980, 981, 1024, 1536]) {
  test("grelha e alvos de toque a " + largura + " px", async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await page.goto("/");
    await expect(page.locator(".resultado")).toHaveCount(12);
    await page.evaluate(() => document.fonts.ready);
    const medidas = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      colunas: getComputedStyle(document.querySelector(".grelha")!).gridTemplateColumns.split(" ").length,
      cortes: [...document.querySelectorAll(".categorias button, .ver-mapa, .nome")].filter(
        e => e.scrollWidth > e.clientWidth + 1
      ).map(e => e.textContent),
      flor: getComputedStyle(document.querySelector(".flor")!).objectPosition,
    }));
    expect(medidas.largura).toBe(largura);
    expect(medidas.colunas).toBe(largura > 1060 ? 4 : largura > 800 ? 3 : largura > 620 ? 2 : 1);
    expect(medidas.cortes).toEqual([]);
    expect(medidas.flor).toBe("50% 18%");
    const categorias = page.getByRole("group", { name: "Categorias" });
    if (largura <= 980) {
      await expect(categorias).toBeHidden();
      await page.getByText("Filtros", { exact: true }).click();
      await page.getByRole("combobox", { name: "Categoria", exact: true }).selectOption("Festivais");
      await page.getByText("Aplicar filtros").click();
      await expect(page.getByLabel("Remover Festivais")).toBeVisible();
    } else {
      await expect(categorias).toBeVisible();
      const linha = await categorias.getByRole("button").evaluateAll(botoes =>
        botoes.map(b => b.getBoundingClientRect().top)
      );
      expect(new Set(linha).size).toBe(1);
      await page.getByRole("button", { name: "Festivais", exact: true }).click();
    }
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    await page.getByText("Filtros", { exact: true }).click();
    await expect(page.getByRole("dialog")).toBeInViewport();
  });
}
