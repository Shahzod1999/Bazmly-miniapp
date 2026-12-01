// To'yxona menyu paketlari uchun UI turlari.
// Ma'lumot: GET /api/v1/venues/{id}/catering (CateringPackageRead) → toMenuPackage().
import { tr } from "@/lib/i18n";
import type { CateringPackageRead } from "@/lib/api";

export interface DishSpot {
  /** Rasmdagi taom nomi */
  label: string;
  /** Rasm kengligiga nisbatan foiz (0–100) */
  x: number;
  /** Rasm balandligiga nisbatan foiz (0–100) */
  y: number;
}

export interface PackagePhoto {
  src: string;
  caption: string;
  /** Raqamli belgilar bo'lmagan rasmlar uchun qisqa izoh */
  note?: string;
  /** Faqat butun stol rasmlarida: rasmdagi taomlar */
  spots?: DishSpot[];
}

/** Dasturxon bo'limi; label null — bo'limga ajratilmagan taomlar */
export interface DishGroup {
  label: string | null;
  dishes: string[];
}

export interface MenuPackage {
  id: string;
  name: string;
  tagline: string;
  pricePerGuest: number;
  /** 0 — cheklov yo'q */
  minGuests: number;
  /** Bitta stol necha kishilik (rasm ustidagi belgi uchun) */
  tableSize?: number;
  popular?: boolean;
  photos: PackagePhoto[];
  /** Taomlar bo'limlar bo'yicha (kartada shunday ko'rinadi) */
  groups: DishGroup[];
  /** Barcha taomlar, bo'limsiz — soni va solishtirish uchun */
  items: string[];
}

/** true = bor, false = yo'q, string = qiymat */
export type CompareValue = boolean | string;

export interface CompareRow {
  label: string;
  values: CompareValue[];
}


/** Hamkor paneldagi "Dasturxon tuzash" bo'limlari (bazmly-business: catering-packages.tsx SECTIONS bilan bir xil) */
const SECTIONS = ["Mevalar", "Assorti", "Salatlar", "Asosiy taom", "Shirinliklar", "Ichimliklar"];

/**
 * Panel har bo'limni bitta qator qilib saqlaydi: "Mevalar: Uzum, Anor".
 * Bo'lim nomi bilan boshlanmagan qator — bitta taom (eski paketlar).
 */
export function parseGroups(items: CateringPackageRead["items"]): DishGroup[] {
  const lines = (Array.isArray(items) ? items : [items ?? ""]).flatMap((x) => x.split(/\r?\n/));
  const bySection = new Map<string, string[]>();
  const other: string[] = [];
  const add = (list: string[], dish: string) => {
    const name = dish.replace(/\s+/g, " ").trim();
    if (name && !list.some((x) => x.toLowerCase() === name.toLowerCase())) list.push(name);
  };
  for (const raw of lines) {
    const line = raw.replace(/^[\s•\-–*]+/, "").trim();
    const colon = line.indexOf(":");
    const head = colon > 0 ? line.slice(0, colon).trim().toLowerCase() : "";
    const section = SECTIONS.find((s) => s.toLowerCase() === head);
    if (!section) {
      add(other, line);
      continue;
    }
    const list = bySection.get(section) ?? [];
    for (const dish of line.slice(colon + 1).split(",")) add(list, dish);
    bySection.set(section, list);
  }
  const groups: DishGroup[] = SECTIONS.map((label) => ({ label, dishes: bySection.get(label) ?? [] }));
  return [...groups, { label: null, dishes: other }].filter((g) => g.dishes.length > 0);
}

/** Backend paketini UI shakliga o'tkazish (faqat backend bergan ma'lumot) */
export function toMenuPackage(raw: CateringPackageRead): MenuPackage {
  const tableSize = raw.table_size && raw.table_size > 0 ? raw.table_size : undefined;
  const groups = parseGroups(raw.items);
  return {
    id: raw.key,
    name: raw.name,
    tagline: raw.description?.trim() ?? "",
    pricePerGuest: Number(raw.price_per_guest) || 0,
    minGuests: raw.min_guests && raw.min_guests > 0 ? raw.min_guests : 0,
    tableSize,
    popular: Boolean(raw.is_popular),
    groups,
    items: groups.flatMap((g) => g.dishes),
    photos: (raw.photos ?? [])
      .filter((p) => p.url)
      .map((p) => ({
        src: p.url,
        caption: p.caption?.trim() || (tableSize ? tr("To'liq stol · {0} kishilik", tableSize) : raw.name),
        spots: (p.spots ?? []).filter((s) => s.label && s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100),
      })),
  };
}

/** Solishtirish jadvali: narx, minimal mehmon va paketlardagi taomlar (bor / yo'q) */
export function compareRows(packages: MenuPackage[]): CompareRow[] {
  const rows: CompareRow[] = [
    { label: tr("1 kishi narxi"), values: packages.map((p) => new Intl.NumberFormat("ru-RU").format(p.pricePerGuest).replace(/\u00a0/g, " ")) },
  ];
  if (packages.some((p) => p.minGuests > 0)) {
    rows.push({ label: tr("Kamida mehmon"), values: packages.map((p) => (p.minGuests > 0 ? String(p.minGuests) : false)) });
  }
  // Har taom — alohida qator; tartib bo'limlar bo'yicha (barcha paketlarning mevalari, keyin assortilari, ...)
  const seen = new Map<string, string>();
  for (const label of [...SECTIONS, null]) {
    for (const p of packages) {
      for (const dish of p.groups.find((g) => g.label === label)?.dishes ?? []) {
        if (!seen.has(dish.toLowerCase())) seen.set(dish.toLowerCase(), dish);
      }
    }
  }
  for (const [key, label] of seen) {
    rows.push({ label, values: packages.map((p) => p.items.some((i) => i.toLowerCase() === key)) });
  }
  return rows;
}
