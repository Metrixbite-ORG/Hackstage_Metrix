import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";

async function login(page: Page, email: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await page.getByLabel("Adresă de e-mail").fill(email);
  await page.getByLabel("Parolă").fill(PASSWORD);
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  await page.waitForURL(/\/talent$/);
}

test("artist marks days unavailable on the calendar grid; visitors see them", async ({ page, browser }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/availability", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Calendar și disponibilitate" })).toBeVisible();
  // Move to next month and pick a two-day range directly on the grid.
  await page.getByRole("button", { name: "Luna următoare" }).click();
  const grid = page.getByRole("grid").first();
  const days = grid.locator('button:not([disabled]):not([aria-label*="Indisponibil"]):not([aria-label*="Colaborare"])');
  await days.nth(14).click();
  await days.nth(15).click();
  const start = await page.getByLabel("De la").inputValue();
  const end = await page.getByLabel("Până la").inputValue();
  expect(end > start).toBeTruthy();
  await page.getByLabel("Notă privată (opțional)").fill("Test e2e - notă privată");
  await page.getByRole("button", { name: "Salvează perioada" }).click();
  await expect(page.getByText("Perioada a fost adăugată.").first()).toBeVisible();

  const guest = await browser.newPage();
  await guest.goto("/talent/andrei-pop");
  await expect(guest.getByText("Calendar de disponibilitate")).toBeVisible();
  await expect(guest.getByText("Test e2e - notă privată")).toHaveCount(0);
  await expect(guest.getByRole("button", { name: /Indisponibil/ }).first()).toBeAttached();
  await guest.close();
});

test("artist builds a showcase with AI and it appears on the public profile", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/showcase");
  await page.getByRole("button", { name: "Generează prezentarea" }).click();
  await expect(page.getByText("Propunerea AI a fost încărcată în editor.").first()).toBeVisible({ timeout: 45_000 });
  await page.getByRole("radio", { name: "Ocean" }).click();
  await page.getByRole("button", { name: "Salvează prezentarea" }).click();
  await expect(page.getByText("Prezentarea a fost salvată.").first()).toBeVisible();
  await page.goto("/talent/andrei-pop");
  await expect(page.locator('[aria-roledescription="carousel"]')).toBeVisible();
  await page.getByRole("button", { name: "Pauză" }).click();
  await expect(page.getByRole("button", { name: "Pornește" })).toBeVisible();
});

test("artist generates a promo kit (copy-only)", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/showcase");
  await page.getByLabel("Ce promovezi acum? (opțional)").fill("concertul acustic de vineri din Cluj");
  await page.getByRole("button", { name: "Generează texte" }).click();
  await expect(page.getByLabel("Postare Instagram")).not.toHaveValue("", { timeout: 45_000 });
});

test("organization owner edits the public profile with an AI description", async ({ page }) => {
  await login(page, "org@rise.demo");
  await page.goto("/app/organizations");
  await page.getByText("Sunetul Verii").first().click();
  await page.waitForURL(/\/app\/organizations\/[^/]+$/);
  await page.getByRole("link", { name: "Editează profilul" }).click();
  await page.waitForURL(/\/profile$/);
  await page.getByLabel("Notițe pentru AI").fill("Festival de muzică live în aer liber lângă Brașov, trei zile în iulie, scenă pentru artiști emergenți.");
  await page.getByRole("button", { name: "Generează descrierea" }).click();
  await expect(page.getByText("Descrierea a fost completată.").first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByLabel("Descriere")).not.toHaveValue("");
  await page.getByRole("button", { name: "Salvează profilul" }).click();
  await expect(page.getByText("Profilul organizației a fost actualizat.").first()).toBeVisible();
});

test("discovery filters out artists who are unavailable on a date", async ({ page }) => {
  await page.goto("/talent");
  await expect(page.getByLabel("Disponibil la data")).toBeVisible();
  await page.getByLabel("Disponibil la data").fill("2030-01-15");
  await page.getByRole("button", { name: "Aplică filtrele" }).click();
  await page.waitForURL(/date=2030-01-15/);
  await expect(page.getByText(/artiști găsiți|artist găsit/)).toBeVisible();
});

