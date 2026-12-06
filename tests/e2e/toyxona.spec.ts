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

test("zal va seans bandligi: to'liq band kun yopiq, qisman — belgili; bron zal va seans bilan", async ({ page }) => {
  const day = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const halls = [
    { key: "kichik", name: "Kichik zal", capacity: 150 },
    { key: "katta", name: "Katta zal", capacity: 400 },
  ];
  const sessions = [
    { key: "nahor", label: "Nahor osh", starts_at: "06:00", ends_at: "10:00" },
    { key: "kun", label: "Kunduzi", starts_at: "11:00", ends_at: "16:00" },
    { key: "kech", label: "Kechqurun", starts_at: "18:00", ends_at: "23:00" },
  ];
  const full = halls.flatMap((h) => sessions.map((x) => ({ date: day(1), hall_key: h.key, session_key: x.key, status: "booked" })));
  await mockTelegram(page);
  const base = await signIn(page);
  const api = await mockApi(page, {
    ...base,
    ...flowMocks,
    "GET /api/v1/venues/20/halls/availability": {
      body: { venue_id: 20, halls, sessions, unavailable: [...full, { date: day(2), hall_key: "katta", session_key: "kech", status: "booked" }] },
    },
    "GET /api/v1/favorites": { body: [] },
    "GET /api/v1/notifications": { body: pageOf([]) },
    "POST /api/v1/bookings/hall": { status: 201, body: hallBooking },
  });
  await page.goto("/toyxona/20");
  await page.getByRole("button", { name: /Band qilish/ }).first().click();

  const label = (iso: string) => `${Number(iso.slice(8))}-sana`;
  await expect(page.getByRole("button", { name: `${label(day(1))}, band` })).toBeDisabled();
  await page.getByRole("button", { name: `${label(day(2))}, qisman band` }).click();

  // Katta zalning kechki seansi band, nahor osh bo'sh
  await expect(page.getByRole("button", { name: "Katta zal, Kechqurun 18:00–23:00, band" })).toBeDisabled();
  const nahor = page.getByRole("button", { name: "Kichik zal, Nahor osh 06:00–10:00" });
  await nahor.click();
  await expect(nahor).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Keyingisi" }).click();
  // Mehmonlar soni tanlangan zal sig'imigacha
  await expect(page.getByText("Kichik zal sig‘imi: 150 kishigacha").first()).toBeVisible();
  await page.getByRole("radio").first().click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("button", { name: "Keyingisi" }).click();
  await page.getByRole("button", { name: "Band qilish", exact: true }).last().click();
  await expect(page.getByText("Bron yuborildi")).toBeVisible();
  expect(api.find("POST /api/v1/bookings/hall")?.body).toMatchObject({
    venue_id: 20,
    booking_date: day(2),
    start_time: "06:00:00",
    end_time: "10:00:00",
    hall_key: "kichik",
    session_key: "nahor",
  });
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

test.describe("hamkor panelda saqlangan zallar (venue.tagline) foydalanuvchida", () => {
  const withHalls = { ...hallDetail, venue: { ...hallDetail.venue, capacity_min: 150, capacity_max: 600, tagline: "Kichik zal 150 · Oltin zal 600" } };

  test("sahifada zallar va sig'imi ko'rinadi", async ({ page }) => {
    await mockTelegram(page);
    await mockApi(page, { ...(await signIn(page)), ...flowMocks, "GET /api/v1/venues/20": { body: withHalls } });
    await page.goto("/toyxona/20");
    const halls = page.getByTestId("venue-halls");
    await expect(halls).toContainText("Kichik zal");
    await expect(halls).toContainText("150 kishigacha");
    await expect(halls).toContainText("Oltin zal");
    await expect(halls).toContainText("600 kishigacha");
    await expect(page.getByText("150 - 600 gacha odam")).toBeVisible();
    await expect(page.getByText("Kichik zal 150 · Oltin zal 600")).toHaveCount(0);
  });

  test("band qilishda zal tanlanadi: mehmonlar soni zal sig'imigacha, zal izohda yuboriladi", async ({ page }) => {
    await mockTelegram(page);
    const api = await mockApi(page, {
      ...(await signIn(page)),
      ...flowMocks,
      "GET /api/v1/venues/20": { body: withHalls },
      "GET /api/v1/favorites": { body: [] },
      "GET /api/v1/notifications": { body: pageOf([]) },
      "POST /api/v1/bookings/hall": { status: 201, body: hallBooking },
    });
    await page.goto("/toyxona/20");
    await page.getByRole("button", { name: /Band qilish/ }).first().click();
    const picker = page.getByTestId("hall-picker");
    await expect(picker.getByRole("button")).toHaveCount(2);
    await picker.getByRole("button", { name: /Kichik zal/ }).click();
    await page.getByRole("button", { name: /-sana$/ }).nth(2).click();
    await page.getByRole("button", { name: /^\d\d:\d\d$/ }).first().click();
    await page.getByRole("button", { name: "Keyingisi" }).click();
    const counts = await page.getByRole("radio").allTextContents();
    const max = Math.max(...counts.map((t) => Number(t.match(/\d+/)?.[0] ?? 0)));
    expect(max).toBeLessThanOrEqual(150);
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "Keyingisi" }).click();
    await page.getByRole("button", { name: "Keyingisi" }).click();
    await page.getByRole("button", { name: "Band qilish", exact: true }).last().click();
    await expect(page.getByText("Bron yuborildi")).toBeVisible();
    expect(api.find("POST /api/v1/bookings/hall")?.body).toMatchObject({ note: "Zal: Kichik zal (150 kishigacha)", hall_key: null });
  });
});
