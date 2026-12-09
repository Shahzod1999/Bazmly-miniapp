"use client";

// To'liq ekranli galereya: rasm/video ustiga bosilganda ochiladi.
// Chapga-o'ngga surish (scroll-snap), rasmni ikki marta bosib yoki tugma bilan 2.5x kattalashtirish va surib ko'rish,
// videolar ovozi bilan (foydalanuvchi bosgani uchun brauzer ovozga ruxsat beradi), faqat ko'rinib turgani o'ynaydi.
import { tr } from "@/lib/i18n";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import { useTelegramBackButton } from "@/lib/telegram";
import { youtubeEmbed, youtubeId, youtubeThumb } from "@/lib/youtube";

export interface MediaItem {
  url: string;
  kind: "image" | "video" | "youtube";
}

export function MediaViewer({ items, start, onClose }: { items: MediaItem[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const videos = useRef(new Map<number, HTMLVideoElement>());
  const frames = useRef(new Map<number, HTMLDivElement>());
  useTelegramBackButton(onClose);

  // Boshlang'ich slaydga o'tish va sahifa aylanishini to'xtatish
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [start, onClose]);

  // Faqat ko'rinib turgan video o'ynaydi — ovozi bilan
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (i === index) {
        v.muted = false;
        v.play().catch(() => {
          // Brauzer ovozli ijroni rad etsa — ovozsiz, foydalanuvchi boshqaruvdan yoqadi
          v.muted = true;
          v.play().catch(() => {});
        });
      } else v.pause();
    });
  }, [index]);

  // Kattalashtirilganda rasm markazidan boshlanadi
  useEffect(() => {
    const f = frames.current.get(index);
    if (!f || !zoomed) return;
    requestAnimationFrame(() => {
      f.scrollLeft = (f.scrollWidth - f.clientWidth) / 2;
      f.scrollTop = (f.scrollHeight - f.clientHeight) / 2;
    });
  }, [zoomed, index]);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) {
      setIndex(i);
      setZoomed(false);
    }
  };
  const current = items[index];

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={tr("Galereya")} className="fixed inset-0 z-[90] mx-auto flex max-w-md flex-col bg-black">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-[calc(var(--tg-safe-top)+12px)] pb-3 bg-gradient-to-b from-black/70 to-transparent">
        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white tabular-nums">
          {index + 1} / {items.length}
        </span>
        <div className="flex items-center gap-2">
          {current?.kind === "image" && (
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? tr("Kichraytirish") : tr("Kattalashtirish")}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white active:scale-95"
            >
              {zoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label={tr("Yopish")} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white active:scale-95">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={track}
        onScroll={onScroll}
        className={`flex h-full w-full snap-x snap-mandatory scrollbar-none ${zoomed ? "overflow-hidden" : "overflow-x-auto"}`}
      >
        {items.map((m, i) => (
          <div key={m.url} className="relative h-full w-full shrink-0 snap-center" data-testid="viewer-slide">
            {m.kind === "youtube" ? (
              // 16:9 oyna o'rtada: tepasi va pasti bo'sh qoladi, u yerdan chapga-o'ngga surish mumkin.
              // Faqat ko'rinib turgan slaydda yuklanadi — boshqa slaydga o'tilganda video to'xtaydi.
              <div className="flex h-full w-full items-center justify-center">
                {i === index ? (
                  <iframe
                    src={youtubeEmbed(youtubeId(m.url)!)}
                    title={tr("{0}-video", i + 1)}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="aspect-video w-full border-0"
                    data-testid="viewer-youtube"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={youtubeThumb(youtubeId(m.url)!)} alt="" className="aspect-video w-full object-cover" />
                )}
              </div>
            ) : m.kind === "video" ? (
              <video
                ref={(el) => {
                  if (el) videos.current.set(i, el);
                  else videos.current.delete(i);
                }}
                src={m.url}
                controls
                playsInline
                loop
                preload={Math.abs(i - index) <= 1 ? "auto" : "metadata"}
                className="h-full w-full object-contain"
                aria-label={tr("{0}-video", i + 1)}
              />
            ) : (
              <div
                ref={(el) => {
                  if (el) frames.current.set(i, el);
                  else frames.current.delete(i);
                }}
                className={`flex h-full w-full ${zoomed && i === index ? "overflow-auto" : "items-center justify-center overflow-hidden"}`}
                onDoubleClick={() => setZoomed((z) => !z)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.url}
                  alt={tr("{0}-rasm", i + 1)}
                  draggable={false}
                  className={zoomed && i === index ? "max-w-none w-[250%] h-auto self-center" : "max-h-full max-w-full object-contain select-none"}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {items.length > 1 && current?.kind === "image" && (
        <div className="absolute inset-x-0 bottom-[calc(var(--tg-safe-bottom)+16px)] flex justify-center gap-1.5 pointer-events-none">
          {items.map((m, i) => (
            <span key={m.url} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/40"}`} />
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
