"use client";

import { tr } from "@/lib/i18n";
import Image from "next/image";
import React, { useMemo, useState } from "react";
import { Check, ChevronLeft, Info } from "lucide-react";
import { formatSom } from "@/lib/format";
import { packageAvailable } from "./package-card";
import type { MenuPackage } from "./types";

/*
 * Paketning to'liq menyusi: hamkor panelda kiritilgan barcha taomlar bo'limlar bo'yicha.
 * Yuqorida paketlar o'rtasida almashish, bo'lim filtri; arzonroq paketda yo'q taomlar "Yangi" belgisi bilan.
 * Faqat backend bergan ma'lumot ko'rsatiladi (MenuPackage.groups).
 */

interface PackageFullMenuProps {
  packages: MenuPackage[];
  packageId: string;
  guests: number;
  selectedId: string | null;
  onChangePackage: (id: string) => void;
  onOpenPhoto: (index: number) => void;
  onSelect: () => void;
  onClose: () => void;
}

const ALL = "__all__";

/** Narx bo'yicha bitta pastdagi paket — "Yangi" belgisi shunga nisbatan */
function cheaperNeighbour(packages: MenuPackage[], pkg: MenuPackage): MenuPackage | null {
  const cheaper = packages.filter((p) => p.id !== pkg.id && p.pricePerGuest < pkg.pricePerGuest);
  return cheaper.sort((a, b) => b.pricePerGuest - a.pricePerGuest)[0] ?? null;
}

