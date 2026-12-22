/* Celular de 375 px, com toque: cadastro completo, lista de doadores e página 404, sem rolagem lateral (#33) */
const { test, expect } = require("@playwright/test");
const { default: AxeBuilder } = require("@axe-core/playwright");

test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

/* axe sem violações (WCAG 2.1 A e AA) e página da largura da tela */
async function confereTela(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  const largura = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(largura).toEqual([375, 375]);
}

/* Um envio só: o servidor aceita 5 por minuto, e fluxo.e2e.js já usa 3 */
test("no celular, entra na lista pelo toque, sem rolagem lateral", async ({ page }) => {
  const id = Date.now().toString(36);
  /* Primeiro nome sem espaço e comprido (o campo aceita 80 letras): na lista, ele precisa quebrar a linha */
  const primeiroNome = `${"Mariaaparecida".repeat(4)}${id}`;

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A sua doação importa" })).toBeVisible();
  await confereTela(page);

  await page.locator("#toggle-form").tap();
  await page.getByLabel("Nome completo", { exact: true }).fill(`${primeiroNome} Exemplo`);
  await page.getByLabel("E-mail", { exact: true }).fill(`celular.${id}@empresa.test`);
  await page.getByLabel("Tipo sanguíneo", { exact: true }).selectOption("AB-");
  const enviar = page.locator("#cadastro").getByRole("button", { name: "Quero ajudar" });
  await enviar.tap();
  await expect(page.locator("#erro-consent")).toHaveText(/autorize o uso dos seus dados/);
  await confereTela(page);

  await page.locator("#consent").check();
  await enviar.tap();
  await expect(page).toHaveURL(/\?status=ok#doadores$/);
  await expect(page.getByRole("status")).toContainText("Cadastro feito");
  const doador = page.locator("ul.donors li", { hasText: `${primeiroNome} E.` });
  await expect(doador).toBeVisible();
  await confereTela(page);
  /* O nome fica dentro da própria coluna, sem passar por cima do vizinho */
  expect(await doador.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test("no celular, a página 404 cabe na tela", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { level: 1, name: "Página não encontrada (404)" })).toBeVisible();
  await confereTela(page);
});
/* Fim de celular.e2e.js */
