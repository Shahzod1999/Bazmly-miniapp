// To'yxona menyu paketlari uchun UI turlari.
// Ma'lumot: GET /api/v1/venues/{id}/catering (CateringPackageRead) → toMenuPackage().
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
  items: string[];
}

/** true = bor, false = yo'q, string = qiymat */
export type CompareValue = boolean | string;

export interface CompareRow {
  label: string;
  values: CompareValue[];
}


function parseItems(items: CateringPackageRead["items"]): string[] {
  const list = Array.isArray(items) ? items : (items ?? "").split(/\r?\n|;/);
  return list.map((x) => x.replace(/^[\s•\-–*]+/, "").trim()).filter(Boolean);
}

/** Backend paketini UI shakliga o'tkazish (faqat backend bergan ma'lumot) */
export function toMenuPackage(raw: CateringPackageRead): MenuPackage {
  const tableSize = raw.table_size && raw.table_size > 0 ? raw.table_size : undefined;
  return {
    id: raw.key,
    name: raw.name,
    tagline: raw.description?.trim() ?? "",
    pricePerGuest: Number(raw.price_per_guest) || 0,
    minGuests: raw.min_guests && raw.min_guests > 0 ? raw.min_guests : 0,
    tableSize,
    popular: Boolean(raw.is_popular),
    items: parseItems(raw.items),
    photos: (raw.photos ?? [])
      .filter((p) => p.url)
      .map((p) => ({
        src: p.url,
        caption: p.caption?.trim() || (tableSize ? `To'liq stol · ${tableSize} kishilik` : raw.name),
        spots: (p.spots ?? []).filter((s) => s.label && s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100),
      })),
  };
}

/** Solishtirish jadvali: narx, minimal mehmon va paketlardagi taomlar (bor / yo'q) */
export function compareRows(packages: MenuPackage[]): CompareRow[] {
  const rows: CompareRow[] = [
    { label: "1 kishi narxi", values: packages.map((p) => new Intl.NumberFormat("ru-RU").format(p.pricePerGuest).replace(/\u00a0/g, " ")) },
  ];
  if (packages.some((p) => p.minGuests > 0)) {
    rows.push({ label: "Kamida mehmon", values: packages.map((p) => (p.minGuests > 0 ? String(p.minGuests) : false)) });
  }
  const seen = new Map<string, string>();
  for (const p of packages) for (const item of p.items) if (!seen.has(item.toLowerCase())) seen.set(item.toLowerCase(), item);
  for (const [key, label] of seen) {
    rows.push({ label, values: packages.map((p) => p.items.some((i) => i.toLowerCase() === key)) });
  }
  return rows;
}
