# Tayyor dasturxon paketlari — backend kontrakti

Mini app (to'yxona bron oqimi, 3-qadam) va hamkor panel (Buyurtmalar) shu kontrakt bo'yicha yozilgan.
Backend quyidagilarni qo'shganda ekranlar o'zgarishsiz ishlay boshlaydi.

## 1. Mijoz uchun paketlar ro'yxati (yangi, ochiq endpoint)

`GET /api/v1/venues/{venue_id}/catering` — avtorizatsiyasiz.

Manba: hamkor `PUT /api/v1/venue/hall/settings` da kiritadigan `catering` massivi.
Faqat shu filialning faol paketlari, tartib bilan.

```json
[
  {
    "key": "premium",
    "name": "Premium",
    "price_per_guest": "350000",
    "items": ["Meva assortisi", "Go'sht assortisi", "6 xil salat"],
    "description": "Kengaytirilgan dasturxon",
    "min_guests": 200,
    "table_size": 10,
    "is_popular": true,
    "photos": [
      {
        "url": "https://.../premium-1.jpg",
        "caption": "To'liq stol · 10 kishilik",
        "spots": [{ "label": "Meva assortisi", "x": 48, "y": 66 }]
      }
    ]
  }
]
```

| Maydon | Majburiy | Izoh |
|---|---|---|
| `key`, `name`, `price_per_guest` | ha | `HallCateringSchema` da bor |
| `items` | ha | Massiv **yoki** hozirgidek matn — ikkalasini ham o'qiymiz. Hamkor panel har bo'limni bitta qator qilib saqlaydi: `Mevalar: Uzum, Anor`. Bo'limlar: Mevalar, Assorti, Salatlar, Asosiy taom, Shirinliklar, Ichimliklar. Boshqa qatorlar — bittadan taom. Matnni o'zgartirmasdan qaytaring |
| `description` | yo'q | Kartadagi qisqa izoh |
| `min_guests` | yo'q | Mehmonlar shundan kam bo'lsa paketni tanlab bo'lmaydi |
| `table_size` | yo'q | Rasmdagi "10 kishilik stol" belgisi. `HallSettings.table_size` dan berish mumkin |
| `is_popular` | yo'q | "Ommabop" belgisi, solishtirishda ajratiladi |
| `photos[].url` | yo'q | Hamkor yuklagan haqiqiy foto |
| `photos[].spots` | yo'q | Rasmdagi raqamli taomlar: `x`, `y` — rasm o'lchamiga nisbatan foiz (0–100) |

`price_per_guest` — xizmat haqi **ichida** (alohida qo'shilmaydi).
Endpoint 404 qaytarsa, mini app "Paketlar hali qo'shilmagan" deb ko'rsatadi.

`HallCateringSchema` ga (sozlamalarni saqlashda) `description`, `min_guests`, `is_popular`, `photos` qo'shilishi kerak.

## 2. Bron so'rovi

`POST /api/v1/bookings/hall` tanasiga yangi maydon:

```json
{ "catering_key": "premium" }
```

- `null` yoki yo'q — "O'zimiz tayyorlaymiz".
- Backend tekshiradi: paket shu filialda bormi, `guests_count >= min_guests`.
- Summa: `price_per_guest × guests_count` bron summasiga va `price_lines` ga qo'shiladi.
- Bron yaratilgan paytdagi nom va narx saqlanadi (keyin paket o'zgarsa, bron o'zgarmaydi).

Hozir mini app bu maydonni allaqachon yuboradi. Backend uni e'tiborsiz qoldiradi, chunki sxemada yo'q.

## 3. Hamkor panel: bron ro'yxati

`GET /api/v1/venue/bookings` (`BookingListItem`) va bron tafsilotida:

```json
"catering": { "key": "premium", "name": "Premium", "price_per_guest": "350000", "total": "105000000" }
```

- To'yxona bronida tayyor dasturxon tanlanmagan bo'lsa — `"catering": null` (panel "O'zlari tayyorlaydi" deb ko'rsatadi).
- Maydon umuman bo'lmasa, panel dasturxon qatorini ko'rsatmaydi.
