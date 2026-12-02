import { useEffect, useState } from "react";
import type { VenueWorkingHoursRead } from "@/lib/api/types";

/*
 * "Ochiq / Yopiq" — ish vaqtidan Toshkent vaqti (Asia/Tashkent, UTC+5) bo'yicha hisoblanadi.
 * Backend `is_open_now` ni UTC bilan hisoblayotgani aniqlandi (10:00–23:00 ishlaydigan to'yxona 12:54 da "yopiq"),
 * shuning uchun ish vaqti ma'lum bo'lsa mini ilova o'zi hisoblaydi va har daqiqada yangilaydi:
 * hamkor panelga kirmasa ham holat real vaqtda o'zgaradi. Ish vaqti yo'q bo'lsa — backend qiymati.
 */

const TZ = "Asia/Tashkent";

/** Toshkent vaqti bo'yicha hafta kuni (0 = dushanba) va kun boshidan daqiqalar */
function tashkentClock(now: Date): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { weekday: weekday < 0 ? 0 : weekday, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const toMinutes = (t: string | null) => {
  if (!t) return null;
  const [h, m] = t.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

/** Ish vaqti bo'yicha hozir ochiqmi. `closes_at` 00:00 — yarim tun; yopilish ochilishdan oldin bo'lsa — ertasi kunga o'tadi. */
export function isOpenAt(hours: VenueWorkingHoursRead[], now: Date): boolean {
  const { weekday, minutes } = tashkentClock(now);
  const day = (wd: number) => hours.find((h) => h.weekday === wd);
  const span = (h: VenueWorkingHoursRead | undefined) => {
    if (!h || h.is_closed) return null;
    const open = toMinutes(h.opens_at);
    const close = toMinutes(h.closes_at);
    if (open === null || close === null) return null;
    // 24 soat yoki ertasi kunga o'tadigan ish vaqti
    return { open, close: close <= open ? close + 24 * 60 : close };
  };
  const today = span(day(weekday));
  if (today && minutes >= today.open && minutes < today.close) return true;
  // Kechagi tungi ish vaqti bugunga o'tgan bo'lishi mumkin (masalan 18:00–02:00)
  const yesterday = span(day((weekday + 6) % 7));
  return Boolean(yesterday && yesterday.close > 24 * 60 && minutes < yesterday.close - 24 * 60);
}

/** Ish vaqti bo'lsa — hisoblangan, bo'lmasa backend qiymati */
export function openNow(hours: VenueWorkingHoursRead[] | null | undefined, fallback: boolean, now = new Date()): boolean {
  return hours && hours.length > 0 ? isOpenAt(hours, now) : fallback;
}

/** Har daqiqa boshida yangilanadigan joriy vaqt */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    return () => clearTimeout(timer);
  }, []);
  return now;
}

/** Komponentlar uchun: real vaqtdagi ochiq/yopiq holati */
export function useOpenNow(hours: VenueWorkingHoursRead[] | null | undefined, fallback: boolean): boolean {
  const now = useNow();
  return openNow(hours, fallback, now);
}

export type HoursStatus =
  | { open: true; allDay: boolean; closesAt: string; closingSoon: boolean }
  | { open: false; opensAt: string; inDays: number; weekday: number }
  | null;

const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * Kartadagi ish vaqti: ochiq bo'lsa — qachon yopiladi (1 soatdan kam qolsa closingSoon),
 * yopiq bo'lsa — qachon ochiladi (bugun / ertaga / hafta kuni). Ish vaqti yo'q bo'lsa — null.
 */
export function hoursStatus(hours: VenueWorkingHoursRead[] | null | undefined, now: Date): HoursStatus {
  if (!hours?.length) return null;
  const { weekday, minutes } = tashkentClock(now);
  const day = (wd: number) => hours.find((h) => h.weekday === wd);
  const span = (h: VenueWorkingHoursRead | undefined) => {
    if (!h || h.is_closed) return null;
    const open = toMinutes(h.opens_at);
    const close = toMinutes(h.closes_at);
    if (open === null || close === null) return null;
    return { open, close: close <= open ? close + 24 * 60 : close, allDay: close === open };
  };
  const today = span(day(weekday));
  if (today && minutes >= today.open && minutes < today.close) {
    return { open: true, allDay: today.allDay, closesAt: hhmm(today.close), closingSoon: !today.allDay && today.close - minutes <= 60 };
  }
  const yesterday = span(day((weekday + 6) % 7));
  if (yesterday && yesterday.close > 24 * 60 && minutes < yesterday.close - 24 * 60) {
    const left = yesterday.close - 24 * 60 - minutes;
    return { open: true, allDay: yesterday.allDay, closesAt: hhmm(yesterday.close), closingSoon: !yesterday.allDay && left <= 60 };
  }
  if (today && minutes < today.open) return { open: false, opensAt: hhmm(today.open), inDays: 0, weekday };
  for (let i = 1; i <= 7; i++) {
    const wd = (weekday + i) % 7;
    const s = span(day(wd));
    if (s) return { open: false, opensAt: hhmm(s.open), inDays: i, weekday: wd };
  }
  return null;
}

/** Toshkent bo'yicha bugungi sana: "2026-12-02" */
export function tashkentToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
