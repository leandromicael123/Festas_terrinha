import { test, expect } from "@playwright/test";

test("Um único pedido de sessão serve a lista e a ficha, mesmo após falha do registo de cliques", async ({
  page,
}) => {
  let sessoes = 0;
  page.on("request", (pedido) => {
    if (new URL(pedido.url()).pathname === "/api/contas/sessao/") sessoes++;
  });
  await page.route("**/clique/", (rota) => rota.abort());
  await page.goto("/?q=Porto&ano=2026");
  const guardar = page.getByLabel(/Guardar nos favoritos.*São João do Porto/);
  await guardar.click();
  await page.locator(".resultado").click();
  await expect(page.locator(".edicao h1")).toHaveText("São João do Porto");
  await page
    .getByLabel(/Retirar dos favoritos.*São João do Porto/)
    .first()
    .click();
  await page.goBack();
  await expect(guardar).toHaveAttribute("aria-pressed", "false");
  expect(sessoes).toBe(1);
});

test("A mesma rota fornece favoritos compactos e detalhados e rejeita opções inválidas", async ({
  request,
}) => {
  const sessao = "/api/contas/sessao/";
  const url = "/api/contas/favoritos/";
  const { csrfToken } = await (await request.get(sessao)).json();
  const registo = await request.post("/api/contas/registo/", {
    data: {
      username: "contrato_favoritos",
      nome: "Conta de testes",
      password: "Festas-Testes-8475",
    },
    headers: { "X-CSRFToken": csrfToken },
  });
  expect(registo.ok()).toBeTruthy();
  const token = (await registo.json()).csrfToken;
  const pesquisa = await request.get("/api/catalogo/edicoes/pesquisa/?ano=2026");
  const { id } = (await pesquisa.json()).resultados[0];
  const headers = { "X-CSRFToken": token };
  expect((await request.put(url + id + "/", { headers })).ok()).toBeTruthy();
  expect(await (await request.get(url)).json()).toEqual([id]);
  expect(await (await request.get(url + "?detalhes=1")).json()).toMatchObject([{ edicao: id }]);
  expect((await request.get(url + "?detalhes=2")).status()).toBe(400);
  expect((await request.delete(url + id + "/", { headers })).ok()).toBeTruthy();
  expect(await (await request.get(url)).json()).toEqual([]);
});
