"use client";

import { tr } from "@/lib/i18n";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, ChevronRight, Heart, ImageOff, Map, MapPin, Star, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { showToast } from "@/components/app-toast";
import { toggleFavorite, useFavoriteIds } from "@/lib/favorites";
import { errorMessage } from "@/lib/use-api";
import { venueService, type VenueListItem } from "@/lib/api";
import { formatDate, formatDistance, formatRating, formatSom, weekdayShortMon0 } from "@/lib/format";
import { parseHallsTagline } from "@/lib/halls";
import { hoursStatus, tashkentToday, useNow, useOpenNow } from "@/lib/open-now";

/* Bosh sahifadagi muassasa kartalari: dizayn avvalgidek, barcha qiymatlar API'dan. */

interface CardProps {
  venue: VenueListItem;
  isToyxona: boolean;
  dark: boolean;
}

function venueLink(venue: VenueListItem, isToyxona: boolean) {
  // "Umumiy" bo'limida turi backend'dan olinadi
  const hall = venue.venue_type ? venue.venue_type === "toyxona" : isToyxona;
  return hall ? `/toyxona/${venue.id}` : `/venue/${venue.id}`;
}

function Cover({ venue, rounded, hoverScale }: { venue: VenueListItem; rounded: string; hoverScale: string }) {
  if (!venue.cover_url) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center bg-zinc-100 dark:bg-white/5 text-zinc-400 ${rounded}`}>
        <ImageOff className="h-8 w-8" aria-hidden="true" />
      </div>
    );
  }
  return (
    <Image
      src={venue.cover_url}
      alt={venue.name}
      fill
      unoptimized
      sizes="(max-width: 448px) 100vw, 448px"
      className={`object-cover transition-transform duration-500 ${hoverScale}`}
    />
  );
}

function StatusRow({ venue, small, overlay }: { venue: VenueListItem; small?: boolean; overlay?: boolean }) {
  // Toshkent vaqti bilan, har daqiqada yangilanadi
  const now = useNow();
  const fallbackOpen = useOpenNow(venue.working_hours, venue.is_open_now);
  const status = hoursStatus(venue.working_hours, now);
  const open = status ? status.open : fallbackOpen;
  const soon = status?.open === true && status.closingSoon;

  let label = open ? tr("Ochiq") : tr("Yopiq");
  let detail = "";
  if (status?.open) {
    if (status.allDay) detail = tr("Kecha-kunduz");
    else if (status.closingSoon) {
      label = tr("Tez orada yopiladi");
      detail = status.closesAt;
    } else detail = tr("{0} gacha", status.closesAt);
  } else if (status && !status.open) {
    detail =
      status.inDays === 0
        ? tr("{0} da ochiladi", status.opensAt)
        : status.inDays === 1
          ? tr("Ertaga {0} da", status.opensAt)
          : tr("{0}, {1} da", weekdayShortMon0(status.weekday), status.opensAt);
  }

  const tone = soon ? "text-[#D97706] dark:text-[#F59E0B]" : open ? "text-[#16A34A] dark:text-[#22C55E]" : "text-zinc-500 dark:text-zinc-400";
  const dot = soon ? "bg-[#D97706] dark:bg-[#F59E0B]" : open ? "bg-[#16A34A] dark:bg-[#22C55E]" : "bg-zinc-400";
  if (overlay) {
    // Rasm ustida: to'yxona uchun ikkinchi darajali ma'lumot, alohida qator egallamaydi
    const overlayDot = soon ? "bg-[#F59E0B]" : open ? "bg-[#22C55E]" : "bg-zinc-300";
    return (
      <div
        className="flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm"
        data-testid="venue-status"
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${overlayDot}`} />
        <span className="shrink-0">{label}</span>
        {detail && (
          <span className="truncate font-medium text-white/80">
            {" · "}
            {detail}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className={`flex min-w-0 items-center gap-1.5 ${small ? "text-xs" : "text-sm"} font-semibold ${tone}`} data-testid="venue-status">
      <span className={`${small ? "w-1.5 h-1.5" : "w-2 h-2"} shrink-0 rounded-full ${dot}`} />
      <span className="shrink-0">{label}</span>
      {detail && (
        <span className="truncate font-medium text-zinc-500 dark:text-zinc-400">
          {" · "}
          {detail}
        </span>
      )}
    </div>
  );
}

