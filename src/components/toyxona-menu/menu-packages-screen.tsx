"use client";

import { tr } from "@/lib/i18n";
import React, { useState } from "react";
import { ArrowRight, ChevronLeft, Columns3, UtensilsCrossed } from "lucide-react";
import { formatSom } from "@/lib/format";
import { hapticSelection } from "@/lib/telegram";
import PackageCard, { packageAvailable } from "./package-card";
import PackageCompareSheet from "./package-compare-sheet";
import PackageFullMenu from "./package-full-menu";
import PackageGallery from "./package-gallery";
import { compareRows, type MenuPackage } from "./types";

/*
 * "Menyu paketlari" (Figma): to'yxona hamkor panelda kiritgan tayyor dasturxon paketlari.
 * Mehmonlar soni bron oqimining 2-qadamidan keladi (bu yerda +/− yo'q) — har paket narxi shu songa hisoblanadi.
 * Kartani bossangiz stol rasmi va ichidagi taomlar ochiladi.
 */

type LoadState = { status: "loading" } | { status: "error"; retry: () => void } | { status: "success"; packages: MenuPackage[] };

interface MenuPackagesScreenProps {
  venueName: string;
  /** Sarlavha ostidagi sig'im (masalan, 500 kishigacha) */
  capacityMax?: number | null;
  guests: number;
  state: LoadState;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Tanlov tasdiqlandi — bron oqimiga qaytish */
  onConfirm: () => void;
  onClose: () => void;
  /** Mehmonlar sonini o'zgartirish (bron oqimining 2-qadami) */
  onEditGuests?: () => void;
  /** Pastki tugma matni */
  confirmLabel?: string;
}

