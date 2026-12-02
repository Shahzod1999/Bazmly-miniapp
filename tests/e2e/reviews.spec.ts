import { expect, test } from "@playwright/test";
import { hallDetail, page as pageOf } from "../fixtures/data";
import { mockApi, mockTelegram, signIn } from "../fixtures/mock-api";

const review = {
  id: 1, rating: 5, comment: "Zal juda chiroyli, xizmat a'lo darajada!", is_verified: true, published_at: "2026-11-20T10:00:00Z",
  author: { id: 9, first_name: "Dilnoza", last_name: "R.", avatar_url: null },
};

test.beforeEach(async ({ page }) => {
  await mockTelegram(page);
});

test("to'yxona: reyting bosilsa sharhlar oynasi, pastda izoh yozish", async ({ page }) => {
  await mockApi(page, {
    ...(await signIn(page)),
    "GET /api/v1/venues/20": { body: hallDetail },
    "GET /api/v1/venues/20/reviews": { body: pageOf([review]) },
    "GET /api/v1/reviews/venue/20/aggregate": { body: { venue_id: 20, average: "4.80", count: 33 } },
  });
  await page.goto("/toyxona/20");
  await page.getByRole("button", { name: /ta sharh/ }).click();
  const sheet = page.getByRole("dialog", { name: "Sharhlar" });
  await expect(sheet.getByText("Dilnoza R.")).toBeVisible();
  await expect(sheet.getByText("4,8 (33)")).toBeVisible();
  await expect(sheet.getByPlaceholder("Izoh yozing...")).toBeVisible();
  await expect(sheet.getByRole("radio")).toHaveCount(5);
});

test("sharh yuborish: yakunlangan bron bilan POST /reviews", async ({ page }) => {
  const api = await mockApi(page, {
    ...(await signIn(page)),
    "GET /api/v1/venues/20": { body: hallDetail },
    "GET /api/v1/venues/20/reviews": { body: pageOf([]) },
    "GET /api/v1/bookings": { body: [{ id: 77, venue_id: 20, status: "completed", booking_date: "2026-11-01" }, { id: 78, venue_id: 20, status: "pending", booking_date: "2026-12-20" }] },
    "POST /api/v1/reviews": { body: { id: 5, user_id: 1, venue_id: 20, booking_id: 77, rating: 4, comment: "Yaxshi", is_verified: true, status: "pending", published_at: null } },
  });
  await page.goto("/toyxona/20");
  await page.getByRole("button", { name: /ta sharh/ }).click();
  const sheet = page.getByRole("dialog", { name: "Sharhlar" });
  await expect(sheet.getByText(/Hozircha sharhlar yo'q/)).toBeVisible();
  await sheet.getByRole("radio", { name: "4 yulduz" }).click();
  await sheet.getByPlaceholder("Izoh yozing...").fill("Yaxshi");
  await sheet.getByRole("button", { name: "Yuborish" }).click();
  await expect.poll(() => api.find("POST /api/v1/reviews")?.body).toEqual({ booking_id: 77, rating: 4, comment: "Yaxshi" });
  await expect(page.getByText("Sharhingiz yuborildi, tekshiruvdan so'ng chiqadi")).toBeVisible();
});

test("yakunlangan bron bo'lmasa — tushuntirish, so'rov yuborilmaydi", async ({ page }) => {
  const api = await mockApi(page, {
    ...(await signIn(page)),
    "GET /api/v1/venues/20": { body: hallDetail },
    "GET /api/v1/venues/20/reviews": { body: pageOf([]) },
    "GET /api/v1/bookings": { body: [] },
  });
  await page.goto("/toyxona/20");
  await page.getByRole("button", { name: /ta sharh/ }).click();
  const sheet = page.getByRole("dialog", { name: "Sharhlar" });
  await sheet.getByRole("radio", { name: "5 yulduz" }).click();
  await sheet.getByRole("button", { name: "Yuborish" }).click();
  await expect(page.getByText("Sharh shu yerdagi bron yakunlangandan keyin yoziladi")).toBeVisible();
  expect(api.find("POST /api/v1/reviews")).toBeUndefined();
});