/** Reyting; sharh bo'lmasa "Yangi" belgisi ("0 sharh" o'rniga) */
function RatingBadge({ venue, dark, small }: { venue: VenueListItem; dark: boolean; small?: boolean }) {
  const rating = formatRating(venue.rating_avg);
  if (!rating || venue.reviews_count <= 0) {
    return (
      <span className="shrink-0 rounded-full border border-[#E85102]/40 px-2 py-0.5 text-[11px] font-semibold text-[#E85102]">{tr("Yangi")}</span>
    );
  }
  return (
    <div className={`flex items-center ${small ? "gap-1 text-xs sm:text-sm font-bold" : "gap-1.5 text-sm"} shrink-0`}>
      <Star className={`${small ? "h-3.5 w-3.5" : "h-4 w-4"} fill-[#F59E0B] text-[#F59E0B]`} />
      <span className={`font-semibold ${dark ? "text-white" : "text-zinc-900"}`}>{rating}</span>
      {!small && <span className={dark ? "text-zinc-400" : "text-zinc-500"}>({venue.reviews_count}{" "}{tr("ta sharh)")}</span>}
    </div>
  );
}

function capacityLabel(min: number | null | undefined, max: number | null | undefined): string {
  if (min && max) return tr("{0}–{1} kishi", min, max);
  if (max) return tr("{0} kishigacha", max);
  if (min) return tr("{0} kishidan", min);
  return "";
}

/** Eng yaqin bo'sh sana: ro'yxat chizilgach alohida yuklanadi, topilmasa qator ko'rinmaydi */
function useNextFreeDate(venue: VenueListItem, enabled: boolean): string | null {
  const [date, setDate] = useState<string | null>(null);
  const minAdvance = venue.card?.min_advance_booking_days;
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    venueService.getNextFreeDate(venue.id, { hours: venue.working_hours, minAdvanceDays: minAdvance }).then((d) => {
      if (alive) setDate(d);
    });
    return () => {
      alive = false;
    };
  }, [enabled, venue.id, venue.working_hours, minAdvance]);
  return date;
}

function freeDateLabel(iso: string): string {
  const today = tashkentToday();
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  if (iso === today) return tr("Bugun bo'sh");
  if (iso === tomorrow) return tr("Ertaga bo'sh");
  return tr("Eng yaqin bo'sh sana: {0}", formatDate(iso, false));
}

