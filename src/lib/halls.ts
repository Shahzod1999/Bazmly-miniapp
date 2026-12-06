/*
 * Zallar ro'yxati (nomi va sig'imi). Hamkor panel zallarni saqlaganda ochiq `venue.tagline` ga
 * "Kichik zal 150 · Katta zal 500" ko'rinishida yozadi — mijoz uchun zal endpointi backend'da hali yo'q
 * (docs/backend-hall-availability.md). Format mos kelmasa — null (oddiy tagline sifatida qoladi).
 */
export interface HallInfo {
  key: string;
  name: string;
  capacity: number;
}

const KEYS: Record<string, string> = { "kichik zal": "kichik", "katta zal": "katta" };

export function parseHallsTagline(tagline: string | null | undefined): HallInfo[] | null {
  const text = tagline?.trim();
  if (!text) return null;
  const halls: HallInfo[] = [];
  for (const part of text.split("·")) {
    const m = part.trim().match(/^(.+?)\s+(\d{1,4})$/);
    if (!m) return null;
    const name = m[1].trim();
    halls.push({ key: KEYS[name.toLowerCase()] ?? `zal-${halls.length + 1}`, name, capacity: Number(m[2]) });
  }
  return halls.length ? halls.sort((a, b) => a.capacity - b.capacity) : null;
}
