# To'yxona zallari bo'yicha bandlik — backend kontrakti

Holat: taklif, 2026-12-02. Amaldagi sxema: `/api/openapi.json`. Belgilar: **[bor]** — hozir ishlaydi, **[yangi]** — qo'shish kerak.

## Maqsad

Mijoz mini app'da mehmonlar sonini kiritadi, shunga sig'adigan zallarni va har zalning bo'sh kun/seanslarini ko'radi, aniq zal va seansni bron qiladi. Bir zal va seans ikki kishiga sotilmaydi.

Hozirgi kamchilik:

- `GET /venues/{id}/availability` **[bor]** faqat butun muassasa uchun band sanalarni qaytaradi. Kichik zal band, katta zal bo'sh kun ajralmaydi.
- `POST /bookings/hall` **[bor]** zal va seansni qabul qilmaydi.
- Mini app'da mijoz hozir seansni emas, soatni tanlaydi (davomiyligi 5 soat).

Hamkor tomoni tayyor: panel (Buyurtmalar → Sanalar) `hall/settings`, `hall/events`, `hall/blocks` bilan ishlaydi **[bor]**.

## 1. Atamalar va qoidalar

**Katak** = sana + `hall_key` + `session_key`.

| Holat | Qachon |
|---|---|
| `booked` | Katakda `deposit`, `held` yoki `completed` bosqichidagi tadbir bor, yoki mijozning shu katakka amaldagi onlayn broni bor (4-bo'lim) |
| `closed` | `HallBlock` shu katakni qoplaydi |
| bo'sh | Qolgan holatlar. `new`, `contacted`, `viewed` bosqichlari joyni egallamaydi |

- `HallBlock` da `all` qiymati hisobga olinadi: `hall_key = all` — barcha zallar, `session_key = all` — barcha seanslar.
- Katak ham band, ham yopiq bo'lsa — `booked`.
- Sana — Asia/Tashkent bo'yicha. `ends_at <= starts_at` bo'lsa, seans ertasi kuni tugaydi; katak boshlanish sanasiga tegishli.

## 2. Ochiq bandlik **[yangi]**

`GET /api/v1/venues/{venue_id}/halls/availability?date_from=2026-12-02&date_to=2027-03-01` — avtorizatsiyasiz.

Javob `200`:

```json
{
  "venue_id": 24,
  "halls": [
    { "key": "kichik", "name": "Kichik zal", "capacity": 150 },
    { "key": "katta", "name": "Katta zal", "capacity": 300 }
  ],
  "sessions": [
    { "key": "nahor", "label": "Nahor osh", "starts_at": "06:00", "ends_at": "10:00" },
    { "key": "kun", "label": "Kunduzi", "starts_at": "11:00", "ends_at": "16:00" },
    { "key": "kech", "label": "Kechqurun", "starts_at": "18:00", "ends_at": "23:00" }
  ],
  "unavailable": [
    { "date": "2026-12-20", "hall_key": "katta", "session_key": "kech", "status": "booked" },
    { "date": "2026-12-25", "hall_key": "kichik", "session_key": "kun", "status": "closed" },
    { "date": "2026-12-25", "hall_key": "kichik", "session_key": "kech", "status": "closed" }
  ]
}
```

- `halls` va `sessions` — `HallSettingsRead` dagi ro'yxatlar, tartibi bilan. Hamkor panel yangi to'yxonaga va "Sanalar"da ertalabki `nahor` seansini (06:00–10:00) qo'shadi: bir kunda bir zalda nahor osh va kechki to'y alohida band qilinadi.
- Mini app bu manzil 404 qaytarsa eski usulda ishlaydi (butun kun band sanalar + soat tanlash); manzil qo'shilishi bilan zal/seans tanlash o'zi yoqiladi.
- `unavailable` faqat band va yopiq kataklar. Ro'yxatda yo'q katak — bo'sh. `all` bu yerda **yoyilgan** bo'ladi: mijoz `all` ni ko'rmaydi.
- Shu katakka bitta yozuv, sana → zal → seans tartibida.
- Ish vaqtida yopiq kunlar (`working-hours.is_closed`) ham `closed` bo'lib kiradi.
- `min_advance_booking_days` chegarasidagi va o'tgan kunlar kiritilmaydi: mini app ularni o'zi yopadi, `POST` esa tekshiradi.
- **Mijoz ismi, telefoni, tadbir turi, yopish sababi, bosqich qaytmaydi.**
- Oraliq: `date_from <= date_to`, ko'pi bilan 186 kun; aks holda `422`.
- To'yxona bo'lmagan, topilmagan yoki `active` bo'lmagan muassasa — `404`.
- Kesh: ko'pi bilan 30 soniya. Bron yoki yopishdan keyin eski javob uzoq turmasin.

## 3. Amaldagi `GET /venues/{id}/availability` **[bor, qoidasi aniqlansin]**

Sana faqat **barcha** zal va seanslar band yoki yopiq bo'lganda qaytsin. Hozirgi izohlarda yopiq joy uchun shunday yozilgan, tadbirlar uchun esa "tadbir allaqachon egallagan sanalar" deyilgan: bitta zal band bo'lsa butun kun yopilib qolmasin.

Eski mini app versiyalari shu endpoint bilan ishlashda davom etadi.

## 4. Bron so'rovi

`POST /api/v1/bookings/hall` **[bor]**, tanaga ikki maydon **[yangi]**:

```json
{
  "venue_id": 24,
  "booking_date": "2026-12-20",
  "start_time": "18:00:00",
  "end_time": "23:00:00",
  "guests_count": 120,
  "contact_name": "Aziz Karimov",
  "contact_phone": "+998901234567",
  "venue_service_ids": [301],
  "hall_key": "kichik",
  "session_key": "kech"
}
```

- Ikkalasi ham ixtiyoriy, lekin **birga** yuboriladi (bittasi — `422`).
- Berilsa: vaqt seansdan olinadi; `start_time`/`end_time` seansga mos kelmasa — `422`.
- Berilmasa (eski mini app): hozirgidek. Backend `guests_count` sig'adigan **eng kichik** bo'sh zalni va vaqtga to'g'ri keladigan seansni tanlaydi; topilmasa `409 hall_slot_taken`.
- Tekshiruvlar: zal va seans sozlamada bor; `guests_count <= capacity`; sana `min_advance_booking_days` dan keyin va ish kuni.
- Bron katakni yaratilgan zahoti egallaydi (`pending` ham) va `cancelled`, `expired`, `no_show` bo'lganda bo'shatadi. Hamkor javob bermasa katak abadiy band qolmasin: `auto_cancel_at` to'lsin.

Xatolar (`code`, `message`, `details` — hozirgi format):

| HTTP | `code` | Qachon |
|---|---|---|
| 409 | `hall_slot_taken` | Katak band (mini app kalendarni yangilaydi va qayta tanlatadi) |
| 409 | `hall_slot_closed` | Katak yopilgan |
| 422 | `hall_not_found` / `session_not_found` | Kalit sozlamada yo'q |
| 422 | `hall_capacity_exceeded` | `details: { "capacity": 150 }` |
| 422 | `date_not_allowed` | O'tgan sana, juda yaqin sana yoki ish kuni emas |

## 5. Ikki marta sotilmasligi (majburiy)

Tekshirish va yozish **bitta tranzaksiyada**. Avval o'qib, keyin yozish yetarli emas: ikki so'rov bir vaqtda kelsa ikkalasi ham o'tadi.

- Egallovchi yozuvlar uchun qisman noyob indeks: `(venue_id, event_date, hall_key, session_key)`; yoki shu kalit bo'yicha advisory lock.
- Bir xil qoida barcha yo'llarda: `POST /bookings/hall`, `PUT /venue/hall/events/{uid}` (`deposit` va undan keyin), `PUT /venue/hall/blocks/{uid}`.
- `PUT /venue/hall/blocks/{uid}`: katak `booked` bo'lsa `409 hall_slot_taken`. `all` bo'lsa qoplagan kataklarning birortasi band bo'lganda ham 409, `details.slots` da ro'yxati.
- Bron boshqa kunga, zalga yoki seansga ko'chirilsa, eski katak o'sha tranzaksiyada bo'shaydi.

## 6. Javoblarda zal va seans **[yangi]**

`BookingOwnerDetail.booking` (`BookingRead`) va hamkor hamda mijozning `BookingListItem` ida, `kind = hall` uchun:

```json
"hall": { "key": "kichik", "name": "Kichik zal", "capacity": 150 },
"session": { "key": "kech", "label": "Kechqurun", "starts_at": "18:00", "ends_at": "23:00" }
```

- Nomlar bron paytidagi holicha saqlanadi (keyin sozlama o'zgarsa, chipta o'zgarmaydi).
- Eski bronlarda va stol bronida — `null`.

Onlayn brondan avtomatik yaratiladigan `HallEvent` **[bor]** ham shu `hall_key` va `session_key` ni olsin.

## 7. Sozlama o'zgarganda

`PUT /venue/hall/settings` **[bor]**: kelgusi egallovchi broni bor zal yoki seansni o'chirish — `409 hall_in_use`, `details.dates` da sanalar. Sig'imni kamaytirish mumkin, mavjud bronlar o'zgarmaydi.

## 8. Orqaga moslik va tartib

Hammasi qo'shimcha: eski mini app va panel buzilmaydi.

1. 5-bo'lim (ikki marta sotilmasligi) — ekranlarsiz ham kerak.
2. 2 va 3-bo'limlar.
3. 4 va 6-bo'limlar.
4. Mini app: mehmonlar soni → sig'adigan zallar → kalendar → seans. Endpoint `404` bersa, mini app hozirgi oqimda qoladi.

## 9. Qabul testlari

| # | Holat | Kutiladi |
|---|---|---|
| 1 | Kichik zal `kech` da `deposit` tadbir | 2-bo'limda shu katak `booked`, katta zal bo'sh; `/availability` da sana yo'q |
| 2 | Xuddi shu, bosqich `viewed` | Katak bo'sh |
| 3 | Blok: kichik + `all` | Kichikning barcha seanslari `closed`, katta bo'sh |
| 4 | Blok: `all` + `all` | Barcha kataklar `closed`; `/availability` da sana bor |
| 5 | Blok o'chirildi | Kataklar qaytadan bo'sh |
| 6 | Bitta katakka bir vaqtda 2 ta `POST` | Bittasi 201, bittasi 409; yozuv bitta |
| 7 | `POST` va hamkorning `PUT events` (`deposit`) bir vaqtda | Faqat bittasi o'tadi |
| 8 | 151 mehmon, sig'im 150 | 422 `hall_capacity_exceeded` |
| 9 | Bron bekor qilindi | Katak bo'sh, qayta bron qilsa bo'ladi |
| 10 | Faqat `hall_key` yuborildi | 422 |
| 11 | Zal/seanssiz eski so'rov | Ishlaydi, javobda `hall` va `session` to'lgan |
| 12 | Ochiq javob | Ism, telefon, sabab yo'q |
| 13 | `draft` muassasa yoki restoran | 404 |
| 14 | Band katakni yopish | 409 |

## 10. Backend dasturchisidan javob kerak

1. `held` bosqichi nima: joy ushlab turilgan yoki tadbir o'tkazilgan? Panel ikkalasida ham joyni band deb ko'rsatadi; panelda kiritilgan bron `deposit` bilan saqlanadi.
2. Onlayn bron hozir qaysi `hall_key`/`session_key` bilan `HallEvent` bo'ladi?
3. `pending` bron katakni hozir egallaydimi va `auto_cancel_at` qancha?
4. `hall/settings` hali saqlanmagan (`is_default = true`) bo'lsa, zal va seans kalitlari barqarormi? Aks holda 2-bo'lim bo'sh `halls` qaytarsin.
5. `GET /venues/{id}` `draft` muassasani token'siz qaytarardi (2026-12-01 da 18–20 bilan ko'rilgan). Yopildimi?
