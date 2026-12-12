import { apiFetch, isApiError } from "../config";
import { withShowcaseDetail, withShowcaseListItem } from "@/lib/venue-showcase";
import { openNow, tashkentToday } from "@/lib/open-now";
import {
  VenueDetailRead,
  VenueListItem,
  VenueCardInfo,
  VenueWorkingHoursRead,
  VenueSearchParams,
  Page,
  BlockedDatesRead,
  HallAvailabilityRead,
  AvailableTableRead,
  VenueZoneRead,
  MenuItemListItem,
  VenueServiceRead,
  CateringPackageRead,
  ReviewListItem,
  ReviewAggregateRead,
  ReviewCreate,
  ReviewRead,
  RegionRead,
  DistrictRead,
} from "../types";

/**
 * Muassasa detail keshi: ro'yxat kartasi uchun ish vaqti (ochiq/yopiq — backend is_open_now UTC bilan hisoblaydi),
 * sig'im, manzil va qulayliklar. Backend ro'yxatga shu maydonlarni qo'shsa, bu so'rovlar kerak bo'lmaydi.
 */
const detailCache = new Map<number, { at: number; detail: Promise<VenueDetailRead> }>();
const DETAIL_TTL = 5 * 60_000;
function cachedDetail(venueId: number): Promise<VenueDetailRead> {
  const hit = detailCache.get(venueId);
  if (hit && Date.now() - hit.at < DETAIL_TTL) return hit.detail;
  const detail = apiFetch<VenueDetailRead>(`/api/v1/venues/${venueId}`, { skipAuth: true });
  detailCache.set(venueId, { at: Date.now(), detail });
  detail.catch(() => detailCache.delete(venueId));
  return detail;
}

/**
 * Tuman nomlari (kartada "Shayxontohur"; Toshkentdan tashqarida "Zarafshon, Navoiy"): viloyatlar va ularning tumanlari bir marta yuklanadi.
 * Xato bo'lsa bo'sh — karta ko'cha nomini ko'rsatadi.
 */
let areaNamesPromise: Promise<Map<number, string>> | null = null;
const shortName = (name: string) => name.replace(/\s+(tumani|shahri|viloyati)$/i, "").trim();
function areaNames(): Promise<Map<number, string>> {
  if (!areaNamesPromise) {
    areaNamesPromise = (async () => {
      const regions = await apiFetch<RegionRead[]>("/api/v1/regions", { skipAuth: true });
      // Toshkent shahri avval: to'yxonalarning ko'pi shu yerda
      const sorted = [...regions].sort((a, b) => Number(b.code === "UZ-TK") - Number(a.code === "UZ-TK"));
      const lists = await Promise.all(
        sorted.map((r) =>
          apiFetch<DistrictRead[]>(`/api/v1/regions/${r.id}/districts`, { skipAuth: true })
            // Toshkent shahri tumanlari shahar nomisiz ("Shayxontohur"): Bazmly asosan Toshkentda
            .then((ds) => ds.map((d) => [d.id, r.code === "UZ-TK" ? shortName(d.name) : `${shortName(d.name)}, ${shortName(r.name)}`] as const))
            .catch(() => [])
        )
      );
      return new Map(lists.flat());
    })();
    areaNamesPromise.catch(() => (areaNamesPromise = null));
  }
  return areaNamesPromise;
}

