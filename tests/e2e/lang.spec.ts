import { expect, test } from "@playwright/test";
import { cateringPackages, hallDetail, hallItem, page as pageOf } from "../fixtures/data";
import { mockApi, mockTelegram, signIn } from "../fixtures/mock-api";

const INIT_DATA = "query_id=AAA&user=%7B%22id%22%3A1%7D&hash=abc";

test("onboarding'da rus tili tanlansa ilova ruscha ochiladi, tanishtiruv qaytmaydi", async ({ page }) => {
  await mockTelegram(page, INIT_DATA);
  const base = await signIn(page);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seen")) {
      sessionStorage.setItem("seen", "1");
      localStorage.removeItem("bazmly-onboarded");
    } else localStorage.setItem("bazmly-onboarded", "1");
  });
  await mockApi(page, { ...base, "GET /api/v1/venues/search": { body: pageOf([hallItem]) } });
  await page.goto("/");
  await page.getByRole("button", { name: "Ro‘yxatdan o‘tish" }).click({ timeout: 12_000 });
  await page.getByRole("radio", { name: /Русский/ }).click();
  await page.getByRole("button", { name: "Davom etish" }).click();
  await expect(page.getByText(/Добрый день!/)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});

for (const [lang, all, packages, fruit] of [
  ["ru", "Рестораны", "Пакетов: 2", "Фрукты"],
  ["en", "Restaurants", "2 packages", "Fruit"],
] as const) {
  test(`${lang}: bosh sahifa bo'limlari va dasturxon bo'limi tarjima qilinadi`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem("bazmly-lang", l), lang);
    await mockTelegram(page);
    const base = await signIn(page);
    const api = await mockApi(page, {
      ...base,
      "GET /api/v1/venues/search": { body: pageOf([hallItem]) },
      "GET /api/v1/venues/20": { body: hallDetail },
      "GET /api/v1/venues/20/catering": { body: cateringPackages },
    });
    await page.goto("/");
    await page.getByRole("button", { name: all, exact: true }).click();
    // Bo'lim nomi tarjima, so'rov esa o'zgarmaydi
    await expect.poll(() => api.calls.filter((c) => c.path === "/api/v1/venues/search").length).toBeGreaterThan(1);
    await page.goto("/toyxona/20");
    await expect(page.getByText(packages)).toBeVisible();
    await page.goto("/toyxona/20/menu");
    await page.locator("[aria-expanded]").first().click();
    await expect(page.getByRole("heading", { name: fruit })).toBeVisible();
  });
}

test("Yordam: to'lov, qaytarish va 24/7 va'dalari yo'q, Telegram havolasi bor", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, base);
  await page.goto("/login");
  await page.getByText("Yordam", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Yordam markazi" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Telegram/ })).toHaveAttribute("href", "https://t.me/bazmly_supportbot");
  await expect(page.getByText(/3D-Secure|100%|48 soat|24 soat|kupon/i)).toHaveCount(0);
});
