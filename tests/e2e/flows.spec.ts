import { expect, test, type Browser, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";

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

test("booking: request → talent offer → client accepts → confirmed", async ({ browser }) => {
  const client = await loggedIn(browser, "client@rise.demo");
  await client.goto("/talent/andrei-pop");
  await client.getByRole("button", { name: "Trimite o cerere" }).first().click();
  await client.getByLabel("Detalii despre eveniment și cerințe").fill("Petrecere de firmă, 60 de invitați, set acustic de 90 de minute.");
  await client.getByRole("button", { name: "Trimite cererea" }).click();
  await client.waitForURL(/\/app\/bookings\/.+/);
  const bookingUrl = new URL(client.url()).pathname;

  const talent = await loggedIn(browser, "talent@rise.demo");
  await talent.goto(bookingUrl);
  await talent.getByRole("button", { name: "Propune o ofertă" }).click();
  await talent.getByLabel("Preț ofertă (lei)").fill("1350");
  await talent.getByRole("button", { name: "Trimite oferta" }).click();
  await expect(talent.getByText("Ofertă de confirmat").first()).toBeVisible();

  await client.reload();
  await client.getByRole("button", { name: "Acceptă oferta" }).click();
  await expect(client.getByText("Așteaptă plata").first()).toBeVisible();
  // A talent can never accept or pay on the client's behalf.
  await talent.reload();
  await expect(talent.getByRole("button", { name: "Acceptă oferta" })).toHaveCount(0);
  await expect(talent.getByRole("button", { name: "Plătește (demonstrativ)" })).toHaveCount(0);

  // Demo payment: simulated, clearly labelled, and confirms the booking.
  await client.getByRole("button", { name: "Plătește (demonstrativ)" }).click();
  await expect(client.getByText("Confirmată").first()).toBeVisible();
  await expect(client.getByText("Plată simulată").first()).toBeVisible();
  await expect(client.getByText("1.215 RON").first()).toBeVisible(); // payout after 10% commission

  // Complete → verified review by the client.
  await client.getByRole("button", { name: "Marchează ca finalizată" }).click();
  await expect(client.getByText("Lasă o recenzie")).toBeVisible();
  await client.getByLabel("Cum a fost colaborarea?").fill("Colaborare excelentă, punctual și foarte profesionist.");
  await client.getByRole("button", { name: "Publică recenzia" }).click();
  await expect(client.getByText("Recenzie verificată").first()).toBeVisible();
});

test("messaging: client contacts an artist and the artist sees the message", async ({ browser }) => {
  const client = await loggedIn(browser, "client@rise.demo");
  await client.goto("/talent/andrei-pop");
  await client.getByRole("button", { name: "Trimite mesaj" }).click();
  await client.waitForURL(/\/app\/messages\/.+/);
  const text = `Bună! Ești disponibil pe 14 iunie? (${Date.now()})`;
  await client.getByLabel("Scrie un mesaj…").fill(text);
  await client.getByRole("button", { name: "Trimite" }).click();
  await expect(client.getByText(text)).toBeVisible();

  const talent = await loggedIn(browser, "talent@rise.demo");
  await talent.goto("/app/messages");
  await talent.getByText("Ioana Marinescu").first().click();
  await expect(talent.getByText(text)).toBeVisible();
});

test("organization creates an opportunity with the AI gig creator and publishes it", async ({ browser }) => {
  const org = await loggedIn(browser, "org@rise.demo");
  await org.goto("/app/opportunities/new");
  await org.getByPlaceholder(/Avem un restaurant/).fill("Căutăm un DJ pentru petrecerea de Revelion din Brașov, 5 ore, buget 3.000 lei.");
  await org.getByRole("button", { name: "Creează cu AI" }).click();
  await expect(org.getByLabel("Titlu")).not.toHaveValue("", { timeout: 30_000 });
  const title = `DJ Revelion E2E ${Date.now()}`;
  await org.getByLabel("Titlu").fill(title);
  await org.getByRole("button", { name: "Salvează și publică" }).click();
  await org.waitForURL(/\/applicants$/);
  await expect(org.getByRole("heading", { name: title })).toBeVisible();
});

test("talent applies to a matching opportunity from the gig finder", async ({ browser }) => {
  const talent = await loggedIn(browser, "talent@rise.demo");
  await talent.goto("/app/talent/opportunities");
  await expect(talent.getByText("Compatibilitate estimată").first()).toBeVisible();
  const applyLink = talent.getByRole("link", { name: "Aplică la oportunitate" }).first();
  if ((await applyLink.count()) === 0) test.skip(true, "no open matching opportunity left for this talent");
  await applyLink.click();
  await talent.getByRole("button", { name: "Aplică la oportunitate" }).click();
  await talent.getByRole("button", { name: "Ajută-mă cu mesajul (AI)" }).click();
  await expect(talent.getByLabel("Mesaj de prezentare")).not.toHaveValue("", { timeout: 30_000 });
  await talent.getByRole("button", { name: "Trimite aplicarea" }).click();
  await expect(talent.getByText("Ai aplicat la această oportunitate.")).toBeVisible();
});

test("AI lineup builder proposes real artists with code-computed totals and saves", async ({ browser }) => {
  const org = await loggedIn(browser, "org@rise.demo");
  await org.goto("/app/organizations");
  await org.getByText("Sunetul Verii Festival").first().click();
  await org.getByRole("link", { name: "Evenimente" }).first().click();
  await org.getByText("Festivalul Sunetul Verii 2027").first().click();
  await org.getByLabel("Descrierea evenimentului").fill("Festival de vară pentru 3.000 de oameni, vrem o trupă rock, un DJ pentru seară, fotograf de concert și un pictor live.");
  await org.getByLabel("Buget total (lei)").fill("20000");
  await org.getByRole("button", { name: "Generează line-up" }).click();
  await expect(org.getByText("Total estimat (prețuri publicate)").first()).toBeVisible({ timeout: 30_000 });
  await org.getByRole("button", { name: "Salvează line-up-ul" }).click();
  await expect(org.getByText("Line-up-ul a fost salvat.")).toBeVisible();
});

test("global assistant answers with real artists and safe links", async ({ browser }) => {
  const client = await loggedIn(browser, "client@rise.demo");
  await client.getByRole("button", { name: "Asistent RISE" }).click();
  await client.getByLabel("ex. Caut un DJ pentru o nuntă în Iași").fill("Caut un fotograf de nuntă în Cluj-Napoca");
  await client.getByRole("button", { name: "Întreabă" }).click();
  await expect(client.getByRole("link", { name: "Vezi toate rezultatele" })).toBeVisible({ timeout: 30_000 });
  await expect(client.getByRole("dialog", { name: "Asistent RISE" }).getByText("%").first()).toBeVisible();
});

test("availability: a booking on a blocked date cannot be confirmed", async ({ browser }) => {
  const day = new Date(Date.now() + (200 + Math.floor(Math.random() * 300)) * 86400000).toISOString().slice(0, 10);
  const talent = await loggedIn(browser, "talent@rise.demo");
  await talent.goto("/app/talent/availability", { waitUntil: "networkidle" });
  await talent.getByLabel("De la").fill(day);
  await expect(talent.getByLabel("De la")).toHaveValue(day);
  await talent.getByLabel("Până la").fill(day);
  await talent.getByRole("button", { name: "Salvează" }).click();
  await expect(talent.getByText("Perioada a fost adăugată.").first()).toBeVisible();

  const client = await loggedIn(browser, "client@rise.demo");
  await client.goto("/talent/andrei-pop");
  await client.getByRole("button", { name: "Trimite o cerere" }).first().click();
  await client.getByLabel("Data evenimentului").fill(day);
  await client.getByLabel("Detalii despre eveniment și cerințe").fill("Eveniment privat pe o dată deja blocată de artist.");
  await client.getByLabel("Buget estimativ (lei, opțional)").fill("1000");
  await client.getByRole("button", { name: "Trimite cererea" }).click();
  await client.waitForURL(/\/app\/bookings\/.+/);
  const url = new URL(client.url()).pathname;

  await talent.goto(url);
  await expect(talent.getByText(/se suprapune cu o perioadă indisponibilă/)).toBeVisible();
  await talent.getByRole("button", { name: "Acceptă la bugetul propus" }).click();
  await expect(talent.getByText("Ofertă de confirmat").first()).toBeVisible();
  await client.reload();
  await client.getByRole("button", { name: "Acceptă oferta" }).click();
  await expect(client.getByText(/Artistul nu este disponibil la această dată/).first()).toBeVisible();
});

test("publishing a gig notifies strongly matching artists", async ({ browser }) => {
  const org = await loggedIn(browser, "org@rise.demo");
  await org.goto("/app/opportunities/new");
  const title = `Cântăreț acustic nuntă Cluj ${Date.now()}`;
  await org.getByPlaceholder(/Avem un restaurant/).fill("Căutăm un cântăreț acustic în Cluj-Napoca pentru o nuntă în iunie, buget 2.000 lei.");
  await org.getByRole("button", { name: "Creează cu AI" }).click();
  await expect(org.getByLabel("Titlu")).not.toHaveValue("", { timeout: 30_000 });
  await org.getByLabel("Titlu").fill(title);
  await org.getByRole("button", { name: "Salvează și publică" }).click();
  await org.waitForURL(/\/applicants$/);

  const talent = await loggedIn(browser, "talent@rise.demo");
  await talent.goto("/app/notifications");
  await expect(talent.getByText(`Oportunitate potrivită pentru tine: ${title}`)).toBeVisible();
});

test("organization owner manages the team", async ({ browser }) => {
  const org = await loggedIn(browser, "org@rise.demo");
  await org.goto("/app/organizations");
  await org.getByText("Bistro Lumina").first().click();
  await org.waitForURL(/\/app\/organizations\/[^/]+$/);
  await org.goto(`${new URL(org.url()).pathname}/team`);
  await org.getByLabel("Adresă de e-mail").fill("fan1@rise.demo");
  await org.getByRole("button", { name: "Salvează" }).click();
  await expect(org.getByText("Membrul a fost adăugat în echipă.").first()).toBeVisible();
  const members = org.locator("div.divide-y");
  await expect(members.getByText("Recrutor")).toHaveCount(1);
  org.once("dialog", (d) => d.accept());
  await org.getByRole("button", { name: "Elimină membrul" }).last().click();
  await expect(members.getByText("Recrutor")).toHaveCount(0);
});