function cardInfo(detail: VenueDetailRead, areas: Map<number, string> | null): VenueCardInfo {
  const v = detail.venue;
  return {
    area: (v.district_id && areas?.get(v.district_id)) || null,
    capacity_min: v.capacity_min,
    capacity_max: v.capacity_max,
    street: v.street,
    house_number: v.house_number,
    min_advance_booking_days: v.min_advance_booking_days ?? 0,
    amenities: [...(detail.amenities ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((a) => ({ slug: a.slug, name: a.name })),
    photos: [...withShowcaseDetail(detail).photos]
      .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
      .map((p) => p.url)
      .slice(0, 5),
  };
}

/** Eng yaqin bo'sh sana keshi (5 daqiqa) */
const freeDateCache = new Map<number, { at: number; date: Promise<string | null> }>();
const DAY_MS = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
/** 0 = dushanba (VenueWorkingHoursRead bilan bir xil) */
const isoWeekday = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;

export const venueService = {
  // Search & Filter venues
  async searchVenues(params?: VenueSearchParams): Promise<Page<VenueListItem>> {
    const page = await apiFetch<Page<VenueListItem>>("/api/v1/venues/search", {
      params,
      skipAuth: true,
    });
    // Ro'yxatda ish vaqti, sig'im va manzil yo'q: kartalar uchun detail'dan olinadi (5 daqiqa kesh)
    const areas = page.items.length ? await areaNames().catch(() => null) : null;
    const items = await Promise.all(
      page.items.map(async (item) => {
        const detail = await cachedDetail(item.id).catch(() => null);
        const enriched: VenueListItem = detail
          ? {
              ...item,
              working_hours: detail.working_hours,
              is_open_now: openNow(detail.working_hours, item.is_open_now),
              card: cardInfo(detail, areas),
            }
          : item;
        return withShowcaseListItem(enriched);
      })
    );
    return { ...page, items };
  },

  // Venue details
  async getVenueDetail(venueId: number | string): Promise<VenueDetailRead> {
    const detail = await apiFetch<VenueDetailRead>(`/api/v1/venues/${venueId}`, { skipAuth: true });
    detailCache.set(Number(venueId), { at: Date.now(), detail: Promise.resolve(detail) });
    return withShowcaseDetail({ ...detail, is_open_now: openNow(detail.working_hours, detail.is_open_now) });
  },

  /**
   * Eng yaqin bo'sh sana (60 kun ichida): ish kuni bo'lsa va kamida bitta zal × seans bo'sh bo'lsa.
   * Zal bandligi endpointi bo'lmasa — butun kun band sanalar bo'yicha. Topilmasa yoki xato — null.
   */
  async getNextFreeDate(venueId: number, info?: { hours?: VenueWorkingHoursRead[]; minAdvanceDays?: number }): Promise<string | null> {
    const hit = freeDateCache.get(venueId);
    if (hit && Date.now() - hit.at < DETAIL_TTL) return hit.date;
    const date = (async () => {
      const from = addDays(tashkentToday(), Math.max(0, info?.minAdvanceDays ?? 0));
      const to = addDays(from, 60);
      const closedDays = new Set((info?.hours ?? []).filter((h) => h.is_closed).map((h) => h.weekday));
      const halls = await venueService.getHallAvailability(venueId, from, to).catch(() => null);
      let isFree: (iso: string) => boolean;
      if (halls) {
        const cells = halls.halls.length * halls.sessions.length;
        const taken = new Map<string, number>();
        halls.unavailable.forEach((u) => taken.set(u.date, (taken.get(u.date) ?? 0) + 1));
        isFree = (iso) => (taken.get(iso) ?? 0) < cells;
      } else {
        const blocked = await venueService.getAvailability(venueId, from, to);
        const set = new Set(blocked.dates);
        isFree = (iso) => !set.has(iso);
      }
      for (let i = 0; i <= 60; i++) {
        const iso = addDays(from, i);
        if (!closedDays.has(isoWeekday(iso)) && isFree(iso)) return iso;
      }
      return null;
    })().catch(() => null);
    freeDateCache.set(venueId, { at: Date.now(), date });
    return date;
  },

  // Blocked dates for wedding hall / event booking
  async getAvailability(
    venueId: number | string,
    dateFrom: string,
    dateTo: string
  ): Promise<BlockedDatesRead> {
    return apiFetch<BlockedDatesRead>(`/api/v1/venues/${venueId}/availability`, {
      params: { date_from: dateFrom, date_to: dateTo },
      skipAuth: true,
    });
  },

  /**
   * Zal va seans bo'yicha bandlik. Backend bu manzilni hali qo'shmagan bo'lsa (404/405) — null:
   * mini ilova eski usulda (butun kun band sanalar + soat tanlash) ishlaydi.
   */
  async getHallAvailability(venueId: number | string, dateFrom: string, dateTo: string): Promise<HallAvailabilityRead | null> {
    try {
      const res = await apiFetch<HallAvailabilityRead>(`/api/v1/venues/${venueId}/halls/availability`, {
        params: { date_from: dateFrom, date_to: dateTo },
        skipAuth: true,
      });
      return res.halls?.length && res.sessions?.length ? res : null;
    } catch (err) {
      if (isApiError(err) && (err.status === 404 || err.status === 405)) return null;
      throw err;
    }
  },

  // Free tables for restaurant booking
  async getFreeTables(
    venueId: number | string,
    bookingDate: string,
    startTime: string,
    endTime: string,
    minSeats: number = 1
  ): Promise<AvailableTableRead[]> {
    return apiFetch<AvailableTableRead[]>(`/api/v1/venues/${venueId}/tables`, {
      params: {
        booking_date: bookingDate,
        start_time: startTime,
        end_time: endTime,
        min_seats: minSeats,
      },
      skipAuth: true,
    });
  },

  // Venue Zones (Ichkari, Tashqari)
  async getZones(venueId: number | string): Promise<VenueZoneRead[]> {
    return apiFetch<VenueZoneRead[]>(`/api/v1/venues/${venueId}/zones`, { skipAuth: true });
  },

  // Venue Menu Items
  async getMenu(
    venueId: number | string,
    categoryId?: number | null
  ): Promise<MenuItemListItem[]> {
    return apiFetch<MenuItemListItem[]>(`/api/v1/venues/${venueId}/menu`, {
      params: categoryId ? { category_id: categoryId } : undefined,
      skipAuth: true,
    });
  },

  // Venue Additional Services
  async getServices(
    venueId: number | string,
    groupId: number | string
  ): Promise<VenueServiceRead[]> {
    return apiFetch<VenueServiceRead[]>(`/api/v1/venues/${venueId}/services`, {
      params: { group_id: groupId },
      skipAuth: true,
    });
  },

  // Tayyor dasturxon paketlari. Endpoint hali yo'q bo'lsa (404) — bo'sh ro'yxat
  async getCateringPackages(venueId: number | string): Promise<CateringPackageRead[]> {
    try {
      return await apiFetch<CateringPackageRead[]>(`/api/v1/venues/${venueId}/catering`, { skipAuth: true });
    } catch (err) {
      if (isApiError(err) && (err.status === 404 || err.status === 405)) return [];
      throw err;
    }
  },

  // Venue Reviews
  async getReviews(
    venueId: number | string,
    limit: number = 20,
    offset: number = 0
  ): Promise<Page<ReviewListItem>> {
    return apiFetch<Page<ReviewListItem>>(`/api/v1/venues/${venueId}/reviews`, {
      params: { limit, offset },
      skipAuth: true,
    });
  },

  // Review aggregate
  async getReviewAggregate(venueId: number | string): Promise<ReviewAggregateRead> {
    return apiFetch<ReviewAggregateRead>(`/api/v1/reviews/venue/${venueId}/aggregate`, {
      skipAuth: true,
    });
  },

  // Create review for completed booking
  async createReview(data: ReviewCreate): Promise<ReviewRead> {
    return apiFetch<ReviewRead>("/api/v1/reviews", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
};
