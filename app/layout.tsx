import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import "./globals.css";
import { siteUrl } from "../lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "JokeZap — Clean jokes for every mood",
    template: "%s | JokeZap",
  },
  description: "Find short, clean jokes by topic, read a quick laugh, and share it with friends. New jokes are added regularly on JokeZap.",
  applicationName: "JokeZap",
  category: "entertainment",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "JokeZap",
    title: "JokeZap — Clean jokes for every mood",
    description: "Find short, clean jokes by topic, read a quick laugh, and share it with friends.",
    url: "/",
    locale: "en_IE",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "JokeZap — a little laugh goes a long way" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "JokeZap — Clean jokes for every mood",
    description: "Find short, clean jokes by topic and share the good mood.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
