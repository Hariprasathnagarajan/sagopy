import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sagopy — Liquid Glass Music Player",
  description:
    "Stream music and play your local audio files in one minimal liquid glass player.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="font-sans">
        <AmbientGlow>{children}</AmbientGlow>
      </body>
    </html>
  );
}