export default function MenuPackagesScreen({
  venueName,
  capacityMax,
  guests,
  state,
  selectedId,
  onSelect,
  onConfirm,
  onClose,
  onEditGuests,
  confirmLabel = tr("Tanlash"),
}: MenuPackagesScreenProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [gallery, setGallery] = useState<{ id: string; index: number } | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);

  const packages = state.status === "success" ? state.packages : [];
  const selected = packages.find((p) => p.id === selectedId) ?? null;
  const galleryPkg = gallery ? packages.find((p) => p.id === gallery.id) : null;
  const canSelect = (id: string) => {
    const pkg = packages.find((p) => p.id === id);
    return pkg ? packageAvailable(pkg, guests) : false;
  };

  const pick = (id: string) => {
    if (!canSelect(id)) return;
    onSelect(id);
    hapticSelection();
  };

  const subtitle = [venueName, capacityMax ? tr("{0} kishigacha", capacityMax) : null].filter(Boolean).join(" · ");

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#F7F5F3] dark:bg-[#1E1E1E] text-zinc-900 dark:text-white animate-fade-in pt-[var(--tg-safe-top)] pb-[var(--tg-safe-bottom)]">
      {/* Sarlavha */}
      <header className="shrink-0 bg-white dark:bg-[#1E1E1E] border-b border-zinc-100 dark:border-white/5">
        <div className="h-14 px-2 flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("Orqaga")}
            className="w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
          </button>
          <div className="flex-1 min-w-0 text-center">
            <h2 className="text-[17px] leading-[22px] font-bold">{tr("Menyu paketlari")}</h2>
            {subtitle && <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => packages.length > 1 && setCompareOpen(true)}
            disabled={packages.length < 2}
            aria-label={tr("Paketlarni solishtirish")}
            className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-0"
          >
            <Columns3 className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-6 space-y-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Mehmonlar soni — 2-qadamda tanlangan */}
        {guests > 0 && (
        <section className="px-4 py-3.5 rounded-2xl bg-white dark:bg-[#252528] shadow-[0_2px_12px_rgba(28,20,16,0.06)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold">{tr("Mehmonlar soni:")}{" "}{guests}{" "}{tr("kishi")}</h3>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{tr("Jami summa avtomatik hisoblanadi")}</p>
          </div>
          {onEditGuests && (
            <button
              type="button"
              onClick={onEditGuests}
              className="shrink-0 h-9 px-3.5 rounded-full bg-[#F5F5F7] dark:bg-white/10 text-[13px] font-semibold cursor-pointer active:scale-95 transition-all"
            >
              {tr("O‘zgartirish")}
            </button>
          )}
        </section>
        )}

        {state.status === "loading" && (
          <div className="space-y-4" aria-label={tr("Yuklanmoqda")}>
            {[0, 1].map((i) => (
              <div key={i} className="h-[340px] rounded-2xl bg-white dark:bg-[#252528] animate-pulse" />
            ))}
          </div>
        )}

        {state.status === "error" && (
          <div className="px-5 py-8 rounded-2xl bg-white dark:bg-[#252528] text-center space-y-3">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{tr("Paketlarni yuklab bo‘lmadi.")}</p>
            <button type="button" onClick={state.retry} className="text-sm font-bold text-[#E85102] cursor-pointer">
              {tr("Qayta urinish")}
            </button>
          </div>
        )}

        {state.status === "success" && packages.length === 0 && (
          <div className="flex flex-col items-center text-center gap-3 px-6 py-10 rounded-2xl bg-white dark:bg-[#252528]">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF2EA] dark:bg-[#E85102]/10 text-[#E85102] flex items-center justify-center" aria-hidden="true">
              <UtensilsCrossed className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold">{tr("Paketlar hali qo‘shilmagan")}</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {tr("To‘yxona tayyor dasturxon paketlarini kiritgach, shu yerda chiqadi. Hozircha “O‘zimiz tayyorlaymiz” bilan bron qilishingiz mumkin.")}
            </p>
          </div>
        )}

        {packages.length > 0 && (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight">{packages.length}{" "}{tr("ta paket")}</h3>
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{tr("Narxlar 1 kishi uchun, xizmat haqi bilan")}</p>
              </div>
              {packages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="shrink-0 h-11 px-3.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#252528] flex items-center gap-2 text-sm font-semibold cursor-pointer active:scale-95 transition-all"
                >
                  <Columns3 className="w-5 h-5" />
                  {tr("Solishtirish")}
                </button>
              )}
            </div>

            {packages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                guests={guests}
                selected={pkg.id === selectedId}
                expanded={pkg.id === expandedId}
                onSelect={() => pick(pkg.id)}
                onToggleItems={() => setExpandedId((prev) => (prev === pkg.id ? null : pkg.id))}
                onOpenPhoto={(index) => setGallery({ id: pkg.id, index })}
                onOpenMenu={() => setMenuId(pkg.id)}
              />
            ))}
          </>
        )}
      </div>

      {/* Pastki panel: tanlangan paket va jami */}
      {selected && (
        <div className="shrink-0 px-4 py-3 rounded-t-3xl bg-white dark:bg-[#252528] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400 truncate">
              {guests > 0 ? tr("{0} · {1} mehmon × {2}", selected.name, guests, formatSom(selected.pricePerGuest)) : tr("{0} · 1 kishi uchun", selected.name)}
            </p>
            <p className="text-xl font-extrabold tracking-tight truncate">{formatSom(selected.pricePerGuest * Math.max(1, guests))}</p>
          </div>
          <button
            type="button"
            onClick={onConfirm}
            className="shrink-0 h-14 px-5 rounded-2xl bg-[#E85102] hover:bg-[#C94600] text-white text-base font-bold flex items-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
          >
            {confirmLabel}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {menuId && packages.some((p) => p.id === menuId) && (
        <PackageFullMenu
          packages={packages}
          packageId={menuId}
          guests={guests}
          selectedId={selectedId}
          onChangePackage={setMenuId}
          onOpenPhoto={(index) => setGallery({ id: menuId, index })}
          onSelect={() => {
            pick(menuId);
            setMenuId(null);
          }}
          onClose={() => setMenuId(null)}
        />
      )}

      {galleryPkg && galleryPkg.photos.length > 0 && (
        <PackageGallery
          pkg={galleryPkg}
          initialIndex={gallery?.index ?? 0}
          canSelect={canSelect(galleryPkg.id)}
          onClose={() => setGallery(null)}
          onSelectPackage={() => {
            pick(galleryPkg.id);
            setGallery(null);
          }}
        />
      )}

      {compareOpen && (
        <PackageCompareSheet
          packages={packages}
          rows={compareRows(packages)}
          highlightId={selectedId}
          canSelect={canSelect}
          onClose={() => setCompareOpen(false)}
          onOpenGallery={(id) => {
            setCompareOpen(false);
            setGallery({ id, index: 0 });
          }}
          onSelectPackage={(id) => {
            pick(id);
            setCompareOpen(false);
          }}
        />
      )}
    </div>
  );
}
