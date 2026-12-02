"use client";

// Figma "Sharhlar" (3905:44343): orqaga tugmasi, reyting, sharh kartochkalari, pastda "Yozish" maydoni.
// Restoran va to'yxona sahifalarida bir xil. Sharh faqat shu muassasadagi yakunlangan bron orqali
// yuboriladi (backend talabi: booking_id majburiy).
import { tr } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import { bookingService, isApiError, venueService, type ReviewListItem } from "@/lib/api";
import { ReviewCard } from "@/components/reviews/review-card";
import { ArrowLeftIcon, ReviewStarIcon, SendPlaneIcon, StarIcon } from "@/components/nav-icons";
import { showToast } from "@/components/app-toast";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage } from "@/lib/use-api";
import { formatRating } from "@/lib/format";
import { useTelegramBackButton } from "@/lib/telegram";

interface Props {
  venueId: number;
  dark: boolean;
  onClose: () => void;
  /** Sahifada allaqachon ma'lum reyting (yuklanguncha ko'rsatiladi) */
  rating?: string | null;
  count?: number;
}

export function ReviewsSheet({ venueId, dark, onClose, rating, count }: Props) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewListItem[] | null>(null);
  const [aggregate, setAggregate] = useState<{ average: string; count: number } | null>(null);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  // Telegram'ning "orqaga" tugmasi oynani yopadi
  useTelegramBackButton(onClose);

  useEffect(() => {
    let alive = true;
    Promise.all([
      venueService.getReviews(venueId).catch(() => ({ items: [] as ReviewListItem[] })),
      venueService.getReviewAggregate(venueId).catch(() => null),
    ]).then(([list, agg]) => {
      if (!alive) return;
      setReviews(list.items ?? []);
      setAggregate(agg);
    });
    return () => {
      alive = false;
    };
  }, [venueId]);

  const shownRating = formatRating(aggregate?.average ?? rating) || "—";
  const shownCount = aggregate?.count ?? count ?? reviews?.length ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!user) {
      showToast(tr("Sharh yozish uchun Telegram orqali kiring"), "info");
      return;
    }
    if (stars === 0) {
      showToast(tr("Avval yulduzcha bilan baholang"), "info");
      return;
    }
    setSending(true);
    try {
      const bookings = await bookingService.getMyBookings();
      const done = bookings
        .filter((b) => b.venue_id === venueId && b.status === "completed")
        .sort((a, b) => b.booking_date.localeCompare(a.booking_date));
      if (done.length === 0) {
        showToast(tr("Sharh shu yerdagi bron yakunlangandan keyin yoziladi"), "info");
        return;
      }
      const created = await venueService.createReview({ booking_id: done[0].id, rating: stars, comment: text.trim() || null });
      if (created.status === "published") {
        const author = { id: user.id, first_name: user.first_name, last_name: user.last_name, avatar_url: user.avatar_url };
        setReviews((list) => [{ id: created.id, rating: created.rating, comment: created.comment, is_verified: created.is_verified, published_at: created.published_at, author } as ReviewListItem, ...(list ?? [])]);
        showToast(tr("Sharhingiz qo'shildi"));
      } else {
        showToast(tr("Sharhingiz yuborildi, tekshiruvdan so'ng chiqadi"));
      }
      setText("");
      setStars(0);
    } catch (err) {
      const already = isApiError(err) && err.status === 409;
      showToast(already ? tr("Bu bron uchun sharh allaqachon yozilgan") : errorMessage(err), "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={tr("Sharhlar")}
      className={`fixed inset-0 z-50 flex flex-col max-w-md mx-auto animate-fade-in overflow-hidden pt-[var(--tg-safe-top)] ${
        dark ? "bg-[var(--background)] text-white" : "bg-white text-[#323232]"
      }`}
    >
      <div className="h-8 mt-[22px] px-5 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label={tr("Orqaga")}
          className={`w-8 h-8 flex items-center justify-center active:scale-90 transition-transform cursor-pointer ${dark ? "text-white" : "text-black"}`}
        >
          <ArrowLeftIcon className="w-8 h-8" />
        </button>
        <span className={`flex items-center gap-1.5 text-base font-medium ${dark ? "text-white/70" : "text-[#535353]"}`}>
          <StarIcon className="w-3.5 h-3.5" />
          {shownRating} ({shownCount})
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-5 pb-40 flex flex-col gap-2.5">
        {reviews === null ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={`h-24 rounded-xl animate-pulse ${dark ? "bg-white/5" : "bg-[#F3F3F3]"}`} />
          ))
        ) : reviews.length === 0 ? (
          <p className={`py-12 text-center text-sm ${dark ? "text-white/50" : "text-[#7A7A7A]"}`}>
            {tr("Hozircha sharhlar yo'q. Birinchi bo'lib sharh qoldiring!")}
          </p>
        ) : (
          reviews.map((rev, idx) => <ReviewCard key={rev.id || idx} review={rev} dark={dark} />)
        )}
      </div>

      <form
        onSubmit={submit}
        className={`absolute bottom-0 left-0 right-0 px-[18px] pt-2.5 pb-[max(var(--tg-safe-bottom),16px)] flex flex-col gap-2 ${dark ? "bg-[var(--background)]" : "bg-white"}`}
      >
        <div className="flex items-center justify-between px-1">
          <span className={`text-[13px] font-medium ${dark ? "text-white/60" : "text-[#7A7A7A]"}`}>{tr("Baholang")}</span>
          <div className="flex items-center gap-1" role="radiogroup" aria-label={tr("Baholang")}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={stars === n}
                aria-label={tr("{0} yulduz", n)}
                onClick={() => setStars(n)}
                className="p-0.5 active:scale-90 transition-transform"
              >
                <ReviewStarIcon className={`w-6 h-6 ${n <= stars ? "text-[#ECBA0B]" : dark ? "text-white/20" : "text-[#E5E5E5]"}`} />
              </button>
            ))}
          </div>
        </div>
        <label className={`h-11 px-3.5 rounded-[14px] flex items-center gap-2.5 ${dark ? "bg-[#393939]" : "bg-[#F3F3F3]"}`}>
          <span className="sr-only">{tr("Sharh yozish")}</span>
          <input
            type="text"
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
            placeholder={tr("Izoh yozing...")}
            className={`flex-1 min-w-0 bg-transparent text-base outline-none ${dark ? "text-white placeholder:text-white/40" : "text-black placeholder:text-[#7A7A7A]"}`}
          />
          <button
            type="submit"
            aria-label={tr("Yuborish")}
            disabled={sending || (stars === 0 && !text.trim())}
            className="shrink-0 text-[#FF6A00] disabled:opacity-40 active:scale-90 transition-transform cursor-pointer"
          >
            <SendPlaneIcon className="w-[23px] h-[23px]" />
          </button>
        </label>
      </form>
    </div>
  );
}
