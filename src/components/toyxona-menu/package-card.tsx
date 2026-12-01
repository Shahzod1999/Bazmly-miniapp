"use client";

import { tr } from "@/lib/i18n";
import Image from "next/image";
import React, { useState } from "react";
import { Check, ChevronDown, ChevronRight, Images, List, UtensilsCrossed, Users } from "lucide-react";
import { formatSom } from "@/lib/format";
import type { MenuPackage } from "./types";

interface PackageCardProps {
  pkg: MenuPackage;
  selected: boolean;
  expanded: boolean;
  guests: number;
  onSelect: () => void;
  onToggleItems: () => void;
  onOpenPhoto: (index: number) => void;
  /** Paketning to'liq menyusini ochish */
  onOpenMenu?: () => void;
}

/** Tanlangan mehmonlar soni paket minimalidan kam bo'lsa — paketni tanlab bo'lmaydi */
export function packageAvailable(pkg: MenuPackage, guests: number): boolean {
  return pkg.minGuests <= 0 || guests <= 0 || guests >= pkg.minGuests;
}

export default function PackageCard({
  pkg,
  selected,
  expanded,
  guests,
  onSelect,
  onToggleItems,
  onOpenPhoto,
  onOpenMenu,
}: PackageCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const itemsId = `package-items-${pkg.id}`;
  const available = packageAvailable(pkg, guests);

  const handlePhotoScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const next = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    if (next !== photoIndex) setPhotoIndex(next);
  };

  return (
    <article
      className={`relative rounded-2xl overflow-hidden bg-white dark:bg-[#252528] shadow-[0_2px_12px_rgba(28,20,16,0.06)] transition-shadow ${
        selected ? "ring-2 ring-[#E85102]" : "ring-1 ring-zinc-100 dark:ring-white/5"
      }`}
    >
      {/* Rasm karuseli (bosilsa — stol rasmi va taomlar) */}
      {pkg.photos.length === 0 ? (
        <div className="h-[120px] bg-[#FFF5EF] dark:bg-[#E85102]/10 text-[#E85102] flex items-center justify-center" aria-hidden="true">
          <UtensilsCrossed className="w-9 h-9" />
        </div>
      ) : (
      <div className="relative h-[200px] bg-zinc-100 dark:bg-white/5">
        <div
          onScroll={handlePhotoScroll}
          className="flex h-full overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {pkg.photos.map((photo, idx) => (
            <button
              key={`${photo.src}-${idx}`}
              type="button"
              onClick={() => onOpenPhoto(idx)}
              aria-label={tr("{0} paketi — {1}-rasmni kattalashtirish", pkg.name, idx + 1)}
              className="relative w-full h-full shrink-0 snap-start cursor-zoom-in"
            >
              <Image src={photo.src} alt={photo.caption} fill unoptimized sizes="(max-width: 480px) 100vw, 448px" className="object-cover" />
            </button>
          ))}
        </div>

        {pkg.tableSize && (
          <span className="pointer-events-none absolute left-3 bottom-3 h-[26px] px-2.5 rounded-lg bg-[#1C1410]/70 text-white text-xs font-semibold flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {pkg.tableSize}{" "}{tr("kishilik stol")}
          </span>
        )}
        <span className="pointer-events-none absolute right-3 bottom-3 h-[26px] px-2.5 rounded-lg bg-[#1C1410]/70 text-white text-xs font-semibold flex items-center gap-1.5">
          <Images className="w-3.5 h-3.5" />
          {photoIndex + 1} / {pkg.photos.length}
        </span>
      </div>
      )}

      <div className="px-4 pt-4 pb-1">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[17px] leading-6 font-bold text-zinc-900 dark:text-white">{pkg.name}</h3>
              {pkg.popular && (
                <span className="h-5 px-2 inline-flex items-center rounded-md bg-[#FFF2EA] text-[#E85102] dark:bg-[#E85102]/15 dark:text-[#E85102] text-xs font-semibold">
                  {tr("Ommabop")}
                </span>
              )}
            </div>
            {pkg.tagline && <p className="text-[13px] leading-[18px] text-zinc-500 dark:text-zinc-400">{pkg.tagline}</p>}
          </div>

          <button
            type="button"
            onClick={onSelect}
            disabled={!available}
            aria-pressed={selected}
            aria-label={tr("{0} paketini tanlash", pkg.name)}
            className="w-11 h-11 -mt-2 -mr-2.5 shrink-0 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                selected
                  ? "bg-[#E85102] text-white"
                  : "border-2 border-zinc-300 dark:border-white/25 bg-white dark:bg-transparent"
              }`}
            >
              {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
          </button>
        </div>

        <div className="flex items-baseline gap-1.5 mt-3">
          <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{tr("1 kishi —")}</span>
          <span className="text-[22px] leading-7 font-extrabold tracking-tight text-[#E85102] dark:text-[#E85102]">
            {formatSom(pkg.pricePerGuest)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 mt-1.5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
          <Users className="w-4 h-4" />
          {pkg.minGuests > 0 && (
            <>
              <span>{tr("Kamida")}{" "}{pkg.minGuests}{" "}{tr("mehmon")}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{pkg.items.length}{" "}{tr("band")}</span>
        </div>

        {!available && (
          <p className="mt-3 px-3 py-2.5 rounded-xl bg-[#FFF2EA] dark:bg-[#E85102]/10 text-[13px] font-semibold text-[#C94600] dark:text-[#FF8A4C]">
            {tr("Bu paket kamida")}{" "}{pkg.minGuests}{" "}{tr("mehmon uchun. Siz")}{" "}{guests}{" "}{tr("mehmon tanlagansiz.")}
          </p>
        )}

        {guests > 0 && available && (
          <div className="mt-3 px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-white/5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">{guests}{" "}{tr("mehmon uchun")}</span>
            <span className="text-[15px] font-extrabold text-zinc-900 dark:text-white whitespace-nowrap">
              {formatSom(pkg.pricePerGuest * guests)}
            </span>
          </div>
        )}

        {pkg.items.length > 0 && (
        <button
          type="button"
          onClick={onToggleItems}
          aria-expanded={expanded}
          aria-controls={itemsId}
          className="mt-3 w-full h-12 border-t border-zinc-100 dark:border-white/10 flex items-center justify-between text-sm font-semibold text-zinc-900 dark:text-white cursor-pointer"
        >
          <span>{tr("Ichidagi taomlar")}</span>
          <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        )}

        {expanded && (
          <div id={itemsId} className="pb-4 space-y-4">
            {pkg.groups.map((group) => (
              <div key={group.label ?? "boshqa"}>
                {/* Bo'limlarga ajratilmagan (eski) paketda sarlavha kerak emas */}
                {pkg.groups.some((g) => g.label) && (
                  <h4 className="mb-2 text-[13px] font-semibold text-zinc-500 dark:text-zinc-400">{tr(group.label ?? "Boshqa")}</h4>
                )}
                <ul className="space-y-2.5">
                  {group.dishes.map((dish) => (
                    <li key={dish} className="flex items-start gap-2.5 text-sm text-zinc-800 dark:text-zinc-200">
                      <Check className="w-[18px] h-[18px] mt-px shrink-0 stroke-[2.5] text-[#0E6F4F] dark:text-[#3FC495]" />
                      <span>{dish}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {onOpenMenu && pkg.items.length > 0 && (
          <button
            type="button"
            onClick={onOpenMenu}
            className="mt-1 mb-4 w-full h-11 px-3.5 rounded-xl bg-[#FFF2EA] dark:bg-[#E85102]/10 text-[#B03D00] dark:text-[#FF8A4C] flex items-center gap-2 text-sm font-bold active:scale-[0.99] transition-all cursor-pointer"
          >
            <List className="w-[18px] h-[18px]" />
            <span className="flex-1 text-left">{tr("To‘liq menyu ·")}{" "}{pkg.items.length}{" "}{tr("band")}</span>
            <ChevronRight className="w-[18px] h-[18px]" />
          </button>
        )}
      </div>
    </article>
  );
}
