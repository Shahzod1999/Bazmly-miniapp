"use client";

import { tr } from "@/lib/i18n";
import { useTelegramBackButton } from "@/lib/telegram";
import { useGoBack } from "@/lib/use-go-back";
import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Share2,
  Bookmark,
  BadgePercent,
  Star,
  Users,
  MapPin,
  ArrowRight,
  Snowflake,
  Mic,
  Drama,
  Utensils,
  Wifi,
  CheckCircle,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import Image from "next/image";
import { useTheme } from "@/components/theme-provider";
import ToyxonaFlowModal from "@/components/toyxona-flow-modal";
import { useAuth } from "@/contexts/AuthContext";
import { engagementService, venueService } from "@/lib/api";
import { formatRating, formatSom } from "@/lib/format";
import { errorMessage, useApiQuery } from "@/lib/use-api";
import { ReviewsSheet } from "@/components/reviews/reviews-sheet";
import { parseHallsTagline } from "@/lib/halls";
import { MediaViewer, type MediaItem } from "@/components/media-viewer";
import { useOpenNow } from "@/lib/open-now";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

export default function ToyxonaDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const venueId = Number(params?.id);
  const { user } = useAuth();
  const detailQuery = useApiQuery(Number.isInteger(venueId) && venueId > 0 ? `venue:${venueId}` : null, () => venueService.getVenueDetail(venueId));
  const detail = detailQuery.state.status === "success" ? detailQuery.state.data : null;
  const venue = detail?.venue ?? null;
  // Ochiq/yopiq: Toshkent vaqti bilan, har daqiqada yangilanadi
  const isOpen = useOpenNow(detail?.working_hours, detail?.is_open_now ?? false);
  // Galereya: avval videolar (yuklanmagani tashlab ketiladi), keyin rasmlar
  const [brokenVideos, setBrokenVideos] = useState<string[]>([]);
  const videos = (detail?.videos ?? []).filter((v) => !brokenVideos.includes(v));
  const photoUrls = (detail?.photos ?? []).map((p) => p.url);
  const gallery = [...videos, ...photoUrls];
  const isVideo = (url: string | null) => Boolean(url && videos.includes(url));
  // YouTube videolar: galereyada muqova rasmi, bosilganda to'liq ekranda o'ynaydi
  const ytId = (url: string | null) => (isVideo(url) ? youtubeId(url) : null);
  const poster = detail?.photos.find((p) => p.is_cover)?.url ?? photoUrls[0];
  const [pickedImage, setPickedImage] = useState<string | null>(null);
  const picked = pickedImage && gallery.includes(pickedImage) ? pickedImage : null;
  const activeImage = picked ?? videos[0] ?? detail?.photos.find((p) => p.is_cover)?.url ?? gallery[0] ?? null;
  const setActiveImage = setPickedImage;
  // To'liq ekranli ko'rish (rasm yoki video ustiga bosilganda)
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const media: MediaItem[] = gallery.map((url) => ({ url, kind: ytId(url) ? "youtube" : isVideo(url) ? "video" : "image" }));
  // Bosh videoning ovozi: avval ovozi bilan; brauzer ruxsat bermasa — ovozsiz va birinchi teginishda ovoz yoqiladi
  const heroVideo = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const autoMuted = useRef(false);
  const activeYt = ytId(activeImage);
  const activeIsVideo = isVideo(activeImage) && !activeYt;
  useEffect(() => {
    const v = heroVideo.current;
    if (!v || !activeIsVideo) return;
    v.muted = false;
    autoMuted.current = false;
    v.play()
      .then(() => setMuted(false))
      .catch(() => {
        v.muted = true;
        autoMuted.current = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    const unlock = () => {
      if (!autoMuted.current || !heroVideo.current) return;
      autoMuted.current = false;
      heroVideo.current.muted = false;
      heroVideo.current.play().catch(() => {});
      setMuted(false);
    };
    document.addEventListener("pointerdown", unlock, { once: true, capture: true });
    return () => document.removeEventListener("pointerdown", unlock, { capture: true });
  }, [activeImage, activeIsVideo]);
  const toggleSound = () => {
    const v = heroVideo.current;
    if (!v) return;
    autoMuted.current = false;
    v.muted = !v.muted;
    if (!v.muted) v.play().catch(() => {});
    setMuted(v.muted);
  };
  const favorites = useApiQuery(user ? `favorites:${user.id}` : null, () => engagementService.getFavorites());
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const isSaved = savedOverride ?? (favorites.state.status === "success" ? favorites.state.data.some((f) => f.venue.id === venueId) : false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const goBack = useGoBack();
  useTelegramBackButton(goBack, !showBookingModal && !showReviews && viewerAt === null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setToastMessage(tr("Havola buferga nusxalandi!"));
    } catch {
      setToastMessage(tr("Havolani nusxalab bo'lmadi"));
    }
  };

  const handleToggleSave = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/toyxona/${venueId}`)}`);
      return;
    }
    try {
      const res = await engagementService.toggleFavorite(venueId);
      setSavedOverride(res.is_favorite);
      setToastMessage(res.is_favorite ? tr("Sevimlilarga saqlandi ❤️") : tr("Saqlanganlardan olib tashlandi"));
    } catch (err) {
      setToastMessage(errorMessage(err, tr("Saqlab bo'lmadi")));
    }
  };

  const openBooking = () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/toyxona/${venueId}`)}`);
      return;
    }
    setShowBookingModal(true);
  };

  // Restoranlar o'z sahifasida ochiladi
  const isRestaurant = detail !== null && detail.venue_type !== "toyxona";
  useEffect(() => {
    if (isRestaurant) router.replace(`/venue/${venueId}`);
  }, [isRestaurant, router, venueId]);

  if (detailQuery.state.status === "error" || !(venueId > 0)) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm font-bold">
          {detailQuery.state.status === "error" ? errorMessage(detailQuery.state.error, tr("To'yxona ma'lumotlarini yuklab bo'lmadi")) : tr("To'yxona topilmadi")}
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={goBack} className="px-5 py-3 rounded-2xl border border-zinc-200 dark:border-white/10 text-sm font-bold">
            {tr("Orqaga")}
          </button>
          {detailQuery.state.status === "error" && (
            <button type="button" onClick={detailQuery.retry} className="px-5 py-3 rounded-2xl bg-[#E85102] text-white text-sm font-bold">
              {tr("Qayta urinish")}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!detail || !venue || isRestaurant) {
    return (
      <div className={`w-full min-h-screen animate-pulse ${isDark ? "bg-[#1E1E1E]" : "bg-white"}`}>
        <div className="w-full h-80 bg-zinc-200 dark:bg-zinc-800" />
        <div className="p-5 space-y-3">
          <div className="h-6 w-2/3 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-1/2 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-20 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
    );
  }

  const rating = formatRating(venue.rating_avg);
  const discount = Number(venue.discount_percent || 0);
  // Hamkor panelda saqlangan zallar (nomi, sig'imi)
  const halls = parseHallsTagline(venue.tagline);
  const capacity =
    venue.capacity_min && venue.capacity_max
      ? tr("{0} - {1} gacha odam", venue.capacity_min, venue.capacity_max)
      : venue.capacity_max
      ? tr("{0} gacha odam", venue.capacity_max)
      : null;
  const amenities =
    detail.amenities.length > 0
      ? detail.amenities.map((a) => ({ label: a.name, type: a.slug, icon: a.icon_url }))
      : DEFAULT_AMENITIES.map((a) => ({ ...a, label: tr(a.label), icon: null as string | null }));
  const address = `${venue.street}${venue.house_number ? `, ${venue.house_number}` : ""}`;

  return (
    <div
      className={`w-full min-h-screen flex flex-col relative transition-colors duration-300 select-none pb-12 ${
        isDark ? "bg-[#1E1E1E] text-white" : "bg-white text-zinc-900"
      }`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-[calc(var(--tg-safe-top)+24px)] left-1/2 transform -translate-x-1/2 z-[80] px-4 py-2.5 rounded-2xl bg-zinc-900/90 text-white text-xs font-semibold shadow-2xl flex items-center gap-2 border border-white/10 backdrop-blur-md animate-fade-in">
          <CheckCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Image Viewport (Full-bleed edge-to-edge) */}
      <div className="w-full h-80 sm:h-96 relative overflow-hidden shrink-0">
        {activeYt ? (
          <>
            <Image src={youtubeThumb(activeYt)} alt={venue.name} fill unoptimized priority sizes="448px" className="object-cover" />
            <span className="pointer-events-none absolute inset-0 z-[6] grid place-items-center" data-testid="venue-youtube">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-black/55 backdrop-blur-md">
                <Play className="ml-1 h-7 w-7 fill-white text-white" aria-hidden="true" />
              </span>
            </span>
          </>
        ) : activeIsVideo && activeImage ? (
          <video
            ref={heroVideo}
            key={activeImage}
            src={activeImage}
            poster={poster}
            autoPlay
            muted={muted}
            loop
            playsInline
            preload="auto"
            aria-label={venue.name}
            data-testid="venue-video"
            onError={() => setBrokenVideos((b) => [...b, activeImage])}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : activeImage ? (
          <Image src={activeImage} alt={venue.name} fill unoptimized priority sizes="448px" className="object-cover transition-all duration-300" />
        ) : (
          <div className="w-full h-full bg-zinc-200 dark:bg-zinc-800" aria-hidden="true" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />
        {activeImage && (
          <button
            type="button"
            aria-label={tr("Kattalashtirib ko‘rish")}
            onClick={() => {
              heroVideo.current?.pause();
              setViewerAt(Math.max(0, gallery.indexOf(activeImage)));
            }}
            className="absolute inset-0 z-[5] cursor-zoom-in"
          />
        )}
        {activeIsVideo && (
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? tr("Ovozni yoqish") : tr("Ovozni o‘chirish")}
            className="absolute right-4 bottom-[76px] z-10 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md active:scale-95"
          >
            {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>
        )}

        {/* Top Navigation Buttons */}
        <div className="absolute top-5 left-4 right-4 flex items-center justify-between z-10">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-md"
            aria-label={tr("Orqaga")}
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleShare}
              className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-md"
              aria-label={tr("Ulashish")}
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button
              onClick={handleToggleSave}
              className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-md"
              aria-label={tr("Saqlash")}
            >
              <Bookmark
                className={`w-5 h-5 ${isSaved ? "fill-[#E85102] text-[#E85102]" : "text-white"}`}
              />
            </button>
          </div>
        </div>

        {/* Bottom Gallery Thumbnails */}
        <div className="absolute bottom-3.5 left-0 right-0 z-10 flex justify-center px-4">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 max-w-full">
            {gallery.length > 1 && gallery.map((thumb, idx) => {
              const isSel = activeImage === thumb;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(thumb)}
                  className={`w-11 h-11 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer shadow-sm ${
                    isSel
                      ? "border-[#E85102] scale-105 opacity-100 ring-2 ring-[#E85102]/40"
                      : "border-white/80 opacity-85 hover:opacity-100"
                  }`}
                >
                  {ytId(thumb) ? (
                    <span className="relative block h-full w-full bg-black" aria-label={tr("{0}-video", idx + 1)}>
                      <Image src={youtubeThumb(ytId(thumb)!)} alt="" width={44} height={44} unoptimized className="h-full w-full object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/25">
                        <Play className="h-4 w-4 fill-white text-white" aria-hidden="true" />
                      </span>
                    </span>
                  ) : isVideo(thumb) ? (
                    <span className="relative block h-full w-full bg-black" aria-label={tr("{0}-video", idx + 1)}>
                      {/* #t — iOS'da ham birinchi kadr ko'rinsin */}
                      <video src={`${thumb}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 grid place-items-center bg-black/25">
                        <Play className="h-4 w-4 fill-white text-white" aria-hidden="true" />
                      </span>
                    </span>
                  ) : (
                    <Image src={thumb} alt={tr("{0}-rasm", idx + 1 - videos.length)} width={44} height={44} unoptimized className="w-full h-full object-cover" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Venue Information Body */}
      <div className="p-5 space-y-4">
        {/* Row 1: Badges & Rating */}
        <div className="flex items-center justify-between">
          {discount > 0 ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF8EE] border border-[#A7E9BE] text-[#16A34A] text-xs font-semibold">
              <BadgePercent className="w-3.5 h-3.5" />
              <span>{Math.round(discount)}{tr("% chegirma")}</span>
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => setShowReviews(true)}
            className="flex items-center gap-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 active:scale-95 transition-transform cursor-pointer"
          >
            <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
            <span>{rating ? tr("{0} ({1} ta sharh)", rating, venue.reviews_count) : tr("Sharh yozish")}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Row 2: Title & Status */}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {venue.name}
          </h1>
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#16A34A] dark:text-[#22C55E]">
            <span className={`w-2 h-2 rounded-full ${isOpen ? "bg-[#16A34A] dark:bg-[#22C55E]" : "bg-zinc-400"}`} />
            <span className={isOpen ? "" : "text-zinc-500"}>{isOpen ? tr("Ochiq") : tr("Yopiq")}</span>
          </div>
        </div>

        {/* Row 3: Specifications */}
        <div className="space-y-2.5 pt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          <div className="flex items-center gap-2.5">
            <svg
              className="w-4 h-4 text-zinc-500 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
            <span>{venue.base_price ? tr("{0} · 1 kishi", formatSom(venue.base_price)) : tr("Narx kelishiladi")}</span>
          </div>

          {capacity && (
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-zinc-500 shrink-0" />
              <span>{capacity}</span>
            </div>
          )}

          {halls && (
            <div className="flex flex-wrap gap-2 pl-[26px]" data-testid="venue-halls">
              {halls.map((h) => (
                <span
                  key={h.key + h.name}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200"
                >
                  {tr(h.name)}
                  <span className="font-medium text-zinc-400">{tr("{0} kishigacha", h.capacity)}</span>
                </span>
              ))}
            </div>
          )}

          {venue.requires_deposit && (
            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center gap-1 bg-[#16A34A] text-white px-2.5 py-0.5 rounded-lg text-xs font-bold">
                <span className="text-xs font-black">%</span>
                <span>{tr("Depozitlik")}{venue.deposit_percent ? ` (${Math.round(Number(venue.deposit_percent))}%)` : ""}</span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-zinc-500 shrink-0" />
            <span>{address}</span>
          </div>
        </div>

        {/* Row 4: Jami narx & Band qilish Button */}
        <div className="pt-2 pb-1 flex items-center justify-between gap-4">
          <div>
            <span className="text-xs text-zinc-400 block font-normal">{tr("Narx (1 kishi)")}</span>
            <span className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
              {venue.base_price ? formatSom(venue.base_price) : "—"}
            </span>
          </div>
          <button
            onClick={openBooking}
            className="px-6 py-3.5 rounded-2xl bg-[#E85102] hover:bg-[#C94600] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-md shadow-[#E85102]/25 cursor-pointer"
          >
            <span>{tr("Band qilish")}</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Row 5: Tavsif */}
        <div className="space-y-1.5 pt-2">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">{tr("Tavsif")}</h2>
          <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 leading-relaxed whitespace-pre-line">
            {venue.description || (halls ? null : venue.tagline) || tr("Tavsif hali qo'shilmagan.")}
          </p>
        </div>

        {/* Row 6: Qulayliklar (Figma: 2 ustun, 6 ta karta). Backend'da yo'q bo'lsa — to'yxonalarning asosiy qulayliklari */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          {amenities.map((item, idx) => (
            <div
              key={`${item.type}-${idx}`}
              className={`flex items-center gap-3 min-h-[68px] px-3 py-3 rounded-[20px] border ${
                isDark ? "bg-zinc-800/80 border-white/5 text-zinc-100" : "bg-white border-zinc-100 text-zinc-900"
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-[#FFF4ED] dark:bg-[#E85102]/10 text-[#E85102] flex items-center justify-center shrink-0" aria-hidden="true">
                <AmenityIcon type={item.type} icon={item.icon} />
              </div>
              {/* "Wi-Fi" chiziqcha joyidan bo'linmasin */}
              <span className="text-[13px] font-medium leading-[17px]">{item.label.replace("Wi-Fi", "Wi\u2011Fi")}</span>
            </div>
          ))}
        </div>

      </div>

      {/* Booking Flow Modal when "Band qilish" is pressed */}
      {viewerAt !== null && (
        <MediaViewer
          items={media}
          start={viewerAt}
          onClose={() => {
            setViewerAt(null);
            heroVideo.current?.play().catch(() => {});
          }}
        />
      )}

      {showReviews && (
        <ReviewsSheet venueId={venue.id} dark={isDark} onClose={() => setShowReviews(false)} rating={venue.rating_avg} count={venue.reviews_count} />
      )}

      {showBookingModal && (
        <ToyxonaFlowModal isOpen={showBookingModal} onClose={() => setShowBookingModal(false)} theme={theme} venue={detail} />
      )}
    </div>
  );
}

/** Backend'da qulayliklar kiritilmagan to'yxonalar uchun (Figma) */
const DEFAULT_AMENITIES = [
  { type: "parking", label: "Keng avtoturargoh" },
  { type: "audio", label: "Akustik tizim" },
  { type: "stage", label: "Katta sahna" },
  { type: "ac", label: "Konditsioner" },
  { type: "kitchen", label: "Professional oshxona" },
  { type: "wifi", label: "Yuqori tezlikdagi Wi-Fi" },
] as const;

function AmenityIcon({ type, icon }: { type: string; icon: string | null }) {
  switch (type) {
    case "parking":
      return <span className="font-extrabold text-lg leading-none">P</span>;
    case "audio":
      return <Mic className="w-5 h-5 stroke-[2.4]" />;
    case "stage":
      return <Drama className="w-5 h-5 stroke-[2.2]" />;
    case "ac":
      return <Snowflake className="w-5 h-5 stroke-[2.4]" />;
    case "kitchen":
      return <Utensils className="w-5 h-5 stroke-[2.4]" />;
    case "wifi":
      return <Wifi className="w-5 h-5 stroke-[2.6]" />;
    default:
      return icon ? (
        <Image src={icon} alt="" width={20} height={20} unoptimized className="w-5 h-5 object-contain" />
      ) : (
        <CheckCircle className="w-5 h-5 stroke-[2.2]" />
      );
  }
}
