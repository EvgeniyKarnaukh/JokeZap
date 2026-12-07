import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "JokeZap — A little laugh goes a long way",
    template: "%s | JokeZap",
  },
  description: "Quick, clean jokes for your coffee break, your group chat, or just because. Find your next favourite laugh on JokeZap.",
  applicationName: "JokeZap",
  category: "entertainment",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <Suspense fallback={<main className="page-width admin-page"><p>Loading JokeZap…</p></main>}>{children}</Suspense>
        <SiteFooter />
      </body>
    </html>
  );
}