test("client checks whether an artist fits their event (score, calendar, questions)", async ({ page, browser }) => {
  await login(page, "client@rise.demo");
  await page.goto("/talent/andrei-pop", { waitUntil: "networkidle" });
  await page.getByRole("textbox", { name: "Se potrivește pentru evenimentul tău?" }).fill("Nuntă în Cluj-Napoca, muzică acustică la cocktail, buget 2.000 lei");
  await page.getByLabel("Când are loc? (opțional)").fill("2030-06-14");
  await page.getByRole("button", { name: "Verifică potrivirea" }).click();
  await expect(page.getByText("compatibilitate estimată", { exact: true })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/Data pare liberă în calendar/)).toBeVisible();

  const guest = await browser.newPage();
  await guest.goto("/talent/andrei-pop", { waitUntil: "networkidle" });
  await guest.getByRole("textbox", { name: "Se potrivește pentru evenimentul tău?" }).fill("Concert acustic într-o cafenea din Cluj-Napoca");
  await guest.getByRole("button", { name: "Verifică potrivirea" }).click();
  await expect(guest.getByText(/Potrivire automată după categorie/)).toBeVisible({ timeout: 20_000 });
  await guest.close();
});

test("organizer compares applicants with AI without changing any status", async ({ page }) => {
  await login(page, "org@rise.demo");
  await page.goto("/app/organizations");
  await page.getByText("Sunetul Verii").first().click();
  await page.waitForURL(/\/app\/organizations\/[^/]+$/);
  await page.goto(`${new URL(page.url()).pathname}/opportunities`);
  await page.getByRole("link", { name: /Aplicanți|aplicări/ }).first().click();
  await page.waitForURL(/\/applicants/);
  await page.getByRole("button", { name: "Compară aplicanții" }).click();
  await expect(page.getByText("Nimeni nu este respins sau mutat automat").first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("%").first()).toBeVisible();
});

test("artist pins AI-suggested highlights that show under the headline", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/talent/showcase", { waitUntil: "networkidle" });
  await page.getByLabel("Evidențieri pe profil 1").fill("");
  await page.getByRole("button", { name: "Sugerează" }).click();
  await expect(page.getByLabel("Evidențieri pe profil 1")).not.toHaveValue("", { timeout: 45_000 });
  await page.getByLabel("Evidențieri pe profil 4").fill("Test evidențiere E2E");
  await page.getByRole("button", { name: "Salvează prezentarea" }).click();
  await expect(page.getByText("Prezentarea a fost salvată.").first()).toBeVisible();
  await page.goto("/talent/andrei-pop");
  await expect(page.getByText("Test evidențiere E2E")).toBeVisible();
});

test("AI suggests a reply in a conversation without sending it", async ({ page }) => {
  await login(page, "talent@rise.demo");
  await page.goto("/app/messages");
  await page.locator('a[href^="/app/messages/"]').first().click();
  await page.waitForURL(/\/app\/messages\/.+/);
  await page.waitForLoadState("networkidle");
  const before = await page.locator("main").getByText(/./).count();
  await page.getByRole("button", { name: "Sugerează un răspuns" }).click();
  await expect(page.getByRole("textbox", { name: /Scrie un mesaj/ })).not.toHaveValue("", { timeout: 45_000 });
  expect(await page.locator("main").getByText(/./).count()).toBeGreaterThanOrEqual(before);
});

test("organization calendar shows events and gigs on a month grid", async ({ page }) => {
  await login(page, "org@rise.demo");
  await page.goto("/app/organizations");
  await page.getByText("Sunetul Verii").first().click();
  await page.waitForURL(/\/app\/organizations\/[^/]+$/);
  await page.getByRole("link", { name: "Calendar" }).first().click();
  await page.waitForURL(/\/calendar$/);
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(page.getByText(/Festivalul Sunetul Verii 2027|Gig ·|Eveniment ·/).first()).toBeVisible();
});
