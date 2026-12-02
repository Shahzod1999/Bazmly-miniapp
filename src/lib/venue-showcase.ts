import type { VenueDetailRead, VenueListItem, VenuePhotoRead } from "@/lib/api/types";

/*
 * Vaqtinchalik vitrina: backend'da hali rasm yoki tavsif kiritilmagan hamkor to'yxonalar uchun ilova ichidagi
 * rasmlar va matn. Backend'da rasm yoki tavsif bo'lsa, o'shalar ishlatiladi (bu yerdagi qiymat faqat bo'sh
 * maydonni to'ldiradi). Hamkor panelda kiritilgach, shu to'yxonani bu ro'yxatdan olib tashlash mumkin.
 */

interface Showcase {
  /** Nomni solishtirish uchun kichik harf, faqat harf va raqam */
  names: string[];
  photos: string[];
  description: string;
}

const SHOWCASES: Showcase[] = [
  {
    names: ["versal", "vercal", "versai", "versailles"],
    photos: [
      "01-bino",
      "02-kirish",
      "03-gumbazli-zal",
      "04-gullar",
      "05-zal",
      "06-sahna",
      "07-stollar",
      "08-dasturxon",
      "09-qizil-zal",
      "10-tayyorgarlik",
    ].map((f) => `/images/venues/versal/${f}.webp`),
    description: `Biz haqimizda

Toshkent shahridagi premium toifadagi banket zali bo‘lib, hashamat, nafislik va yuqori darajadagi xizmatni birlashtirgan tantanalar maskanidir. Bu yerda har bir to‘y va maxsus tadbir o‘ziga xos muhitda, barcha detallarga e’tibor qaratilgan holda tashkil etiladi.

Keng va shinam zallar, nafis interyer, zamonaviy bezaklar, yuqori darajadagi xizmat ko‘rsatish hamda mualliflik taomlari mehmonlar uchun unutilmas taassurot yaratishga yordam beradi. Versal turli ko‘lamdagi tadbirlarni — kichik va oilaviy marosimlardan tortib katta va tantanali bayramlargacha o‘tkazish imkonini beradi.

Tadbirning umumiy konsepsiyasidan tortib bezak, xizmat ko‘rsatish va taomlargacha bo‘lgan har bir jihatga alohida e’tibor qaratiladi. Versal — muhim kunlarni chiroyli xotiralarga aylantirish uchun mo‘ljallangan zamonaviy va hashamatli makon.`,
  },
  {
    names: ["yakkasaroy", "yakkasaroi", "yakkasaray"],
    photos: [
      "01-tungi-fasad",
      "02-binafsha-fasad",
      "03-kunduzgi-fasad",
      "04-uzun-zal",
      "05-qandillar",
      "06-gumbazli-zal",
      "07-gulli-sahna",
      "08-stollar",
      "09-dumaloq-deraza",
      "10-raqs-shou",
      "11-tadbir",
    ].map((f) => `/images/venues/yakka-saroy/${f}.webp`),
    description: `«Yakka Saroy» — bu unutilmas voqealar uchun maxsus yaratilgan muhtasham banket zalidir. To‘y, tug‘ilgan kun, nahorgi osh yoki korporativ tadbir bo‘lishidan qat’i nazar — bu yerda bayramingiz mukammal o‘tishi uchun har bir detal e’tiborga olingan. Nafis interyer, yuqori darajadagi servis hamda o‘zgacha ko‘rinishda tortiq qilinadigan nafis taomlar siz orzu qilgan muhitni yaratadi.`,
  },
];

const normalize = (name: string | null | undefined) => (name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

function findShowcase(name: string | null | undefined): Showcase | null {
  const key = normalize(name);
  if (!key) return null;
  return SHOWCASES.find((s) => s.names.includes(key)) ?? null;
}

/** Ro'yxat kartasi: muqova bo'sh bo'lsa vitrinadagi birinchi rasm */
export function withShowcaseListItem(item: VenueListItem): VenueListItem {
  if (item.cover_url) return item;
  const s = findShowcase(item.name);
  return s ? { ...item, cover_url: s.photos[0] } : item;
}

/** To'yxona sahifasi: rasmlar va tavsif bo'sh bo'lsa vitrinadagilar */
export function withShowcaseDetail(detail: VenueDetailRead): VenueDetailRead {
  const s = findShowcase(detail.venue?.name);
  if (!s) return detail;
  const photos: VenuePhotoRead[] =
    detail.photos.length > 0 ? detail.photos : s.photos.map((url, i) => ({ id: -(i + 1), url, sort_order: i, is_cover: i === 0 }));
  const description = detail.venue.description?.trim() ? detail.venue.description : s.description;
  return { ...detail, photos, venue: { ...detail.venue, description } };
}
