import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Adresă de e-mail").fill(email);
  await page.getByLabel("Parolă").fill(PASSWORD);
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  await page.waitForURL(/\/talent$/);
}

test("guest can browse public pages in Romanian", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Talentul merită o scenă");
  await page.goto("/talent?category=photography");
  await expect(page.getByRole("heading", { name: "Descoperă artiști" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
  await page.goto("/opportunities");
  await expect(page.getByRole("heading", { name: "Oportunități" })).toBeVisible();
});

test("registration → onboarding → talent activation", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.ro`;
  await page.goto("/register");
  await page.getByLabel("Nume complet").fill("Test Artist E2E");
  await page.getByLabel("Adresă de e-mail").fill(email);
  await page.getByLabel("Parolă").fill("parola-sigura-123");
  await page.getByText("Confirm că am cel puțin 18 ani").click();
  await page.getByRole("button", { name: "Creează contul" }).click();
  await page.waitForURL(/\/app\/onboarding/);
  await page.getByRole("button", { name: "Îmi promovez munca artistică" }).click();
  await page.getByRole("button", { name: "Continuă" }).click();
  // Step 2: interests → instant follow suggestions.
  await page.getByRole("button", { name: "Muzică și interpretare" }).click();
  await expect(page.getByText("Artiști pe care i-ai putea urmări")).toBeVisible();
  await page.getByRole("button", { name: "Gata, mergi la feed" }).click();
  // Everyone lands on the content feed; the welcome card offers the artist setup path.
  await page.waitForURL(/\/app\/posts\?welcome=1/);
  await expect(page.getByText("Bine ai venit pe RISE")).toBeVisible();
  await page.getByRole("link", { name: /Configurează-ți profilul de artist/ }).click();
  await page.waitForURL(/\/app\/talent\/activate/);
  await page.getByRole("button", { name: "Activează gratuit" }).click();
  await page.waitForURL(/\/app\/talent\/profile/);
  await expect(page.getByRole("heading", { name: "Profil profesional" })).toBeVisible();
});

test("talent creates a service", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/services/new");
  const title = `Recital acustic E2E ${Date.now()}`;
  await page.getByLabel("Titlu serviciu").fill(title);
  await page.getByLabel("Descriere").fill("Recital acustic de 60 de minute pentru evenimente private, cu repertoriu adaptat.");
  await page.getByLabel("Preț (lei)").fill("900");
  await page.getByRole("button", { name: "Salvează" }).click();
  await page.waitForURL(/\/app\/talent\/services$/);
  await expect(page.getByText(title)).toBeVisible();
});

test("client sends a booking request to an artist", async ({ page }) => {
  await login(page, "client@rise.demo");
  await page.goto("/talent/andrei-pop");
  await page.getByRole("button", { name: "Trimite o cerere" }).first().click();
  await page.getByLabel("Detalii despre eveniment și cerințe").fill("Aniversare cu 40 de invitați, două seturi acustice de câte 45 de minute.");
  await page.getByLabel("Buget estimativ (lei, opțional)").fill("1200");
  await page.getByRole("button", { name: "Trimite cererea" }).click();
  await page.waitForURL(/\/app\/bookings\/.+/);
  await expect(page.getByText("Cerere trimisă").first()).toBeVisible();
});

test("AI talent search returns real artists (fallback mode without a key)", async ({ page }) => {
  await login(page, "client@rise.demo");
  await page.goto("/talent?ai=1");
  await page.getByLabel("Căutare AI").fill("Fotograf de nuntă în Cluj-Napoca, până la 5.000 lei");
  await page.getByRole("button", { name: "Găsește artiști" }).click();
  await expect(page.getByText("Compatibilitate estimată").first()).toBeVisible({ timeout: 30_000 });
});

test("users cannot access other organizations or bookings by changing URLs", async ({ page, request }) => {
  await login(page, "client@rise.demo");
  const res = await page.goto("/app/organizations/does-not-belong-to-me");
  expect(res?.status()).toBe(404);
  const anon = await request.get("/app", { maxRedirects: 0 });
  expect([307, 308]).toContain(anon.status());
});
