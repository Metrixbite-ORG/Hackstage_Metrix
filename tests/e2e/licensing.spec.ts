import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";
const IMAGE = path.resolve("public/demo/concert/concert-02.webp");
const CATEGORIES = [
  "Drept de autor",
  "Drepturi muzicale",
  "Drepturile interpreților",
  "Dreptul la imagine și viață privată",
  "Restricții ale evenimentului",
  "Drepturi ale terților (mărci, logo-uri)",
];

async function loggedIn(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: "ro-RO" });
  const page = await ctx.newPage();
  await page.goto("/login");
  await page.getByLabel("Adresă de e-mail").fill(email);
  await page.getByLabel("Parolă").fill(PASSWORD);
  await page.getByRole("button", { name: "Autentifică-te" }).click();
  await page.waitForURL(/\/talent$/);
  return page;
}

test("brand campaign: content search → license request → creator accepts → rights review → activation", async ({ browser }) => {
  test.setTimeout(150_000);
  const org = await loggedIn(browser, "org@rise.demo");
  await org.goto("/app/organizations");
  await org.getByText("Sunetul Verii Festival").first().click();
  await org.waitForURL(/\/app\/organizations\/[^/]+$/);
  const orgUrl = new URL(org.url()).pathname;

  // Ensure the event has a submission link, then a fan submits licensable content.
  await org.getByRole("link", { name: "Evenimente" }).first().click();
  await org.getByText("Festivalul Sunetul Verii 2027").first().click();
  const enable = org.getByRole("button", { name: "Generează link și cod QR" });
  if (await enable.count()) await enable.click();
  const link = (await org.locator("p.font-mono").first().textContent())!.trim();

  const fan = await loggedIn(browser, "client@rise.demo");
  await fan.goto(new URL(link).pathname);
  await fan.locator('input[type="file"]').setInputFiles(IMAGE);
  await expect(fan.getByText(/fișiere pregătite/)).toBeVisible({ timeout: 30_000 });
  const marker = `scena principala lumini ${Date.now()}`;
  await fan.getByLabel("Descriere (opțional)").fill(marker);
  await fan.getByLabel("Cine poate vedea materialele?").selectOption("CAMPAIGNS");
  await fan.getByText("Sunt deschis(ă) la cereri de licențiere").click();
  await fan.getByText("Confirm că eu am realizat aceste materiale").click();
  await fan.getByRole("button", { name: "Trimite materialele" }).click();
  await expect(fan.getByText("Mulțumim! Materialele au fost trimise.").first()).toBeVisible();

  // Campaign creation (manual fields; AI draft is optional).
  await org.goto(`${orgUrl}/campaigns/new`);
  const campaignName = `Recap festival E2E ${Date.now()}`;
  await org.getByLabel("Numele campaniei").fill(campaignName);
  await org.getByRole("button", { name: "Creează campania" }).click();
  await org.waitForURL(/\/campaigns\/[^/]+$/);

  // Authorized, text-based content search finds the fan's submission.
  await org.getByLabel("Căutare de conținut pentru campanie").fill(marker);
  await org.getByRole("button", { name: "Caută conținut" }).click();
  const result = org.locator("div.rounded-xl", { hasText: marker }).first();
  await expect(result).toBeVisible({ timeout: 30_000 });
  await result.getByRole("button", { name: "Trimite cerere de licență" }).click();
  await org.getByLabel("Utilizare intenționată").fill("Recap video al festivalului pe rețelele sociale ale organizatorului");
  await org.getByRole("button", { name: "Trimite cererea" }).click();
  await expect(org.getByText("Cererea de licență a fost trimisă autorului.").first()).toBeVisible();

  // Creator reviews and accepts.
  await fan.goto("/app/licenses");
  await fan.getByText("Sunetul Verii Festival").first().click();
  await fan.getByRole("button", { name: "Acceptă termenii" }).click();
  await expect(fan.getByText("Acceptată de autor").first()).toBeVisible();
  const licenseUrl = new URL(fan.url()).pathname;

  // Acceptance alone does not activate: rights review is still pending.
  await org.goto(licenseUrl);
  await expect(org.getByText("Licența nu poate fi activată încă:").first()).toBeVisible();
  for (const cat of CATEGORIES) {
    const row = org.locator("div.rounded-xl", { has: org.getByLabel(cat, { exact: true }) });
    await row.getByLabel(cat, { exact: true }).selectOption("VERIFIED");
    await row.getByLabel(`Explicație / dovadă: ${cat}`).fill("Verificare manuală demonstrativă");
    await row.getByRole("button", { name: "Actualizează" }).click();
    await expect(row.getByText("Verificat").first()).toBeVisible();
  }
  await org.getByRole("button", { name: "Activează licența" }).click();
  await expect(org.getByRole("link", { name: "Descarcă originalul" })).toBeVisible();
  await expect(org.getByText("Status licență: Activă")).toBeVisible();
});
