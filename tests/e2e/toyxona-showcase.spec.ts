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

test("Yakka Saroy sahifasi: ilova ichidagi video, 10 ta rasm va tavsif", async ({ page }) => {
  const yakka = { ...hallDetail, venue: { ...hallDetail.venue, id: 25, name: "Yakka Saroy", description: null } };
  await setup(page, { "GET /api/v1/venues/25": { body: yakka } });
  await page.goto("/toyxona/25");
  await expect(page.getByText(/muhtasham banket zalidir/)).toBeVisible();
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(10);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /00-yangi-fasad\.webp/);
  // Oqshom kabi: video bosh qismda o'zi o'ynaydi, galereyada boshqaruv bilan
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", "/videos/venues/yakka-saroy/01-zal.mp4");
  await expect(page.getByLabel("1-video")).toHaveCount(1);
  await page.getByRole("button", { name: "Kattalashtirib ko‘rish" }).click();
  await expect(page.getByRole("dialog").locator("video").first()).toHaveAttribute("src", "/videos/venues/yakka-saroy/01-zal.mp4");
});

test("Diamond Banquet Hall sahifasi: video, 6 ta rasm va tavsif", async ({ page }) => {
  // CDN'ga chiqmaslik uchun: so'rov javobsiz qoladi
  await page.route(/cdn\.toylar\.uz/, () => {});
  const diamond = { ...hallDetail, venue: { ...hallDetail.venue, id: 27, name: "Diamond Banquet Hall", description: null } };
  await setup(page, { "GET /api/v1/venues/27": { body: diamond } });
  await page.goto("/toyxona/27");
  await expect(page.getByText(/zamonaviy premium toifali to‘yxona/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /Pu725OsyzIU\.mp4/);
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(6);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /diamond\/01-fasad\.webp/);
});

test("Salom Restaurant sahifasi: 4 ta video, 5 ta rasm va tavsif", async ({ page }) => {
  await page.route(/cdn\.toylar\.uz/, () => {});
  const salom = { ...hallDetail, venue: { ...hallDetail.venue, id: 28, name: "Salom Restaurant", description: null } };
  await setup(page, { "GET /api/v1/venues/28": { body: salom } });
  await page.goto("/toyxona/28");
  await expect(page.getByText(/zamonaviy banket majmuasi/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /6S23TLIjGUn\.mp4/);
  await expect(page.getByLabel(/-video$/)).toHaveCount(4);
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(5);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /salom\/01-fasad\.webp/);
});

test("Saroy Event Hall sahifasi: 3 ta video, 5 ta rasm va tavsif", async ({ page }) => {
  await page.route(/cdn\.toylar\.uz/, () => {});
  const saroy = { ...hallDetail, venue: { ...hallDetail.venue, id: 29, name: "Saroy Event Hall", description: null } };
  await setup(page, { "GET /api/v1/venues/29": { body: saroy } });
  await page.goto("/toyxona/29");
  await expect(page.getByText(/Saroy Event Hall jamoasi/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /pS1kZW2sHx4\.mp4/);
  await expect(page.getByLabel(/-video$/)).toHaveCount(3);
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(5);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /saroy-event-hall\/01-fasad\.webp/);
});

test("Rohat Restoran sahifasi: 4 ta video (hammasi mp4), 5 ta rasm va tavsif", async ({ page }) => {
  await page.route(/cdn\.toylar\.uz/, () => {});
  const rohat = { ...hallDetail, venue: { ...hallDetail.venue, id: 30, name: "Rohat Restoran", description: null } };
  await setup(page, { "GET /api/v1/venues/30": { body: rohat } });
  await page.goto("/toyxona/30");
  await expect(page.getByText(/mehmondo‘stlik an’analari/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /ewBOEFxOwJu\.mp4/);
  await expect(page.getByLabel(/-video$/)).toHaveCount(4);
  await expect(page.locator('video[src*=".mov"]')).toHaveCount(0);
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(5);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /rohat\/01-fasad\.webp/);
});

