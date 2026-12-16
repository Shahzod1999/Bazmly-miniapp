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
  /** Galereya boshida, rasmlardan oldin */
  videos?: string[];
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
      "00-yangi-fasad",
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
    videos: ["/videos/venues/yakka-saroy/01-zal.mp4"],
    description: `«Yakka Saroy» — bu unutilmas voqealar uchun maxsus yaratilgan muhtasham banket zalidir. To‘y, tug‘ilgan kun, nahorgi osh yoki korporativ tadbir bo‘lishidan qat’i nazar — bu yerda bayramingiz mukammal o‘tishi uchun har bir detal e’tiborga olingan. Nafis interyer, yuqori darajadagi servis hamda o‘zgacha ko‘rinishda tortiq qilinadigan nafis taomlar siz orzu qilgan muhitni yaratadi.`,
  },
  {
    names: ["oqshom", "oqshomtoyxonasi", "oqshomrestorani"],
    videos: [
      "https://cdn.toylar.uz/9f0775a5-140e-45ef-88d3-b2534c4ce847/Rpis9sabhmE.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/fa142fb8-5279-46aa-8a98-d4ea939afc20/M1vnrD0RDl5.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/4e6356ab-a62e-44b2-b458-101dfe2b8979/Qlm5g00ezta.mp4?w=1280&q=85",
    ],
    photos: ["01-fasad", "02-kunduzgi-fasad", "03-qandilli-zal", "04-gumbazli-zal", "05-tadbir", "06-gulli-sahna"].map(
      (f) => `/images/venues/oqshom/${f}.webp`
    ),
    description: `To‘ylar, fotiha marosimlari, yubileylar va boshqa tantanali tadbirlarni o‘tkazish uchun mo‘ljallangan zamonaviy banket zali. Keng va nafis zal zamonaviy interyer, shinam muhit va bayramona bezaklarni o‘zida uyg‘unlashtirib, mehmonlar uchun qulay sharoit yaratadi. Zal kichik oilaviy tadbirlardan tortib katta to‘y tantanalarigacha bo‘lgan turli formatdagi marosimlarni o‘tkazish uchun mos.`,
  },
  {
    names: ["diamond", "diamondbanquethall", "diamondbankethall", "diamondhall", "diamondtoyxonasi"],
    videos: ["https://cdn.toylar.uz/63ee337a-be21-46a7-8810-e14129aae67b/Pu725OsyzIU.mp4?w=1280&q=85"],
    photos: ["01-fasad", "02-yulduzli-zal", "03-qandillar", "04-dasturxon", "05-kapalakli-zal", "06-sahna"].map(
      (f) => `/images/venues/diamond/${f}.webp`
    ),
    description: `To‘ylar, fotiha marosimlari, yubileylar, korporativ tadbirlar va boshqa tantanali marosimlarni tashkil etish hamda o‘tkazishga ixtisoslashgan zamonaviy premium toifali to‘yxona. Majmua nafis interyer, zamonaviy texnik jihozlar va yuqori darajadagi xizmat ko‘rsatishni uyg‘unlashtirib, har qanday miqyosdagi tadbirlar uchun qulay va bayramona muhit yaratadi. To‘yxona jamoasi xizmat sifati, har bir mijozga individual yondashuv hamda mehmonlarning istaklariga mos ravishda tadbirlarni tashkil etishga alohida e’tibor qaratadi.`,
  },
  {
    names: ["salom", "salomrestaurant", "salomrestoran", "salomrestorani", "salomtoyxonasi"],
    videos: [
      "https://cdn.toylar.uz/17b30d89-1cc0-4a3c-b263-7aaae48e618b/6S23TLIjGUn.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/7878632d-f6b5-42a9-997f-f557ef1de742/16xovRayZPC.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/3674777e-1e52-452f-a399-68344f4a473c/1DRjnSp8zBz.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/fb00c2d7-e114-4bce-8bea-8393ca6d5380/jMifEguyMEe.mp4?w=1280&q=85",
    ],
    photos: ["01-fasad", "02-oq-zal", "03-qandilli-zal", "04-binafsha-zal", "05-dasturxon"].map(
      (f) => `/images/venues/salom/${f}.webp`
    ),
    description: `Toshkent shahridagi zamonaviy banket majmuasi bo‘lib, to‘ylar, nikoh marosimlari, oilaviy tantanalar, yubileylar, korporativ tadbirlar va boshqa muhim bayramlarni yuqori saviyada o‘tkazishga ixtisoslashgan. Keng va nafis bezatilgan zal, zamonaviy interyer hamda yuqori darajadagi xizmat ko‘rsatish har bir tadbirni unutilmas voqeaga aylantiradi. Tajribali jamoa har bir mijozga individual yondashib, zal bezaklari, banket xizmati, mehmonlarni kutib olish va tadbirni tashkil etishning barcha bosqichlariga alohida e’tibor qaratadi. Milliy va Yevropa taomlaridan iborat boy menyu, professional xodimlar va qulay muhit mehmonlarga unutilmas taassurot ulashadi.`,
  },
  {
    names: ["saroyeventhall", "saroyevent", "saroyhall", "saroyeventholl"],
    videos: [
      "https://cdn.toylar.uz/7cb56c49-05ad-4168-8540-a4dd331217aa/pS1kZW2sHx4.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/63fc9269-f3de-48ae-afa1-b2bd79f103c5/xeRNJtsTQM1.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/cececd2d-df89-4d82-a43e-f2961fdf3533/MxAYGMEjNlr.mp4?w=1280&q=85",
    ],
    photos: ["01-fasad", "02-kirish", "03-raqs-shou", "04-zinapoya", "05-shirinliklar"].map(
      (f) => `/images/venues/saroy-event-hall/${f}.webp`
    ),
    description: `To‘ylar, oilaviy bayramlar, yubileylar va korporativ tadbirlarni o‘tkazish uchun mo‘ljallangan zamonaviy banket zali. Keng va shinam interyer, nafis bezaklar hamda qulay muhit mehmonlar uchun yoqimli atmosfera yaratib, turli ko‘lamdagi tadbirlarni tashkil etish imkonini beradi.

Saroy Event Hall jamoasi tadbirlarni yuqori darajada tashkil etishga alohida e’tibor qaratadi. Xizmat ko‘rsatish sifati, mazali taomlar, chiroyli taqdimot va har bir detalga e’tibor kompaniyaning asosiy yo‘nalishlaridan hisoblanadi. Jamoa tadbirni rejalashtirishdan tortib mehmonlarni kutib olish va xizmat ko‘rsatishgacha bo‘lgan jarayonlarda qulaylik yaratishga intiladi.`,
  },
  {
    names: ["rohat", "rohatrestoran", "rohatrestorani", "rohatrestaurant", "restoranrohat"],
    // .mov videolar Android/Telegram'da o'ynamasligi mumkin: mp4 ga o'tkazilib (qayta kodlanmagan) ilovaga joylandi
    videos: [
      "https://cdn.toylar.uz/1f01b1c9-9f12-408c-a223-b4e9edcffb52/ewBOEFxOwJu.mp4?w=1280&q=85",
      "https://cdn.toylar.uz/6ac24fe7-dbe9-48b4-9ef4-8b5692c527cb/K7AJMMoZlWO.mp4?w=1280&q=85",
      "/videos/venues/rohat/03-video.mp4",
      "/videos/venues/rohat/04-video.mp4",
    ],
    photos: ["01-fasad", "02-kirish", "03-kochadan", "04-zal", "05-dasturxon"].map((f) => `/images/venues/rohat/${f}.webp`),
    description: `Har bir to‘y va tantana o‘ziga xos muhitni talab qiladi. ROHAT RESTORAN — mehmondo‘stlik an’analari, nafis interyer va zamonaviy xizmatlarni o‘zida mujassam etgan maskan bo‘lib, eng muhim hayotiy voqealarni yuqori saviyada o‘tkazish uchun yaratilgan.

Restoran keng va shinam banket zallari, did bilan bezatilgan interyeri hamda milliy va yevropa taomlaridan iborat boy menyusi bilan mehmonlarga qulay sharoit yaratadi. Tajribali jamoa har bir tadbirni puxta rejalashtirib, xizmat ko‘rsatishning har bir bosqichiga alohida e’tibor qaratadi. To‘ylar, nikoh marosimlari, yubileylar, oilaviy bayramlar va korporativ uchrashuvlar uchun ROHAT RESTORAN unutilmas lahzalarni yaratishga xizmat qiladi.`,
  },
  {
    names: ["renaissance", "renaissancetashkent", "renaissancerestaurant", "renessans", "renessanstoshkent"],
    // .mov video mp4 ga o'tkazilib (qayta kodlanmagan) ilovaga joylandi
    videos: ["/videos/venues/renaissance/01-video.mp4"],
    photos: [
      "01-fasad",
      "02-zinapoya",
      "03-dasturxon",
      "04-kelin-kuyov-stoli",
      "05-qandillar",
      "06-koridor",
      "07-fotozona",
      "08-gullar",
    ].map((f) => `/images/venues/renaissance/${f}.webp`),
    description: `To‘ylar, oilaviy tantanalar, yubileylar, korporativ kechalar va boshqa muhim tadbirlarni o‘tkazish uchun mo‘ljallangan nafis banket zali. Yorqin ranglardagi klassik uslub elementlari bilan bezatilgan interyer, dekorativ detallar, hashamatli lyustralar, oynali elementlar va yumshoq yoritish bayramona muhit yaratadi. Zal to‘liq banket hududini, mehmonlar uchun qulay joylashuvni, raqs maydonini va ko‘ngilochar dasturlarni tashkil etish imkonini beradi.

Menyuda go‘sht, parranda va baliq taomlari, salatlar, gazaklar, mangalda tayyorlangan taomlar hamda turli ichimliklar mavjud bo‘lib, menyu tadbir formatiga mos ravishda tanlanishi mumkin. Professional xodimlar tadbir davomida mehmonlarga xizmat ko‘rsatib, taomlarni o‘z vaqtida taqdim etish va qulay muhitni ta’minlashga e’tibor qaratadi. Bayram dasturini jonli musiqa, boshlovchi va shou dasturlar bilan to‘ldirish imkoniyati mavjud.`,
  },
  {
    // Turkiston (id 32)
    names: ["turkiston", "turkistonrestoran", "turkistonrestorani", "turkistonrestaurant", "turkistontoyxonasi", "turkistonbanketzali"],
    photos: [
      "01-fasad",
      "02-zal-yuqoridan",
      "03-qandilli-zal",
      "04-sahna",
      "05-gul-arka",
      "06-ekran",
      "07-zal",
      "08-ekranli-zal",
      "09-qandil",
    ].map((f) => `/images/venues/turkiston/${f}.webp`),
    description: `Sharqona mehmondo‘stlik va katta bayram muhiti uyg‘unlashgan zamonaviy banket zali. Zal to‘ylar, yubileylar, oilaviy tantanalar va yirik tadbirlarni o‘tkazish uchun mo‘ljallangan. Keng va qulay makon ko‘plab mehmonlarni joylashtirish imkonini beradi, puxta tashkil etilgan xizmatlar esa tadbirning har bir bosqichini qulay va chiroyli o‘tkazishga yordam beradi.

Restoran jamoasi dasturxon servirovkasi, taomlar, mehmonlarga xizmat ko‘rsatish va bayramona muhitga alohida e’tibor qaratadi. Turkiston muhim tadbirni chiroyli, munosib va katta miqyosda nishonlashni istaganlar uchun munosib tanlovdir.`,
  },
  {
    // Yashnobod Restaurant (id 33)
    names: ["yashnobod", "yashnobodrestaurant", "yashnobodrestoran", "yashnobodrestorani", "yashnobodtoyxonasi"],
    videos: ["https://cdn.toylar.uz/8ddcb742-1091-4bcb-9e0b-f52b8c011a02/we4gJZ3rqzl.mp4?w=1280&q=85"],
    photos: ["01-fasad", "02-zal", "03-qandilli-zal", "04-dasturxon"].map((f) => `/images/venues/yashnobod/${f}.webp`),
    description: `To‘ylar, oilaviy tantanalar, yubileylar, korporativ tadbirlar va boshqa bayram marosimlarini yuqori saviyada o‘tkazishga ixtisoslashgan zamonaviy banket restorani. Restoran nafis interyer, keng va shinam zallar, yuqori darajadagi xizmat ko‘rsatish hamda milliy va Yevropa taomlaridan iborat boy menyuni uyg‘unlashtirib, har qanday tadbir uchun qulay sharoit yaratadi.

Jamoa zal tayyorlashdan tortib mehmonlarga xizmat ko‘rsatishgacha bo‘lgan barcha jarayonlarga alohida e’tibor qaratib, har bir tadbirni professional darajada tashkil etadi. Yashnobod Restaurant — mazali taomlar, qulay muhit va sifatli xizmat uyg‘unlashgan maskan.`,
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
  const videos = detail.videos?.length ? detail.videos : s.videos;
  return { ...detail, photos, videos, venue: { ...detail.venue, description } };
}
