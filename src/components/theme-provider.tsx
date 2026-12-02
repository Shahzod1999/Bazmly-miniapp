"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { getTelegramWebApp } from "@/lib/telegram";

type Theme = "light" | "dark";

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const STORAGE_KEY = "bazmly-theme";
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Mavzu manbai: qo'lda tanlangan (Profil → "Mode") bo'lsa — o'sha; aks holda Telegram'ning colorScheme yoki
// qurilma sozlamasi (prefers-color-scheme). Qurilma yoki Telegram mavzusi o'zgarsa, qo'lda tanlov bekor bo'ladi
// va ilova avtomatik qurilmaga ergashadi.
const listeners = new Set<() => void>();
let manualTheme: Theme | null = null;

function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

function deviceTheme(): Theme {
  const webApp = getTelegramWebApp();
  if (webApp) return webApp.colorScheme === "dark" ? "dark" : "light";
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
  return "light";
}

function currentTheme(): Theme {
  if (manualTheme) return manualTheme;
  return readStoredTheme() ?? deviceTheme();
}

function emit() {
  listeners.forEach((listener) => listener());
}

/** Qurilma (yoki Telegram) mavzusi o'zgardi: qo'lda tanlov bekor, ilova qurilmaga ergashadi */
function onDeviceChange() {
  manualTheme = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // saqlab bo'lmasa ham joriy sessiyada ergashadi
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const webApp = getTelegramWebApp();
  webApp?.onEvent("themeChanged", onDeviceChange);
  const media = typeof window !== "undefined" ? window.matchMedia?.("(prefers-color-scheme: dark)") : undefined;
  media?.addEventListener?.("change", onDeviceChange);
  return () => {
    listeners.delete(listener);
    webApp?.offEvent("themeChanged", onDeviceChange);
    media?.removeEventListener?.("change", onDeviceChange);
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribe, currentTheme, () => "light");

  // DOM'dagi `dark` klassini mavzu bilan sinxronlash (tashqi tizimni yangilash)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    root.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    manualTheme = currentTheme() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, manualTheme);
    } catch {
      // Saqlab bo'lmasa ham mavzu joriy sessiyada almashadi
    }
    emit();
  }, []);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