test("Renaissance Tashkent sahifasi: mp4 video, 8 ta rasm va tavsif", async ({ page }) => {
  const ren = { ...hallDetail, venue: { ...hallDetail.venue, id: 31, name: "Renaissance Tashkent", description: null } };
  await setup(page, { "GET /api/v1/venues/31": { body: ren } });
  await page.goto("/toyxona/31");
  await expect(page.getByText(/nafis banket zali/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", "/videos/venues/renaissance/01-video.mp4");
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(8);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /renaissance\/01-fasad\.webp/);
});

test("Turkiston sahifasi: 9 ta rasm va tavsif", async ({ page }) => {
  const turk = { ...hallDetail, venue: { ...hallDetail.venue, id: 32, name: "Turkiston", description: null } };
  await setup(page, { "GET /api/v1/venues/32": { body: turk } });
  await page.goto("/toyxona/32");
  await expect(page.getByText(/Sharqona mehmondo‘stlik/)).toBeVisible();
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(9);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /turkiston\/01-fasad\.webp/);
});

test("Yashnobod Restaurant sahifasi: video, 4 ta rasm va tavsif", async ({ page }) => {
  const y = { ...hallDetail, venue: { ...hallDetail.venue, id: 33, name: "Yashnobod Restaurant", description: null } };
  await setup(page, { "GET /api/v1/venues/33": { body: y } });
  await page.goto("/toyxona/33");
  await expect(page.getByText(/ixtisoslashgan zamonaviy banket restorani/)).toBeVisible();
  await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /we4gJZ3rqzl\.mp4/);
  await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(4);
  await expect(page.getByRole("img", { name: "1-rasm" })).toHaveAttribute("src", /yashnobod\/01-fasad\.webp/);
});

