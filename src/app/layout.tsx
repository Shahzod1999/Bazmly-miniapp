import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { fontVariables } from "./fonts";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/AuthContext";
import BottomNav from "@/components/bottom-nav";
import SplashScreen from "@/components/splash-screen";
import AppToast from "@/components/app-toast";
import { AppGate } from "@/components/app-gate";
import { TelegramProvider } from "@/components/telegram-provider";

export const metadata: Metadata = {
  title: "BAZMLY - Telegram Mini App",
  description: "Marosim zallari va restoranlarni bron qilish uchun premium Telegram Mini App.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uz"
      className={`${fontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body className="min-h-full bg-[var(--background)] text-foreground transition-colors duration-300 flex justify-center items-stretch">
        <ThemeProvider>
          <TelegramProvider />
          <AuthProvider>
            <AppToast />
            {/* Global App Load Splash Screen */}
            <SplashScreen />
            
            {/* Centered Mobile-only Device Mock Frame */}
            <div className="w-full max-w-md min-h-screen bg-[var(--background)] flex flex-col shadow-2xl relative pt-[var(--tg-safe-top)] border-x border-brand-light-border dark:border-brand-dark-border">
              {/* Telegram fullscreen: tizim tugmalari ostidagi zonani yopib turadi (brauzerda balandligi 0) */}
              <div aria-hidden="true" className="fixed top-0 inset-x-0 z-40 max-w-md mx-auto h-[var(--tg-safe-top)] bg-[var(--background)] pointer-events-none" />
              <AppGate>
                {children}
                <BottomNav />
              </AppGate>
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
