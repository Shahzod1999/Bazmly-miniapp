import { expect, test } from "@playwright/test";
import { page as pageOf, user } from "../fixtures/data";
import { mockApi, mockTelegram, signIn } from "../fixtures/mock-api";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("bazmly-splash-shown", "1"));
  await mockTelegram(page);
});

test("tahrirlash → orqaga: familiya bo'lmasa ham xato chiqmaydi, keraksiz PATCH yuborilmaydi", async ({ page }) => {
  const api = await mockApi(page, { ...(await signIn(page)), "GET /api/v1/users/me": { body: { ...user, last_name: null } } });
  await page.goto("/login");
  await page.getByRole("button", { name: "Tahrirlash" }).click();
  await page.getByRole("button", { name: "Orqaga" }).click();
  await expect(page.getByText("So'rov tekshiruvdan o'tmadi")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Tahrirlash" })).toBeVisible();
  expect(api.calls.filter((c) => c.method === "PATCH")).toHaveLength(0);
});

test("ism o'zgarsa: bo'sh familiya null bo'lib yuboriladi", async ({ page }) => {
  const api = await mockApi(page, {
    ...(await signIn(page)),
    "PATCH /api/v1/users/me": { body: { ...user, first_name: "Shahzod", last_name: null } },
  });
  await page.goto("/login");
  await page.getByRole("button", { name: "Tahrirlash" }).click();
  const name = page.locator("input").first();
  await name.fill("Shahzod");
  await page.getByRole("button", { name: "Orqaga" }).click();
  await expect.poll(() => api.find("PATCH /api/v1/users/me")?.body).toEqual({ first_name: "Shahzod", last_name: null });
});

test("Mode kaliti Xabarlar'dan keyin turadi va mavzuni almashtiradi", async ({ page }) => {
  await mockApi(page, await signIn(page));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/login");
  const rows = page.locator("main button.h-11");
  await expect(rows.nth(0)).toContainText("Xabarlar");
  await expect(rows.nth(1)).toContainText("Mode");
  const toggle = page.getByTestId("theme-mode-toggle");
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("qurilma qorong'i rejimga o'tsa ilova avtomatik o'tadi", async ({ page }) => {
  await mockApi(page, await signIn(page));
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/login");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByTestId("theme-mode-toggle")).toHaveAttribute("aria-checked", "true");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("hamkor tasdiqlamagan bron uchun 'tasdiqlandi' ko'rsatilmaydi", async ({ page }) => {
  const n = (id: number, booking_id: number) => ({
    id, type: "booking_confirmed", title: "Bron tasdiqlandi", body: "Bron #" + booking_id,
    payload: { booking_id }, read_at: null, sent_at: "2026-12-02T08:00:00Z",
  });
  await mockApi(page, {
    ...(await signIn(page)),
    "GET /api/v1/notifications": { body: pageOf([n(1, 10), n(2, 11)]) },
    "GET /api/v1/bookings": { body: [{ id: 10, status: "pending" }, { id: 11, status: "confirmed" }] },
  });
  await page.goto("/login");
  await page.getByRole("button", { name: "Xabarlar" }).click();
  await expect(page.getByText("Bron so'rovi yuborildi")).toHaveCount(1);
  await expect(page.getByText("Bron tasdiqlandi")).toHaveCount(1);
});
