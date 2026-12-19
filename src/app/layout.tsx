import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { drinks } from "@/data/drinks";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "El Campo — Dominican-Inspired Cocktail Menu",
  description: `${drinks.length} cocktails rooted in Dominican food culture, family heritage from Samaná & Tenares. Technique-forward, story-driven.`,
  referrer: "strict-origin-when-cross-origin",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${playfair.variable} ${inter.variable} antialiased bg-cream text-text-primary`}
      >
        {children}
      </body>
    </html>
  );
}
