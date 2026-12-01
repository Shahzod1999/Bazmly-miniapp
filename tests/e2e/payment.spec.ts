import { expect, test } from "@playwright/test";
import { hallBooking, tableBooking } from "../fixtures/data";
import { mockApi, mockTelegram, signIn } from "../fixtures/mock-api";

test("payment-success to'lanmagan bronni 'to'landi' deb ko'rsatmaydi", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, { ...base, "GET /api/v1/bookings/88": { body: hallBooking } });
  await page.goto("/payment-success?bookingId=88");
  await expect(page).toHaveURL(/\/payment\/88$/);
  await expect(page.getByRole("heading", { name: "Navro'z to'yxonasi" })).toBeVisible();
  await expect(page.getByText("Tasdiq kutilmoqda")).toBeVisible();
  await expect(page.getByText(/to['‘]lov muvaffaqiyatli|to['‘]landi|tasdiqlandi/i)).toHaveCount(0);
});

test("to'yxona chiptasi: depozit summasi va ilovada to'lanmagani", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, { ...base, "GET /api/v1/bookings/88": { body: hallBooking } });
  await page.goto("/payment/88");
  await expect(page.getByText("Depozit:")).toBeVisible();
  await expect(page.getByText(/^5\s000\s000/)).toBeVisible();
  await expect(page.getByText(/Depozit ilova orqali to‘lanmagan/)).toBeVisible();
});

test("depozitsiz va bekor qilingan bronda depozit ogohlantirishi yo'q", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, {
    ...base,
    "GET /api/v1/bookings/77": { body: tableBooking },
    "GET /api/v1/bookings/88": { body: { ...hallBooking, booking: { ...hallBooking.booking, status: "cancelled" } } },
  });
  await page.goto("/payment/77");
  await expect(page.getByRole("heading", { name: "Afsona restorani" })).toBeVisible();
  await expect(page.getByText("Depozit:")).toHaveCount(0);
  await page.goto("/payment/88");
  await expect(page.getByText("Depozit:")).toBeVisible();
  await expect(page.getByText(/ilova orqali to‘lanmagan/)).toHaveCount(0);
});

test("payment-success bookingId'siz band qilingan joylarga yo'naltiradi", async ({ page }) => {
  await mockTelegram(page);
  const base = await signIn(page);
  await mockApi(page, { ...base, "GET /api/v1/bookings": { body: [] } });
  await page.goto("/payment-success");
  await expect(page).toHaveURL(/\/feed$/);
  await expect(page.getByRole("heading", { name: "Band qilingan" })).toBeVisible();
});
