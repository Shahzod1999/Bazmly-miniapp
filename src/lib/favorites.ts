"use client";

import { useEffect, useSyncExternalStore } from "react";
import { engagementService } from "@/lib/api";

/*
 * Kartalardagi ♡ uchun umumiy sevimlilar ro'yxati: har bir karta alohida so'rov yubormasligi uchun
 * foydalanuvchi bo'yicha bir marta yuklanadi. Sahifalarda saqlash/olib tashlash bo'lsa — setFavorite().
 */

let ownerId: number | null = null;
let ids = new Set<number>();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const EMPTY = new Set<number>();

function emit() {
  listeners.forEach((l) => l());
}

function load(userId: number) {
  if (ownerId === userId && loading) return;
  ownerId = userId;
  ids = new Set();
  loading = engagementService
    .getFavorites()
    .then((list) => {
      if (ownerId !== userId) return;
      ids = new Set(list.map((f) => f.venue.id));
      emit();
    })
    .catch(() => {
      if (ownerId === userId) loading = null; // keyingi safar qayta urinadi
    });
}

/** Sahifadagi saqlash natijasini kartalarga ham yetkazish */
export function setFavorite(venueId: number, saved: boolean) {
  const next = new Set(ids);
  if (saved) next.add(venueId);
  else next.delete(venueId);
  ids = next;
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useFavoriteIds(userId: number | null | undefined): Set<number> {
  useEffect(() => {
    if (userId) load(userId);
  }, [userId]);
  const snapshot = useSyncExternalStore(
    subscribe,
    () => ids,
    () => EMPTY
  );
  return userId && ownerId === userId ? snapshot : EMPTY;
}

export async function toggleFavorite(venueId: number): Promise<boolean> {
  const was = ids.has(venueId);
  setFavorite(venueId, !was); // optimistik
  try {
    const res = await engagementService.toggleFavorite(venueId);
    setFavorite(venueId, res.is_favorite);
    return res.is_favorite;
  } catch (err) {
    setFavorite(venueId, was);
    throw err;
  }
}
