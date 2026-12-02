# Backend: bron bildirishnomalari va "ochiq/yopiq" holati

Ikkala muammo ham backend (FastAPI) tomonida. Mini App vaqtinchalik himoya qo'ydi, lekin asl tuzatish shu yerda.

## 1. "Bron tasdiqlandi" — faqat hamkor tasdiqlagandan keyin

**Hozir:** bron yaratilishi bilan foydalanuvchiga `/api/v1/notifications` ga "Bron tasdiqlandi" yoziladi va
Telegram push yuboriladi, garchi bron `status = "pending"` bo'lsa ham (hamkor panelda hali tasdiqlamagan).

**Kerak:**

| Hodisa | Bron statusi | Foydalanuvchiga bildirishnoma / push |
| --- | --- | --- |
| Foydalanuvchi bron yaratdi (zal yoki stol) | `pending` | `booking_requested` — "Bron so'rovi yuborildi. Hamkor tasdiqlagach xabar beramiz." |
| Hamkor panelda **Tasdiqlash** | `confirmed` | `booking_confirmed` — "Bron tasdiqlandi" + push |
| Hamkor **Rad etish** | `rejected` | `booking_rejected` — sababi bilan + push |
| Foydalanuvchi bekor qildi | `cancelled` | (ixtiyoriy) `booking_cancelled` |

- `booking_confirmed` faqat `pending → confirmed` o'tishida (hamkor endpointi) yaratilsin — bron yaratish
  handleri ichida emas.
- Avtomatik tasdiqlanadigan stol bronlari bo'lsa ham, xabar tasdiqlash hodisasida yuborilsin.
- `payload` ga `{"booking_id": <id>, "status": "<yangi status>"}` qo'shilsin — Mini App bronni shu orqali topadi.

**Mini App'dagi vaqtinchalik himoya** (`engagementService.getNotifications`): sarlavhasi yoki turi
"tasdiqlan…/confirm" bo'lgan xabar, `payload.booking_id` dagi bron hali `pending` bo'lsa, "Bron so'rovi
yuborildi" deb ko'rsatiladi. Telegram push'ni frontend to'xtata olmaydi — u faqat backend tuzatishi bilan yo'qoladi.

## 2. `is_open_now` — Toshkent vaqti bo'yicha

**Hozir:** `is_open_now` UTC bo'yicha hisoblanayotganga o'xshaydi. Masalan, Vercal 10:00–23:00 ishlaydi, lekin
Toshkent vaqti 12:54 da `false` qaytdi (UTC 07:54).

**Kerak:**

- Ish vaqti `Asia/Tashkent` (UTC+5) bo'yicha solishtirilsin: `datetime.now(ZoneInfo("Asia/Tashkent"))`.
- `closes_at <= opens_at` bo'lsa (masalan 18:00–02:00) — tun bo'yi ishlash; kechagi kunning tungi qismi ham hisobga olinsin.
- `is_closed = true` kun — yopiq.
- Hisob har so'rovda bajarilsin (hamkor panelga kirmasa ham holat real vaqtda to'g'ri bo'lsin), keshlangan
  qiymat saqlanmasin.
- `GET /venues` ro'yxatida ham `working_hours` qaytsa, Mini App har bir zal uchun alohida so'rov yubormaydi.

**Mini App'dagi vaqtinchalik himoya** (`src/lib/open-now.ts`): ish vaqtidan Toshkent vaqtida o'zi hisoblaydi va
har daqiqada yangilaydi; ish vaqti yo'q bo'lsa backend qiymatiga tayanadi.