export default function PackageFullMenu({
  packages,
  packageId,
  guests,
  selectedId,
  onChangePackage,
  onOpenPhoto,
  onSelect,
  onClose,
}: PackageFullMenuProps) {
  const [section, setSection] = useState<string>(ALL);
  const pkg = packages.find((p) => p.id === packageId) ?? packages[0];
  const prev = pkg ? cheaperNeighbour(packages, pkg) : null;

  const isNew = useMemo(() => {
    const base = new Set((prev?.items ?? []).map((d) => d.toLowerCase()));
    return (dish: string) => prev !== null && !base.has(dish.toLowerCase());
  }, [prev]);

  if (!pkg) return null;

  const hasLabels = pkg.groups.some((g) => g.label);
  const sectionKey = (label: string | null) => label ?? "Boshqa";
  const visible = pkg.groups.filter((g) => section === ALL || sectionKey(g.label) === section);
  const newCount = prev ? pkg.items.filter(isNew).length : 0;
  const available = packageAvailable(pkg, guests);
  const isSelected = pkg.id === selectedId;

  const switchTo = (id: string) => {
    setSection(ALL);
    onChangePackage(id);
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={tr("{0} paketi menyusi", pkg.name)}
      className="fixed inset-0 z-[80] max-w-md mx-auto flex flex-col bg-[#F7F5F3] dark:bg-[#1E1E1E] text-zinc-900 dark:text-white animate-fade-in pt-[var(--tg-safe-top)] pb-[var(--tg-safe-bottom)]"
    >
      <header className="shrink-0 bg-white dark:bg-[#1E1E1E] border-b border-zinc-100 dark:border-white/5">
        <div className="h-14 px-2 flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("Menyuni yopish")}
            className="w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.2]" />
          </button>
          <div className="flex-1 min-w-0 text-center">
            <h2 className="text-[17px] leading-[22px] font-bold truncate">{pkg.name}{" "}{tr("paketi menyusi")}</h2>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {tr("1 kishi —")}{" "}{formatSom(pkg.pricePerGuest)}
              {pkg.minGuests > 0 ? tr(" · kamida {0} mehmon", pkg.minGuests) : ""}
            </p>
          </div>
          <div className="w-11 shrink-0" aria-hidden="true" />
        </div>

        {packages.length > 1 && (
          <div className="px-4 pt-1 pb-2.5">
            <div role="group" aria-label={tr("Paketni almashtirish")} className="flex gap-0.5 p-[3px] rounded-[14px] bg-[#EFEBE7] dark:bg-white/10">
              {packages.map((p) => {
                const active = p.id === pkg.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => switchTo(p.id)}
                    className={`flex-1 min-w-0 h-11 px-2 rounded-[11px] text-sm truncate cursor-pointer transition-all ${
                      active
                        ? "bg-white dark:bg-[#2C2C30] font-bold text-zinc-900 dark:text-white shadow-[0_1px_4px_rgba(28,20,16,0.10)]"
                        : "font-semibold text-zinc-500 dark:text-zinc-400"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {hasLabels && pkg.groups.length > 1 && (
          <nav aria-label={tr("Menyu bo'limlari")} className="flex gap-2 px-4 pb-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[ALL, ...pkg.groups.map((g) => sectionKey(g.label))].map((key) => {
              const active = key === section;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSection(key)}
                  className={`shrink-0 h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    active ? "bg-[#E85102] text-white" : "bg-[#EFEBE7] dark:bg-white/10 text-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  {key === ALL ? tr("Hammasi") : tr(key)}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="px-4 py-3.5 rounded-2xl bg-white dark:bg-[#252528] shadow-[0_2px_12px_rgba(28,20,16,0.06)] space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-bold">
              {pkg.items.length}{" "}{tr("band")}{hasLabels ? tr(" · {0} bo‘lim", pkg.groups.length) : ""}
            </span>
            {pkg.tableSize && <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{pkg.tableSize}{" "}{tr("kishilik stol uchun")}</span>}
          </div>
          <div className="flex items-center gap-2 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
            {prev && newCount > 0 && <NewBadge />}
            <span>
              {prev
                ? newCount > 0
                  ? tr("{0} ta band {1} paketida yo‘q", newCount, prev.name)
                  : tr("{0} paketidagi taomlar bilan bir xil", prev.name)
                : tr("To‘yxona kiritgan to‘liq menyu")}
            </span>
          </div>

          {pkg.photos.length > 0 && (
            <div className="flex gap-2 pt-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {pkg.photos.map((photo, idx) => (
                <button
                  key={`${photo.src}-${idx}`}
                  type="button"
                  onClick={() => onOpenPhoto(idx)}
                  aria-label={tr("{0} — kattalashtirish", photo.caption)}
                  className="relative w-[72px] h-[56px] shrink-0 rounded-[10px] overflow-hidden bg-zinc-100 dark:bg-white/5 cursor-zoom-in"
                >
                  <Image src={photo.src} alt="" fill unoptimized sizes="72px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {visible.map((group) => (
          <section key={sectionKey(group.label)} aria-label={hasLabels ? tr(sectionKey(group.label)) : tr("Taomlar")} className="mt-5">
            {hasLabels && (
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <h3 className="text-[17px] leading-6 font-bold">{tr(sectionKey(group.label))}</h3>
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{group.dishes.length}{" "}{tr("band")}</span>
              </div>
            )}
            <ul className="px-4 rounded-2xl bg-white dark:bg-[#252528] shadow-[0_2px_12px_rgba(28,20,16,0.06)] divide-y divide-[#EFEBE7] dark:divide-white/5">
              {group.dishes.map((dish) => (
                <li key={dish} className="flex items-start gap-3 py-3">
                  <Check className="w-[18px] h-[18px] mt-0.5 shrink-0 stroke-[2.5] text-[#0E6F4F] dark:text-[#3FC495]" />
                  <span className="flex-1 min-w-0 text-[15px] leading-5 font-semibold">{dish}</span>
                  {isNew(dish) && <NewBadge />}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-5 flex items-start gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Info className="w-4 h-4 shrink-0" />
          {tr("Menyu to‘yxona tomonidan berilgan. Taomlarni almashtirish yoki qo‘shish bron paytida to‘yxona bilan kelishiladi.")}
        </p>
      </div>

      <div className="shrink-0 px-4 pt-3 pb-4 bg-white dark:bg-[#252528] border-t border-zinc-100 dark:border-white/5 space-y-2.5">
        {!available ? (
          <p className="px-3 py-2.5 rounded-xl bg-[#FFF2EA] dark:bg-[#E85102]/10 text-[13px] font-semibold text-[#C94600] dark:text-[#FF8A4C]">
            {tr("Bu paket kamida")}{" "}{pkg.minGuests}{" "}{tr("mehmon uchun. Siz")}{" "}{guests}{" "}{tr("mehmon tanlagansiz.")}
          </p>
        ) : (
          guests > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                {guests}{" "}{tr("mehmon ×")}{" "}{formatSom(pkg.pricePerGuest)}
              </span>
              <span className="text-[15px] font-extrabold whitespace-nowrap">{formatSom(pkg.pricePerGuest * guests)}</span>
            </div>
          )
        )}
        <button
          type="button"
          onClick={isSelected ? onClose : onSelect}
          disabled={!available}
          className="w-full h-14 rounded-2xl bg-[#E85102] hover:bg-[#C94600] text-white text-base font-bold active:scale-[0.99] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSelected ? tr("Tanlandi · paketlarga qaytish") : tr("{0} paketini tanlash", pkg.name)}
        </button>
      </div>
    </section>
  );
}

function NewBadge() {
  return (
    <span className="shrink-0 h-5 px-2 inline-flex items-center rounded-md bg-[#FFF2EA] text-[#B03D00] dark:bg-[#E85102]/15 dark:text-[#FF8A4C] text-xs font-semibold">
      {tr("Yangi")}
    </span>
  );
}