test.describe("to'yxona kartasi: ish vaqti va qo'shimcha ma'lumotlar", () => {
  const detail = {
    ...versalDetail,
    venue: { ...versalDetail.venue, min_advance_booking_days: 0, requires_deposit: false },
    amenities: [{ id: 1, slug: "parking", name: "Keng avtoturargoh", icon_url: null, sort_order: 1 }],
  };
  const item = { ...versalItem, reviews_count: 0, rating_avg: "0", requires_deposit: false, distance_m: null };

  async function open(page: Page, utc: string) {
    await page.clock.setFixedTime(new Date(utc));
    await setup(page, {
      "GET /api/v1/venues/search": { body: pageOf([item]) },
      "GET /api/v1/venues/31": { body: detail },
      "GET /api/v1/venues/31/availability": { body: { venue_id: 31, dates: ["2026-12-02", "2026-12-03"] } },
      "GET /api/v1/regions": { body: [{ id: 1, name: "Toshkent shahri", code: "UZ-TK" }] },
      "GET /api/v1/regions/1/districts": {
        body: [{ id: 1, region_id: 1, name: "Shayxontohur tumani", latitude: "41.3", longitude: "69.2" }],
      },
    });
    await page.goto("/");
    await page.getByRole("button", { name: "To'yxonalar", exact: true }).first().click();
  }

  test("eng ko'p sig'im, manzil, bo'sh sana, belgilar, 'Yangi'", async ({ page }) => {
    await open(page, "2026-12-02T09:00:00Z"); // Toshkent 14:00
    // To'yxona kartasida ochiq/yopiq holati yo'q, sig'im — faqat eng ko'pi
    await expect(page.getByTestId("venue-status")).toHaveCount(0);
    const info = page.getByTestId("hall-info").first();
    await expect(info).toContainText("500 kishigacha");
    await expect(info).not.toContainText("100–500");
    // Kartada tuman (Toshkent shahri nomisiz), ko'cha nomi emas (ko'cha — to'yxona sahifasida)
    await expect(info).toContainText("Shayxontohur");
    await expect(info).not.toContainText("Toshkent");
    await expect(info).not.toContainText("Amir Temur");
    await expect(info).toContainText("Eng yaqin bo'sh sana: 4-dekabr");
    // Belgilar rasm ustida
    const chips = page.getByTestId("hall-chips").first();
    await expect(chips).toContainText("Depozitsiz");
    await expect(chips).toContainText("Keng avtoturargoh");
    await expect(page.getByText("Yangi", { exact: true }).first()).toBeVisible();
    await expect(info).toContainText("250 000");
  });

  test("ixcham karta: rasmlar suriladi, narx bo'lmasa 'Narx so'rov bo'yicha', ♡ saqlaydi", async ({ page }) => {
    const photos = [1, 2, 3].map((i) => ({ id: i, url: `/images/venues/versal/0${i}.webp`, sort_order: i, is_cover: i === 1 }));
    await page.clock.setFixedTime(new Date("2026-12-02T09:00:00Z"));
    const api = await setup(page, {
      "GET /api/v1/venues/search": { body: pageOf([{ ...item, base_price: null }]) },
      "GET /api/v1/venues/31": { body: { ...detail, photos } },
      "GET /api/v1/venues/31/availability": { body: { venue_id: 31, dates: [] } },
      "GET /api/v1/regions": { body: [] },
      "GET /api/v1/favorites": { body: [] },
      "POST /api/v1/favorites": { body: { venue_id: 31, is_favorite: true } },
    });
    await page.goto("/");
    await page.getByRole("button", { name: "To'yxonalar", exact: true }).first().click();

    await expect(page.getByTestId("card-photos").first().getByRole("img")).toHaveCount(3);
    await expect(page.getByText("Narx so'rov bo'yicha")).toBeVisible();

    const heart = page.getByTestId("favorite-toggle").first();
    await expect(heart).toHaveAttribute("aria-pressed", "false");
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(api.find("POST /api/v1/favorites")?.body).toMatchObject({ venue_id: 31 });
    // ♡ bosilganda to'yxona sahifasiga o'tilmaydi
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("Oqshom: videolar galereya boshida, keyin 6 ta rasm", () => {
  const oqshom = { ...hallDetail, venue: { ...hallDetail.venue, id: 26, name: "Oqshom", description: null } };

  test("birinchi bo'lib video, tavsif va rasmlar", async ({ page }) => {
    // CDN'ga chiqmaslik uchun: so'rov javobsiz qoladi (video "yuklanmoqda" holatida)
    await page.route("https://cdn.toylar.uz/**", () => {});
    await setup(page, { "GET /api/v1/venues/26": { body: oqshom } });
    await page.goto("/toyxona/26");
    await expect(page.getByText(/zamonaviy banket zali/)).toBeVisible();
    await expect(page.getByTestId("venue-video")).toHaveAttribute("src", /Rpis9sabhmE\.mp4/);
    await expect(page.getByLabel(/-video$/)).toHaveCount(3);
    await expect(page.getByRole("img", { name: /-rasm$/ })).toHaveCount(6);
  });

  test("video ochilmasa — rasm ko'rsatiladi", async ({ page }) => {
    await page.route("https://cdn.toylar.uz/**", (route) => route.abort());
    await setup(page, { "GET /api/v1/venues/26": { body: oqshom } });
    await page.goto("/toyxona/26");
    await expect(page.getByRole("img", { name: "Oqshom" })).toHaveAttribute("src", /oqshom\/01-fasad\.webp/);
    await expect(page.getByTestId("venue-video")).toHaveCount(0);
  });
});

test("rasm ustiga bosilsa — to'liq ekran galereya: surish, kattalashtirish, yopish", async ({ page }) => {
  await setup(page, { "GET /api/v1/venues/31": { body: versalDetail } });
  await page.goto("/toyxona/31");
  await page.getByRole("button", { name: "Kattalashtirib ko‘rish" }).click();
  const viewer = page.getByRole("dialog", { name: "Galereya" });
  await expect(viewer.getByText("1 / 10")).toBeVisible();
  await viewer.getByTestId("viewer-slide").nth(1).scrollIntoViewIfNeeded();
  await expect(viewer.getByText("2 / 10")).toBeVisible();
  await viewer.getByRole("button", { name: "Kattalashtirish" }).click();
  await expect(viewer.getByRole("button", { name: "Kichraytirish" })).toBeVisible();
  await viewer.getByRole("button", { name: "Yopish" }).click();
  await expect(viewer).toHaveCount(0);
});

test("Oqshom: video ovoz tugmasi bor, galereyada video boshqaruv bilan", async ({ page }) => {
  await page.route("https://cdn.toylar.uz/**", () => {});
  const oqshom = { ...hallDetail, venue: { ...hallDetail.venue, id: 26, name: "Oqshom", description: null } };
  await setup(page, { "GET /api/v1/venues/26": { body: oqshom } });
  await page.goto("/toyxona/26");
  await expect(page.getByRole("button", { name: /Ovozni (yoqish|o‘chirish)/ })).toBeVisible();
  await page.getByRole("button", { name: "Kattalashtirib ko‘rish" }).click();
  const viewer = page.getByRole("dialog", { name: "Galereya" });
  await expect(viewer.getByText("1 / 9")).toBeVisible();
  await expect(viewer.locator("video").first()).toHaveAttribute("controls", "");
});
