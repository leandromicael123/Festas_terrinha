import { test, expect, type Page } from "@playwright/test";

async function entrar(page: Page, nome: string) {
  await page.getByLabel("Entrar", { exact: true }).click();
  const janela = page.getByRole("dialog");
  await janela.getByLabel("Nome de utilizador").fill(nome);
  await janela.getByLabel("Palavra-passe").fill("so-para-teste");
  await janela.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(janela).toHaveCount(0);
}

test("galeria, ligação permanente e denúncia a partir da edição", async ({ page }) => {
  await page.goto("/?q=porto");
  await page.locator(".resultado").click();
  await expect(page).toHaveURL(/edicoes\/\d+$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("São João do Porto");
  await expect(page.getByText("Como chegar")).toHaveAttribute("href", /travelmode=transit/);
  await page.getByLabel("Abrir fotografia 1").click();
  await page.getByLabel("Fotografia seguinte").click();
  await expect(page.getByRole("dialog")).toContainText("2 / 3");
  await page.keyboard.press("Escape");
  await page.goto("/?q=lisboa");
  await page.locator(".resultado").click();
  await entrar(page, "visitante");
  await page.getByText("Denunciar", { exact: true }).first().click();
  await page.getByLabel("Motivo da denúncia").fill("Esta opinião contém um erro.");
  await page.getByText("Enviar denúncia").click();
  await expect(page.getByText("Denúncia enviada para análise")).toBeVisible();
});

test("organizador cria, edita e associa outra edição sem a publicar", async ({ page }) => {
  await page.goto("/");
  await entrar(page, "organizador_teste");
  await page.getByLabel("organizador_teste").click();
  await page.getByText("Área do organizador").click();
  await page.getByText("Criar festa").click();
  const editor = page.getByRole("dialog");
  for (const [nome, valor] of Object.entries({
    nome: "Festa do Jardim",
    localidade: "Lagos",
    concelho: "Lagos",
    distrito: "Faro",
    data_inicio: "2026-07-14",
    data_fim: "2026-07-15",
    recinto: "Jardim da vila",
    latitude: "37.12",
    longitude: "-8.67",
    preco: "0",
  }))
    await editor.locator('[name="' + nome + '"]').fill(valor);
  await editor.getByText("Enviar para aprovação").click();
  await expect(page.getByText("A aguardar aprovação")).toBeVisible();
  await page.getByText("Editar edição").click();
  await editor.getByLabel("Recinto").fill("Largo da vila");
  await editor.getByText("Enviar para aprovação").click();
  await expect(editor).toHaveCount(0);
  await page.getByText("Criar edição de outro ano").click();
  await expect(editor.getByLabel("Recinto")).toHaveValue("Largo da vila");
  await editor.getByLabel("Início").fill("2026-07-14");
  await editor.getByLabel("Fim").fill("2026-07-15");
  await editor.getByText("Enviar para aprovação").click();
  await expect(editor.getByRole("alert")).toHaveText("Já existe uma edição nesse ano.");
  await expect(editor.getByLabel("Recinto")).toHaveValue("Largo da vila");
  await editor.getByLabel("Início").fill("2027-07-14");
  await editor.getByLabel("Fim").fill("2027-07-15");
  await editor.getByText("Enviar para aprovação").click();
  const escolha = page.getByLabel("Escolher edição");
  await expect(escolha.locator("option")).toHaveText([
    "Festa do Jardim · 2026",
    "Festa do Jardim · 2027",
  ]);
  await expect(page.locator(".evento-org h2")).toHaveText("Festa do Jardim 2027");
  await expect(page.getByText("A aguardar aprovação")).toBeVisible();
  await escolha.selectOption({ label: "Festa do Jardim · 2026" });
  await expect(page.locator(".evento-org h2")).toHaveText("Festa do Jardim 2026");
  await expect(page.getByText("A aguardar aprovação")).toBeVisible();
  await page.goto("/?q=Jardim");
  await expect(page.getByText("Não encontrámos festas")).toBeVisible();
});

test("hoje e localização usam a mesma lista de edições visíveis", async ({ page, context }) => {
  await page.clock.setFixedTime(new Date("2026-06-13T10:00:00Z"));
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 38.721, longitude: -9.14 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Até 50 km" })).toBeVisible();
  await page.getByText("Filtros", { exact: true }).click();
  await page.getByText("Hoje", { exact: true }).click();
  await page.getByText("Na minha área").click();
  await expect(page.getByRole("combobox", { name: "Concelho", exact: true })).toHaveValue("Lisboa");
  await page.getByLabel("Avaliação mínima").selectOption("4");
  await page.getByText("Aplicar filtros").click();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
  await page.getByText("Ver no mapa").click();
  await expect(page.locator(".locais button")).toHaveCount(1);
  await expect(page.locator(".locais button")).toContainText("Santo António");
  await page.getByRole("button", { name: "Calendário", exact: true }).click();
  await expect(page.locator(".agenda-lista button")).toHaveCount(1);
  await expect(page.locator(".agenda-lista button")).toContainText("Santo António");
  await page.getByRole("button", { name: "Ver lista", exact: true }).click();
  await page.getByLabel("Remover 4 estrelas ou mais").click();
  await expect(page.locator(".nome")).toHaveText(["Santo António"]);
  await page.getByLabel("Remover Lisboa").click();
  await expect(page).not.toHaveURL(/concelho|distrito/);
  await expect(page).toHaveURL(/inicio=2026-06-13/);
});
