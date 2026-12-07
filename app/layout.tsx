import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { AnalyticsConsent } from "./components/AnalyticsConsent";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "JokeZap — A little laugh goes a long way",
    template: "%s | JokeZap",
  },
  description:
    "Quick, clean jokes for your coffee break, your group chat, or just because. Find your next favourite laugh on JokeZap.",
  applicationName: "JokeZap",
  category: "entertainment",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "JokeZap",
              url:
                process.env.NEXT_PUBLIC_SITE_URL ||
                "https://jokezap.vercel.app",
            }).replace(/</g, "\u003c"),
          }}
        />
        <SiteHeader />
        <Suspense
          fallback={
            <main className="page-width admin-page">
              <p>Loading JokeZap…</p>
            </main>
          }
        >
          {children}
        </Suspense>
        <SiteFooter />
        <Suspense fallback={null}>
          <AnalyticsConsent />
        </Suspense>
      </body>
    </html>
  );
}
