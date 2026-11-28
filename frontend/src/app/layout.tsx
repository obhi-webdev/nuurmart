import type { Metadata } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { MetaPixel } from "@/components/analytics/MetaPixel";

// NUURMART_ANALYTICS_V2_FIXED
import {
  AnalyticsTracker
} from "@/components/analytics/AnalyticsTracker";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NuurMart | Naturally Good",
  description:
    "Discover thoughtful grocery essentials, natural honey, premium dates, organic foods and more at NuurMart Bangladesh.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${dmSans.variable} ${playfair.variable}`}>
        <AnalyticsTracker />
        <MetaPixel />
        {children}
      </body>
    </html>
  );
}
