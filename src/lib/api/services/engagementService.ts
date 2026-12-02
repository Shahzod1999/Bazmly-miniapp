import { apiFetch } from "../config";
import {
  FavoriteRead,
  FavoriteToggled,
  ConversationListItem,
  ConversationRead,
  MessageRead,
  MessageCreate,
  NotificationRead,
  UnreadCountRead,
  Page,
  BookingListItem,
} from "../types";
import { tr } from "@/lib/i18n";

export const engagementService = {
  // --- Favorites ---
  async getFavorites(): Promise<FavoriteRead[]> {
    return apiFetch<FavoriteRead[]>("/api/v1/favorites");
  },

  async toggleFavorite(venueId: number): Promise<FavoriteToggled> {
    return apiFetch<FavoriteToggled>("/api/v1/favorites", {
      method: "POST",
      body: JSON.stringify({ venue_id: venueId }),
    });
  },

  async removeFavorite(venueId: number): Promise<void> {
    return apiFetch<void>(`/api/v1/favorites/${venueId}`, {
      method: "DELETE",
    });
  },

  // --- Conversations & Messages ---
  async getConversations(): Promise<ConversationListItem[]> {
    return apiFetch<ConversationListItem[]>("/api/v1/conversations");
  },

  async createConversation(venueId: number, bookingId?: number | null): Promise<ConversationRead> {
    return apiFetch<ConversationRead>("/api/v1/conversations", {
      method: "POST",
      body: JSON.stringify({
        venue_id: venueId,
        booking_id: bookingId || undefined,
      }),
    });
  },

  async getMessages(conversationId: number | string): Promise<MessageRead[]> {
    return apiFetch<MessageRead[]>(`/api/v1/conversations/${conversationId}/messages`);
  },

  async sendMessage(conversationId: number | string, body: string): Promise<MessageRead> {
    const payload: MessageCreate = { body };
    return apiFetch<MessageRead>(`/api/v1/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async markConversationRead(conversationId: number | string): Promise<void> {
    return apiFetch<void>(`/api/v1/conversations/${conversationId}/read`, {
      method: "POST",
    });
  },

  // --- Notifications ---
  async getNotifications(limit: number = 20, offset: number = 0): Promise<Page<NotificationRead>> {
    const page = await apiFetch<Page<NotificationRead>>("/api/v1/notifications", {
      params: { limit, offset },
    });
    // Backend bron yaratilganda darhol "tasdiqlandi" yuboradi. Hamkor hali tasdiqlamagan (status pending) bronlar
    // uchun bunday xabarni "so'rov yuborildi" ko'rinishida ko'rsatamiz. Asl tuzatish: docs/backend-booking-notifications.md
    if (!page.items.some(isConfirmNotification)) return page;
    const statuses = await apiFetch<BookingListItem[]>("/api/v1/bookings")
      .then((list) => new Map(list.map((b) => [b.id, b.status])))
      .catch(() => null);
    if (!statuses) return page;
    return { ...page, items: page.items.map((n) => pendingAware(n, statuses)) };
  },

  async getUnreadNotificationsCount(): Promise<number> {
    const res = await apiFetch<UnreadCountRead>("/api/v1/notifications/unread-count");
    return res.unread;
  },

  async markNotificationRead(notificationId: number | string): Promise<void> {
    return apiFetch<void>(`/api/v1/notifications/${notificationId}/read`, {
      method: "POST",
    });
  },

  async markAllNotificationsRead(): Promise<void> {
    return apiFetch<void>("/api/v1/notifications/read-all", {
      method: "POST",
    });
  },
};

const CONFIRM_RE = /tasdiqlan|подтвержд|confirm/i;

function isConfirmNotification(n: NotificationRead): boolean {
  return CONFIRM_RE.test(n.type) || CONFIRM_RE.test(n.title);
}

function notificationBookingId(n: NotificationRead): number | null {
  const p = n.payload ?? {};
  const raw = p.booking_id ?? p.bookingId ?? (/booking/i.test(n.type) ? p.id : undefined);
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function pendingAware(n: NotificationRead, statuses: Map<number, BookingListItem["status"]>): NotificationRead {
  if (!isConfirmNotification(n)) return n;
  const id = notificationBookingId(n);
  if (id === null || statuses.get(id) !== "pending") return n;
  return {
    ...n,
    title: tr("Bron so'rovi yuborildi"),
    body: tr("Hamkor tasdiqlagach sizga xabar beramiz."),
  };
}
