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
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-3 focus:z-[70] focus:inline-flex focus:items-center focus:rounded-full focus:bg-amber focus:px-3.5 focus:py-1.5 focus:font-sans focus:text-xs focus:font-medium focus:tracking-wide focus:text-cream focus:shadow-md focus:outline-none focus:ring-2 focus:ring-amber focus:ring-offset-2 focus:ring-offset-cream"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
