import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { AnalyticsConsent, PrivacyPreferences } from "./components/AnalyticsConsent";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://jokezap.vercel.app",
  ),
  openGraph: {
    type: "website",
    siteName: "JokeZap",
    title: "JokeZap — Find your kind of funny",
    description: "Good jokes. Thoughtfully picked. Yours to share.",
    images: [
      {
        url: "/og/site",
        width: 1200,
        height: 630,
        alt: "JokeZap — Find your kind of funny",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "JokeZap — Find your kind of funny",
    description: "Good jokes. Thoughtfully picked. Yours to share.",
    images: ["/og/site"],
  },
  title: {
    default: "JokeZap — A little laugh goes a long way",
    template: "%s | JokeZap",
  },
  description:
    "Quick jokes for your coffee break, your group chat, or just because. Find your next favourite laugh on JokeZap.",
  applicationName: "JokeZap",
  category: "entertainment",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem("jokezap-theme")||"system"}catch{}try{document.documentElement.toggleAttribute("data-consent-known",(localStorage.getItem("jokezap-analytics-consent")??"unknown")!=="unknown")}catch{document.documentElement.setAttribute("data-consent-known","")}`,
          }}
        />
        <Suspense fallback={null}>
          <SiteHeader />
        </Suspense>
        <Suspense fallback={null}>
          <AnalyticsConsent>
            <p>
              Allow optional analytics (including Google Analytics) to understand what readers enjoy? Reading and voting still work.{" "}
              <Link className="text-link" href="/privacy">Privacy notice</Link>
            </p>
          </AnalyticsConsent>
        </Suspense>
        <Suspense fallback={null}>{children}</Suspense>
        <SiteFooter />
        <Suspense fallback={null}>
          <PrivacyPreferences />
        </Suspense>
      </body>
    </html>
  );
}
