import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const PASSWORD = "RiseDemo2026!";
const IMAGE = path.resolve("public/demo/festival/festival-01.webp");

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

async function openFestivalEvent(org: Page) {
  await org.goto("/app/organizations");
  await org.getByText("Sunetul Verii Festival").first().click();
  await org.getByRole("link", { name: "Evenimente" }).first().click();
  await org.getByText("Festivalul Sunetul Verii 2027").first().click();
  await org.waitForURL(/\/events\/.+/);
}

async function libraryCount(org: Page) {
  const text = await org.getByText(/^Conținut primit \(\d+\)$/).textContent();
  return Number(text?.match(/\((\d+)\)/)?.[1] ?? 0);
}

test("event content collection: QR link → attendee upload → organizer library (private stays private)", async ({ browser }) => {
  const org = await loggedIn(browser, "org@rise.demo");
  await openFestivalEvent(org);
  const enable = org.getByRole("button", { name: "Generează link și cod QR" });
  if (await enable.count()) await enable.click();
  const link = (await org.locator("p.font-mono").first().textContent())!.trim();
  expect(link).toMatch(/\/c\/[\w-]+$/);
  await expect(org.getByAltText("Link de trimitere")).toBeVisible(); // QR image
  const before = await libraryCount(org);

  const fan = await loggedIn(browser, "client@rise.demo");
  const submit = async (visibility: string) => {
    await fan.goto(new URL(link).pathname);
    await fan.locator('input[type="file"]').setInputFiles(IMAGE);
    await expect(fan.getByText(/fișiere pregătite/)).toBeVisible({ timeout: 30_000 });
    await fan.getByLabel("Cine poate vedea materialele?").selectOption(visibility);
    await fan.getByText("Sunt deschis(ă) la cereri de licențiere").click();
    await fan.getByText("Confirm că eu am realizat aceste materiale").click();
    await fan.getByRole("button", { name: "Trimite materialele" }).click();
    await expect(fan.getByText("Mulțumim! Materialele au fost trimise.").first()).toBeVisible();
  };
  await submit("EVENT_ORGANIZERS");
  await submit("PRIVATE");

  await org.reload();
  // Only the organizer-visible submission is counted; the private one is hidden.
  expect(await libraryCount(org)).toBe(before + 1);
  await expect(org.getByText("Deschis la cereri de licențiere").first()).toBeVisible();

  await fan.goto("/app/content");
  await expect(fan.getByText("Festivalul Sunetul Verii 2027").first()).toBeVisible();
});

test("comments on public posts", async ({ browser }) => {
  const client = await loggedIn(browser, "client@rise.demo");
  await client.goto("/talent/andrei-pop");
  await client.getByRole("tab", { name: "Postări" }).click();
  const post = client.locator("article").first();
  await post.getByRole("button", { name: "Comentarii" }).click();
  const text = `Superb! (${Date.now()})`;
  await post.getByLabel("Scrie un comentariu…").fill(text);
  await post.getByRole("button", { name: "Comentează" }).click();
  // The thread stays open after posting and refreshes with the new comment.
  await expect(client.getByText(text)).toBeVisible();
});
