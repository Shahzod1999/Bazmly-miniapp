import { expect, test, type Page } from "@playwright/test";
import { hallDetail, hallItem, page as pageOf } from "../fixtures/data";
import { mockApi, mockTelegram, signIn, type Handlers } from "../fixtures/mock-api";

/* To'yxonalar bo'limi: har bir to'yxona katta karta; backend'da rasm/tavsif yo'q Versal — ilova vitrinasidan */

const versalItem = { ...hallItem, id: 31, name: "Vercal", cover_url: null };
const otherItem = { ...hallItem, id: 32, name: "Navro'z to'yxonasi", cover_url: null };
const versalDetail = { ...hallDetail, venue: { ...hallDetail.venue, id: 31, name: "Vercal", description: null } };

async function setup(page: Page, handlers: Handlers) {
  await mockTelegram(page);
  const base = await signIn(page);
  return mockApi(page, {
    ...base,
    "GET /api/v1/geo/regions": { body: [] },
    "GET /api/v1/users/me/recent-locations": { body: [] },
    "GET /api/v1/notifications": { body: pageOf([]) },
    ...handlers,
  });
}

test("to'yxonalar bo'limida har bir to'yxona katta karta, Versal rasmi bilan", async ({ page }) => {
  await setup(page, { "GET /api/v1/venues/search": { body: pageOf([versalItem, otherItem]) } });
  await page.goto("/");
  await page.getByRole("button", { name: "To'yxonalar", exact: true }).first().click();

  const cards = page.getByRole("link", { name: /Band qilish/ });
  await expect(cards).toHaveCount(2);
  // Ikkala karta ham to'liq kenglikda (2 ustunli to'r emas)
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()]);
  expect(Math.round(a!.width)).toBe(Math.round(b!.width));
  await expect(page.getByRole("img", { name: "Vercal" })).toHaveAttribute("src", /\/images\/venues\/versal\/01-bino\.webp/);
});

test("Versal sahifasi: 10 ta rasm va 'Biz haqimizda' tavsifi", async ({ page }) => {
  await setup(page, { "GET /api/v1/venues/31": { body: versalDetail } });
  await page.goto("/toyxona/31");
  await expect(page.getByText(/Biz haqimizda/)).toBeVisible();
  await expect(page.getByText(/premium toifadagi banket zali/)).toBeVisible();
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(10);
});

test("tavsif ostida qulayliklar; sahifada 'Menyu paketlari' yo'q", async ({ page }) => {
  await setup(page, { "GET /api/v1/venues/31": { body: versalDetail } });
  await page.goto("/toyxona/31");
  for (const label of ["Keng avtoturargoh", "Akustik tizim", "Katta sahna", "Konditsioner", "Professional oshxona"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByText(/^Yuqori tezlikdagi Wi.Fi$/)).toBeVisible();
  await expect(page.getByText("Menyu paketlari", { exact: true })).toHaveCount(0);
});

test("Yakka Saroy sahifasi: 11 ta rasm va tavsif", async ({ page }) => {
  const yakka = { ...hallDetail, venue: { ...hallDetail.venue, id: 25, name: "Yakka Saroy", description: null } };
  await setup(page, { "GET /api/v1/venues/25": { body: yakka } });
  await page.goto("/toyxona/25");
  await expect(page.getByText(/muhtasham banket zalidir/)).toBeVisible();
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(11);
});