/** To'yxona kartasidagi rasmlar: surib ko'riladi, pastda nuqtalar */
function PhotoStrip({ venue }: { venue: VenueListItem }) {
  const photos = venue.card?.photos?.length ? venue.card.photos : venue.cover_url ? [venue.cover_url] : [];
  const [index, setIndex] = useState(0);
  if (photos.length <= 1) return <Cover venue={photos[0] ? { ...venue, cover_url: photos[0] } : venue} rounded="rounded-2xl" hoverScale="group-hover:scale-105" />;
  return (
    <>
      <div
        className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        data-testid="card-photos"
      >
        {photos.map((url, i) => (
          <div key={url} className="relative h-full w-full shrink-0 snap-center">
            <Image
              src={url}
              alt={i === 0 ? venue.name : `${venue.name} ${i + 1}`}
              fill
              unoptimized
              loading={i === 0 ? "eager" : "lazy"}
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 flex gap-1" aria-hidden="true">
        {photos.map((url, i) => (
          <span key={url} className={`h-1.5 rounded-full bg-white transition-all ${i === index ? "w-3.5" : "w-1.5 opacity-60"}`} />
        ))}
      </div>
    </>
  );
}

function FavoriteButton({ venueId }: { venueId: number }) {
  const { user } = useAuth();
  const router = useRouter();
  const saved = useFavoriteIds(user?.id).has(venueId);
  return (
    <button
      type="button"
      aria-label={saved ? tr("Saqlanganlardan olib tashlash") : tr("Saqlash")}
      aria-pressed={saved}
      onClick={async () => {
        if (!user) {
          router.push(`/login?next=${encodeURIComponent(`/toyxona/${venueId}`)}`);
          return;
        }
        try {
          const now = await toggleFavorite(venueId);
          showToast(now ? tr("Sevimlilarga saqlandi ❤️") : tr("Saqlanganlardan olib tashlandi"));
        } catch (err) {
          showToast(errorMessage(err, tr("Saqlab bo'lmadi")), "error");
        }
      }}
      className="absolute right-7 top-7 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition active:scale-90"
      data-testid="favorite-toggle"
    >
      <Heart className={`h-[18px] w-[18px] ${saved ? "fill-[#E85102] text-[#E85102]" : ""}`} strokeWidth={2.2} />
    </button>
  );
}

/**
 * To'yxona kartasi (ixcham): rasm ustida belgilar, ish vaqti va ♡; pastda nom, sig'im · tuman,
 * eng yaqin bo'sh sana, narx va "Band qilish". Ma'lumoti yo'q qator chiqmaydi.
 */
function HallCard({ venue, dark }: { venue: VenueListItem; dark: boolean }) {
  const card = venue.card;
  const freeDate = useNextFreeDate(venue, true);
  const halls = parseHallsTagline(venue.tagline);
  const capacity = [capacityLabel(card?.capacity_min, card?.capacity_max), halls && halls.length > 1 ? tr("{0} ta zal", halls.length) : ""]
    .filter(Boolean)
    .join(" · ");
  const distance = formatDistance(venue.distance_m);
  const address = card?.street ? [card.street, card.house_number].filter(Boolean).join(", ") : "";
  const away = distance ? `${distance} ${tr("uzoqda")}` : "";
  const place = card?.area ? [card.area, away].filter(Boolean).join(" · ") : away || address || (halls ? "" : venue.tagline) || "";

  const parking = card?.amenities.find((a) => /park/i.test(a.slug) || /parking|avtoturargoh/i.test(a.name));
  const discount = Number(venue.discount_percent || 0);
  const chips = [
    discount > 0 ? tr("{0}% chegirma", Math.round(discount)) : null,
    venue.requires_deposit ? null : tr("Depozitsiz"),
    parking?.name,
  ]
    .filter(Boolean)
    .slice(0, 2) as string[];
  const price = venue.base_price ? formatSom(venue.base_price) : null;

  const muted = dark ? "text-zinc-300" : "text-zinc-600";
  const icon = "h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500";
  return (
    <div className="relative">
      <Link
        href={venueLink(venue, true)}
        className={`block w-full rounded-[28px] border p-4 text-left shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all group ${
          dark ? "bg-[#252525] border-white/5 hover:border-white/10" : "bg-white border-zinc-100 hover:border-zinc-200"
        }`}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-white/5">
          <PhotoStrip venue={venue} />
          {chips.length > 0 && (
            <div className="pointer-events-none absolute left-3 top-3 flex max-w-[70%] flex-wrap gap-1.5" data-testid="hall-chips">
              {chips.map((c) => (
                <span key={c} className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-sm backdrop-blur-sm">
                  {c}
                </span>
              ))}
            </div>
          )}
          <div className="pointer-events-none absolute bottom-3 left-3 max-w-[70%]">
            <StatusRow venue={venue} overlay />
          </div>
        </div>

        <div className="mt-3 space-y-1.5" data-testid="hall-info">
          <div className="flex items-center justify-between gap-2">
            <h3 className={`truncate text-[18px] font-bold tracking-tight ${dark ? "text-white" : "text-zinc-900"}`}>{venue.name}</h3>
            <RatingBadge venue={venue} dark={dark} />
          </div>

          {(capacity || place) && (
            <div className={`flex min-w-0 items-center gap-1.5 text-sm ${muted}`}>
              {capacity && (
                <>
                  <Users className={icon} aria-hidden="true" />
                  <span className="shrink-0">{capacity}</span>
                </>
              )}
              {capacity && place && <span className="text-zinc-300 dark:text-zinc-600">·</span>}
              {place && (
                <>
                  {distance ? <Map className={icon} aria-hidden="true" /> : <MapPin className={icon} aria-hidden="true" />}
                  <span className="truncate">{place}</span>
                </>
              )}
            </div>
          )}

          {freeDate && (
            <div className="flex items-center gap-1.5 text-sm font-medium text-[#16A34A] dark:text-[#22C55E]">
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{freeDateLabel(freeDate)}</span>
            </div>
          )}

          <div className="!mt-3 flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-white/5">
            {price ? (
              <span className="text-base font-extrabold text-[#E85102]">
                {price}
                <span className="text-xs font-medium text-zinc-400">
                  {" / "}
                  {tr("kishi")}
                </span>
              </span>
            ) : (
              <span className="text-sm font-medium text-zinc-400">{tr("Narx so'rov bo'yicha")}</span>
            )}
            <div className="flex shrink-0 items-center gap-1 rounded-full bg-[#E85102] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#E85102]/25 transition-all group-active:scale-95">
              <span>{tr("Band qilish")}</span>
              <ChevronRight className="h-3.5 w-3.5 stroke-[3]" />
            </div>
          </div>
        </div>
      </Link>
      <FavoriteButton venueId={venue.id} />
    </div>
  );
}

function DiscountBadge({ venue }: { venue: VenueListItem }) {
  const discount = Number(venue.discount_percent || 0);
  if (discount <= 0) return null;
  return (
    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16A34A] text-white text-xs font-bold shadow-md">
      <span className="w-3.5 h-3.5 rounded border border-white flex items-center justify-center text-xs leading-none font-black">%</span>
      <span>{Math.round(discount)}{tr("% chegirma")}</span>
    </div>
  );
}

/** Ro'yxatdagi birinchi (katta) karta */
export function FeaturedVenueCard({ venue, isToyxona, dark }: CardProps) {
  if (isToyxona) return <HallCard venue={venue} dark={dark} />;
  return <RestaurantFeaturedCard venue={venue} dark={dark} />;
}

function RestaurantFeaturedCard({ venue, dark }: { venue: VenueListItem; dark: boolean }) {
  const distance = formatDistance(venue.distance_m);

  return (
    <Link
        href={venueLink(venue, false)}
        className={`w-full border rounded-[28px] p-4 flex flex-col gap-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all block text-left group cursor-pointer ${
          dark ? "bg-[#252525] border-white/5 hover:border-white/10" : "bg-white border-zinc-100 hover:border-zinc-200"
        }`}
      >
        <div className={`w-full h-48 sm:h-52 rounded-2xl overflow-hidden relative`}>
          <Cover venue={venue} rounded="rounded-2xl" hoverScale="group-hover:scale-105" />
          <DiscountBadge venue={venue} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className={`text-[17px] sm:text-lg font-bold tracking-tight truncate ${dark ? "text-white" : "text-zinc-900"}`}>
              {venue.name}
            </h3>
            <RatingBadge venue={venue} dark={dark} />
          </div>

          <StatusRow venue={venue} />

          {(distance || venue.requires_deposit) && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {distance && (
                <div className={`flex items-center gap-1.5 text-sm font-normal ${dark ? "text-zinc-300" : "text-zinc-600"}`}>
                  <Map className="h-4 w-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span>{distance}{" "}{tr("uzoqda")}</span>
                </div>
              )}
              {distance && venue.requires_deposit && <span className="text-zinc-300 dark:text-zinc-600 select-none">|</span>}
              {venue.requires_deposit && (
                <div className="inline-flex items-center gap-1.5 bg-[#22C55E] text-white px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-xs">
                  <div className="w-3.5 h-3.5 rounded-[4px] border-[1.2px] border-white flex items-center justify-center text-xs font-bold leading-none shrink-0">%</div>
                  <span>{tr("Depozitlik")}</span>
                </div>
              )}
            </div>
          )}

          {venue.tagline && (
            <div className={`flex items-center gap-1.5 text-sm font-normal truncate ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
              <MapPin className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
              <span className="truncate">{venue.tagline}</span>
            </div>
          )}
        </div>
    </Link>
  );
}

/** 2x2 to'rdagi kichik karta */
export function GridVenueCard({ venue, isToyxona, dark }: CardProps) {
  const distance = formatDistance(venue.distance_m);

  return (
    <Link
        href={venueLink(venue, isToyxona)}
        className={`border rounded-[24px] p-3 flex flex-col gap-2.5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-left relative group transition-all cursor-pointer ${
          dark ? "bg-[#252525] border-white/5 shadow-lg" : "bg-white border-zinc-100"
        }`}
      >
        <div className="w-full aspect-square rounded-[18px] overflow-hidden relative">
          <Cover venue={venue} rounded="rounded-[18px]" hoverScale="group-hover:scale-105" />
        </div>

        <div className="space-y-1.5 pr-0.5">
          <div className="flex items-center justify-between gap-1">
            <h4 className={`text-sm sm:text-[15px] font-bold tracking-tight truncate ${dark ? "text-white" : "text-zinc-900"}`}>{venue.name}</h4>
            <RatingBadge venue={venue} dark={dark} small />
          </div>

          <StatusRow venue={venue} small />

          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-medium min-h-5">
            <div className="flex items-center gap-1 truncate">
              {distance && (
                <>
                  <Map className="h-3 w-3 shrink-0" />
                  <span>{distance}</span>
                </>
              )}
            </div>
            {isToyxona
              ? venue.base_price && <span className="font-bold text-xs text-zinc-900 dark:text-white shrink-0 ml-1">{formatSom(venue.base_price)}</span>
              : venue.requires_deposit && (
                  <div className="inline-flex items-center gap-1 bg-[#22C55E] text-white px-2 py-0.5 rounded-full text-xs font-semibold">
                    <span>%</span>
                    <span>{tr("Depozit")}</span>
                  </div>
                )}
          </div>

          <div className="w-full py-2 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 bg-[#E85102] hover:bg-[#C94600] text-white active:scale-95 transition-all shadow-sm shadow-[#E85102]/20 mt-1">
            <span>{isToyxona ? tr("Band qilish") : tr("Ko'rish")}</span>
            <ArrowRight className="h-3.5 w-3.5 stroke-[2.5] text-white" />
          </div>
        </div>
    </Link>
  );
}
