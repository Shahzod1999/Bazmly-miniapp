import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "../fixtures/mock-api";

/** Telegram SDK o'rnini bosuvchi: requestFullscreen chaqiruvlari sanaladi, hodisalar testdan yuboriladi */
async function openInTelegram(page: Page, opts: { platform?: string; version?: string; ignoreFirst?: number; staleFullscreen?: boolean; fail?: string } = {}) {
  const { platform = "ios", version = "8.0", ignoreFirst = 0, staleFullscreen = false, fail = "" } = opts;
  await page.route("https://telegram.org/js/telegram-web-app.js*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `(() => { const h = {}; const fire = (e, d) => (h[e] || []).slice().forEach((f) => f(d)); const btn = new Proxy({}, { get: () => () => {} });
      const w = window.Telegram = { WebApp: { initData: "query_id=A&hash=b", initDataUnsafe: {}, version: ${JSON.stringify(version)}, platform: ${JSON.stringify(platform)}, colorScheme: "light", themeParams: {},
        viewportHeight: 700, viewportStableHeight: 700, safeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 }, contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 }, isFullscreen: ${staleFullscreen},
        ready() {}, expand() {}, disableVerticalSwipes() {}, setHeaderColor() {}, setBackgroundColor() {}, isVersionAtLeast(v) { return parseFloat(${JSON.stringify(version)}) >= parseFloat(v); },
        onEvent(e, f) { (h[e] = h[e] || []).push(f); }, offEvent(e, f) { h[e] = (h[e] || []).filter((x) => x !== f); },
        requestFullscreen() { window.__fs = (window.__fs || 0) + 1; if (window.__fs <= ${ignoreFirst}) return; if (${JSON.stringify(fail)}) return fire("fullscreenFailed", { error: ${JSON.stringify(fail)} });
          this.isFullscreen = true; this.safeAreaInset = { top: 59, bottom: 34, left: 0, right: 0 }; this.contentSafeAreaInset = { top: 44, bottom: 0, left: 0, right: 0 }; fire("fullscreenChanged"); },
        BackButton: btn, MainButton: btn, HapticFeedback: btn } };
      window.__fire = fire; })();`,
    })
  );
  await mockApi(page, {});
  await page.goto("/");
}
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __fs?: number }).__fs ?? 0);
const fire = (page: Page, event: string) => page.evaluate((e) => (window as unknown as { __fire: (e: string) => void }).__fire(e), event);
const safeTop = (page: Page) => page.evaluate(() => document.documentElement.style.getPropertyValue("--tg-safe-top"));

test("to'liq ekran ochilishda so'raladi va xavfsiz zona yangilanadi", async ({ page }) => {
  await openInTelegram(page);
  await expect.poll(() => safeTop(page)).toBe("103px");
  await page.waitForTimeout(2500);
  expect(await calls(page)).toBe(1);
});

test("Telegram birinchi so'rovlarni e'tiborsiz qoldirsa, qaytariladi", async ({ page }) => {
  await openInTelegram(page, { ignoreFirst: 2 });
  await expect.poll(() => safeTop(page)).toBe("103px");
  expect(await calls(page)).toBe(3);
});

test("SDK'dagi eskirgan isFullscreen so'rovni to'xtatmaydi", async ({ page }) => {
  await openInTelegram(page, { staleFullscreen: true });
  await expect.poll(() => calls(page)).toBe(1);
});

test("ilova yig'ilib qayta ochilsa yoki to'liq ekrandan chiqib qolsa, tiklanadi", async ({ page }) => {
  await openInTelegram(page);
  await expect.poll(() => calls(page)).toBe(1);
  await fire(page, "activated");
  await expect.poll(() => calls(page)).toBe(2);
  await page.evaluate(() => {
    (window as unknown as { Telegram: { WebApp: { isFullscreen: boolean } } }).Telegram.WebApp.isFullscreen = false;
  });
  await fire(page, "fullscreenChanged");
  await expect.poll(() => calls(page)).toBe(3);
});

test("qo'llab-quvvatlanmasa bir marta so'raladi; kompyuter va eski Telegram'da so'ralmaydi", async ({ page, context }) => {
  await openInTelegram(page, { fail: "UNSUPPORTED" });
  await page.waitForTimeout(2500);
  expect(await calls(page)).toBe(1);
  for (const opts of [{ platform: "tdesktop" }, { platform: "macos" }, { version: "7.10" }]) {
    const other = await context.newPage();
    await openInTelegram(other, opts);
    await other.waitForTimeout(700);
    expect(await calls(other)).toBe(0);
    await other.close();
  }
});
