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
  await page.getByRole("button", { name: "Ver mais em Feiras", exact: true }).click();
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
  await expect(page.locator(".nome")).toHaveText(["Feira de São Mateus", "Romaria d’Agonia"]);
  await page.getByLabel(/Escolher datas/).click();
  await caixa.getByLabel("Mês completo").selectOption("06");
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("06");
  await caixa.getByText("Aplicar datas").click();
  await expect(page.locator(".nome")).toHaveText(["Santo António", "São João do Porto"]);
  await page.getByLabel(/Escolher datas/).click();
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("06");
  await caixa.getByLabel("Até").fill("2026-06-15");
  await expect(caixa.getByLabel("Mês completo")).toHaveValue("");
});

test("falha temporária, nova tentativa e pesquisa vazia", async ({ page }) => {
  await page.route("**/edicoes/pesquisa/**", (route) => route.abort(), { times: 1 });
  await page.goto("/?q=inexistente");
  await expect(page.getByRole("alert")).toContainText("Não foi possível contactar o servidor.");
  await page.getByText("Tentar novamente").click();
  await expect(page.getByRole("status")).toContainText("Não encontrámos festas");
  await page.getByRole("button", { name: "Ver todas", exact: true }).click();
  await expect(page.locator(".resultado")).toHaveCount(12);
});

test("respostas ilegíveis mostram um erro em português e preservam a pesquisa", async ({
  page,
}) => {
  const respostas = ["<html>", "null", '{"total":-1}'];
  await page.route(
    "**/edicoes/pesquisa/**",
    (route) => route.fulfill({ contentType: "application/json", body: respostas.shift() }),
    { times: 3 },
  );
  await page.goto("/?q=Porto");
  const aviso = page.getByRole("alert");
  await expect(aviso).toContainText("Não foi possível ler a resposta do servidor.");
  for (let i = 0; i < 2; i++) {
    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/edicoes/pesquisa/")),
      page.getByText("Tentar novamente").click(),
    ]);
    await expect(aviso).toContainText("Não foi possível ler o calendário.");
  }
  await page.getByText("Tentar novamente").click();
  await expect(page.locator(".nome")).toHaveText("São João do Porto");
  await expect(page.getByRole("searchbox")).toHaveValue("Porto");
});

test("favoritos locais e da conta ficam separados, com sessão e CSRF reais", async ({ page }) => {
  const nome = "favoritos" + Date.now();
  await page.goto("/");
  await page
    .locator(".grelha")
    .getByLabel(/Guardar nos favoritos.*Agonia/)
    .click();
  await page.reload();
  await expect(page.locator(".grelha").getByLabel(/Retirar dos favoritos.*Agonia/)).toBeVisible();
  await page.getByLabel("Entrar").click();
  const conta = page.getByRole("dialog");
  await conta.getByText("Criar uma conta").click();
  await conta.getByLabel("Nome público nas avaliações").fill(nome);
  await conta.getByLabel("Nome de utilizador").fill(nome);
  await conta.getByLabel("Palavra-passe").fill("ContaTeste!72x");
  await conta.getByText("Criar conta", { exact: true }).click();
  await expect(page.locator(".grelha").getByLabel(/Guardar nos favoritos.*Agonia/)).toBeVisible();
  await page
    .locator(".grelha")
    .getByLabel(/Guardar nos favoritos.*Santo António/)
    .click();
  await expect(
    page.locator(".grelha").getByLabel(/Retirar dos favoritos.*Santo António/),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Favoritos", exact: true }).click();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
  await page.getByLabel(nome, { exact: true }).click();
  await page.getByText("Sair", { exact: true }).click();
  await expect(page.locator(".nome")).toHaveText(["Romaria d’Agonia"]);
});

test("mapa agrupa festas próximas e amplia a área escolhida", async ({ page }) => {
  const niveis: number[] = [];
  await page.route("https://tile.openstreetmap.org/**", (route) => {
    niveis.push(Number(new URL(route.request().url()).pathname.split("/")[1]));
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  await expect(page.locator(".locais button")).toHaveCount(14);
  // O grupo do Norte reúne localidades distintas. No Funchal, duas
  // edições partilham as coordenadas e o mapa separa os marcadores.
  const grupo = page.locator(".grupo").filter({ hasText: /^8 festas$/ });
  await expect(grupo).toBeVisible();
  await expect(page.locator(".locais [role=alert]")).toBeVisible();
  const inicial = Math.max(...niveis);
  await grupo.click();
  await expect.poll(() => Math.max(...niveis)).toBeGreaterThan(inicial);
});

test("o mapa distingue edições no mesmo local e permite abrir a de 2027", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
  await page.goto("/?q=funchal");
  await page.getByText("Ver no mapa").click();
  await expect(page.locator(".locais button")).toHaveCount(2);
  await page.locator(".grupo").click();
  await expect(page.getByTitle("Festa da Flor 2026")).toBeVisible();
  await page.getByTitle("Festa da Flor 2027").click();
  await expect(page.locator(".edicao")).toContainText("2027");
  await expect(page.locator(".edicao h1")).toHaveText("Festa da Flor");
});

test("mapa acompanha a lista e abre a ficha mesmo sem mosaicos", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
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
      colunas: getComputedStyle(document.querySelector(".grelha")!).gridTemplateColumns.split(" ")
        .length,
      cortes: [...document.querySelectorAll(".titulo-colecao button, .ver-mapa, .nome")]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent),
      flor: getComputedStyle(document.querySelector(".flor")!).objectPosition,
    }));
    expect(medidas.largura).toBe(largura);
    expect(medidas.colunas).toBe(largura > 1060 ? 4 : largura > 800 ? 3 : largura > 620 ? 2 : 1);
    expect(medidas.cortes).toEqual([]);
    expect(medidas.flor).toBe("50% 18%");
    await expect(page.getByRole("group", { name: "Categorias" })).toHaveCount(0);
    await expect(page.locator(".colecoes section")).toHaveCount(5);
    for (const linha of await page.locator(".amostras").all()) {
      const visiveis = await linha.locator(".amostra:visible").count();
      expect(visiveis).toBeGreaterThan(0);
      expect(visiveis).toBeLessThanOrEqual(largura <= 720 ? 2 : largura <= 980 ? 3 : 4);
    }
    if (largura <= 980) {
      await page.getByText("Filtros", { exact: true }).click();
      await page
        .getByRole("combobox", { name: "Categoria", exact: true })
        .selectOption("Festivais");
      await page.getByText("Aplicar filtros").click();
    } else {
      await page.getByRole("button", { name: "Ver mais em Festivais" }).click();
    }
    await expect(page.getByLabel("Remover Festivais")).toBeVisible();
    await expect(page.locator(".nome")).toHaveText(["Paredes de Coura"]);
    await page.getByText("Filtros", { exact: true }).click();
    await expect(page.getByRole("dialog")).toBeInViewport();
  });
}
