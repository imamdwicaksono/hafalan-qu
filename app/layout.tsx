import type { Metadata } from "next";
import { Instrument_Sans, Newsreader, Noto_Naskh_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const uiFont = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-ui"
});

const displayFont = Newsreader({
  subsets: ["latin"],
  variable: "--font-display",
  adjustFontFallback: false
});

const arabicFont = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic"
});

export const metadata: Metadata = {
  title: "Hafalan Quranku",
  description: "Aplikasi web untuk melacak progres hafalan Al-Quran."
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${uiFont.variable} ${displayFont.variable} ${arabicFont.variable}`}>
        {children}
      </body>
    </html>
  );
}
