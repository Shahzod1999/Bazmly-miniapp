import { apiFetch, isApiError } from "../config";
import { withShowcaseDetail, withShowcaseListItem } from "@/lib/venue-showcase";
import { openNow } from "@/lib/open-now";
import {
  VenueDetailRead,
  VenueListItem,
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
} from "../types";

/** Muassasa ish vaqti keshi: ro'yxatdagi ochiq/yopiq holati uchun (backend is_open_now UTC bilan hisoblaydi) */
const hoursCache = new Map<number, { at: number; hours: VenueWorkingHoursRead[] }>();
const HOURS_TTL = 5 * 60_000;
async function workingHours(venueId: number): Promise<VenueWorkingHoursRead[]> {
  const hit = hoursCache.get(venueId);
  if (hit && Date.now() - hit.at < HOURS_TTL) return hit.hours;
  const detail = await apiFetch<VenueDetailRead>(`/api/v1/venues/${venueId}`, { skipAuth: true });
  hoursCache.set(venueId, { at: Date.now(), hours: detail.working_hours });
  return detail.working_hours;
}

export const venueService = {
  // Search & Filter venues
  async searchVenues(params?: VenueSearchParams): Promise<Page<VenueListItem>> {
    const page = await apiFetch<Page<VenueListItem>>("/api/v1/venues/search", {
      params,
      skipAuth: true,
    });
    // Ro'yxatda ish vaqti yo'q: ochiq/yopiqni to'g'ri ko'rsatish uchun ish vaqti detail'dan olinadi (5 daqiqa kesh)
    const items = await Promise.all(
      page.items.map(async (item) => {
        const hours = await workingHours(item.id).catch(() => null);
        const withHours = hours ? { ...item, working_hours: hours, is_open_now: openNow(hours, item.is_open_now) } : item;
        return withShowcaseListItem(withHours);
      })
    );
    return { ...page, items };
  },

  // Venue details
  async getVenueDetail(venueId: number | string): Promise<VenueDetailRead> {
    const detail = await apiFetch<VenueDetailRead>(`/api/v1/venues/${venueId}`, { skipAuth: true });
    hoursCache.set(Number(venueId), { at: Date.now(), hours: detail.working_hours });
    return withShowcaseDetail({ ...detail, is_open_now: openNow(detail.working_hours, detail.is_open_now) });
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
