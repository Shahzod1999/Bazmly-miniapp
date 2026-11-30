"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

/**
 * Orqaga: foydalanuvchi qaysi ekrandan kelgan bo'lsa, o'sha yerga.
 * Tarix bo'lmasa (sahifa to'g'ridan-to'g'ri havola bilan ochilgan) — `fallback` ga.
 */
export function useGoBack(fallback = "/"): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.replace(fallback);
  }, [router, fallback]);
}
