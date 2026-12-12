import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Adresă de e-mail").fill(email);
  await page.getByLabel("Parolă").fill(PASSWORD);
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  await page.waitForURL(/\/talent$/);
}

test("after login everyone starts on Descoperă; Postări holds the feed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "client@rise.demo");
  await expect(page).toHaveURL(/\/talent$/);
  await expect(page.getByRole("heading", { name: "Descoperă artiști" })).toBeVisible();
  await page.getByRole("navigation", { name: "Navigare principală" }).getByRole("link", { name: "Postări" }).click();
  await page.waitForURL(/\/app\/posts$/);
  await expect(page.getByText("Ce cauți astăzi?")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Pentru tine" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
});

test("guest header search runs automatic smart matching without an extra click", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const box = page.getByRole("banner").getByRole("textbox", { name: "Caută" });
  await box.fill("Fotograf de nuntă în Cluj sub 5.000 lei");
  await box.press("Enter");
  await page.waitForURL(/\/search\?q=/);
  await expect(page.getByText("Potriviri inteligente")).toBeVisible();
  await expect(page.getByText(/Potrivire automată după categorie/)).toBeVisible();
});

test("signed-in search shows smart matches and keyword sections", async ({ page }) => {
  await login(page, "client@rise.demo");
  await page.goto("/search?q=DJ%20pentru%20petrecere%20corporate%20în%20București");
  await expect(page.getByText("Potriviri inteligente")).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
});

test("profile editor: AI fills the bio field without saving", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/profile");
  const bio = page.locator("#bio");
  const before = await bio.inputValue();
  await page.getByRole("button", { name: /cu AI$/ }).filter({ hasText: /biografia|Îmbunătățește/ }).click();
  await page.getByRole("button", { name: "Generează", exact: true }).click();
  await expect(bio).not.toHaveValue(before);
  await expect(bio).not.toHaveValue("");
});

test("feed composer: Scrie cu AI drafts the post body", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/posts");
  await page.getByRole("button", { name: "Scrie cu AI" }).first().click();
  await page.getByLabel("Despre ce vrei să postezi?").fill("Concert acustic vineri seara la Cluj, cu piese noi");
  await page.getByRole("button", { name: "Generează", exact: true }).click();
  await expect(page.getByLabel("Text", { exact: true })).not.toHaveValue("");
});

test("organization workspace links back to the platform", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, "org@rise.demo");
  await page.getByRole("button", { name: "Eu" }).click();
  await page.getByRole("menuitem", { name: /Sunetul Verii/ }).click();
  await page.waitForURL(/\/app\/organizations\/[^/]+$/);
  await expect(page.getByText("Acțiuni rapide")).toBeVisible();
  await page.getByRole("link", { name: "Înapoi la RISE" }).click();
  await page.waitForURL(/\/talent$/);
  await expect(page.getByRole("heading", { name: "Descoperă artiști" })).toBeVisible();
});
