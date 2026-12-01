import { expect, test, type Page } from "@playwright/test";
import { cateringPackages, hallBooking, hallDetail, hallServices, page as pageOf } from "../fixtures/data";
import { mockApi, mockTelegram, signIn } from "../fixtures/mock-api";

/** Band qilish oynasi: sana, vaqt, mehmonlar soni → 3-qadam (dasturxon) */
async function openCateringStep(page: Page) {
  await page.getByRole("button", { name: /Band qilish/ }).first().click();
  await page.getByRole("button", { name: /-sana$/ }).nth(2).click();
  await page.getByRole("button", { name: /^\d\d:\d\d$/ }).first().click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
}

const flowMocks = {
  "GET /api/v1/venues/20": { body: hallDetail },
  "GET /api/v1/venues/20/services": { body: hallServices },
  "GET /api/v1/venues/20/availability": { body: { venue_id: 20, dates: [] } },
};

test("to'yxona: sahifa → band qilish oynasi → bron", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  const api = await mockApi(page, {
    ...base,
    "GET /api/v1/venues/20": { body: hallDetail },
    "GET /api/v1/venues/20/services": { body: hallServices },
    "GET /api/v1/venues/20/availability": { body: { venue_id: 20, dates: [] } },
    "GET /api/v1/favorites": { body: [] },
    "GET /api/v1/notifications": { body: pageOf([]) },
    "POST /api/v1/bookings/hall": { status: 201, body: hallBooking },
  });

  await page.goto("/toyxona/20");
  await expect(page.getByRole("heading", { name: "Navro'z to'yxonasi" })).toBeVisible();
  await page.getByRole("button", { name: /Band qilish/ }).first().click();

  await page.getByRole("button", { name: /-sana$/ }).nth(2).click();
  await page.getByRole("button", { name: /^\d\d:\d\d$/ }).first().click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("checkbox", { name: /Karnay-surnay/ }).click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("button", { name: "Band qilish", exact: true }).last().click();

  await expect(page.getByText("Bron yuborildi")).toBeVisible();
  await expect(page.getByText(/to‘lov kutilmoqda/)).toBeVisible();
  expect(api.find("POST /api/v1/bookings/hall")?.body).toMatchObject({ venue_id: 20, guests_count: 100, venue_service_ids: [301] });
});

test("to'yxona sahifasida 'Menyu paketlari' yo'q — paketlar band qilishda 'Tayyor dasturxon' orqali", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, { ...base, ...flowMocks });
  await page.goto("/toyxona/20");
  await expect(page.getByRole("heading", { name: "Navro'z to'yxonasi" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Menyu paketlari/ })).toHaveCount(0);

  // Paketlar endpoint'i yo'q (404) — "Tez orada" emas, haqiqiy holat
  await openCateringStep(page);
  await page.getByText("Menyu paketlari hali qo‘shilmagan", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Paketlar hali qo‘shilmagan" })).toBeVisible();
});

test("tayyor dasturxon: menyu paketlari API'dan", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, { ...base, ...flowMocks, "GET /api/v1/venues/20/catering": { body: cateringPackages } });
  await page.goto("/toyxona/20");
  await openCateringStep(page);
  await page.getByText("2 ta menyu paketi · tanlang", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Premium" })).toBeVisible();
  await page.getByRole("button", { name: "Ichidagi taomlar" }).first().click();
  await expect(page.getByRole("heading", { name: "Mevalar" })).toBeVisible();
  await expect(page.getByText("Uzum", { exact: true })).toBeVisible();
});

test("paketning to'liq menyusi: bo'limlar, 'Yangi' belgisi, paket almashtirish", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, {
    ...base,
    "GET /api/v1/venues/20": { body: hallDetail },
    "GET /api/v1/venues/20/catering": { body: cateringPackages },
  });
  await page.goto("/toyxona/20/menu");
  await page.getByRole("button", { name: /To‘liq menyu · 8 band/ }).click();

  const menu = page.getByRole("dialog", { name: "Premium paketi menyusi" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("heading", { name: "Asosiy taom" })).toBeVisible();
  // Standartda yo'q taomlar belgilanadi: Uzum, Anor, Kapreze, 2 rulet, Tartaletka
  await expect(menu.getByText("6 ta band Standart paketida yo‘q")).toBeVisible();

  await menu.getByRole("button", { name: "Salatlar", exact: true }).click();
  await expect(menu.getByText("Kapreze", { exact: true })).toBeVisible();
  await expect(menu.getByRole("heading", { name: "Mevalar" })).toHaveCount(0);

  await menu.getByRole("button", { name: "Standart", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Standart paketi menyusi" })).toBeVisible();
  await page.getByRole("button", { name: "Standart paketini tanlash" }).last().click();
  await expect(page.getByRole("dialog", { name: /paketi menyusi/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Standart paketini tanlash" })).toHaveAttribute("aria-pressed", "true");
});

test("menyu paketlari yuklanmasa — xato, 'qo'shilmagan' emas", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, {
    ...base,
    ...flowMocks,
    "GET /api/v1/venues/20/catering": { status: 500, body: { message: "Server xatosi" } },
  });
  await page.goto("/toyxona/20");

  // Bron oynasining dasturxon qadami xatoni "qo'shilmagan" deb ko'rsatmaydi; bosilsa "Qayta urinish" chiqadi
  await openCateringStep(page);
  await expect(page.getByText("Menyu paketlari hali qo‘shilmagan")).toHaveCount(0);
  await page.getByText("Paketlarni yuklab bo‘lmadi", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Qayta urinish" })).toBeVisible();
});
