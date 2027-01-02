"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
const key = "jokezap-analytics-consent";
const googleId = "G-SCS7S9Y3ED";
const googleDisableKey = "ga-disable-G-SCS7S9Y3ED";
type GoogleWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...commands: unknown[]) => void;
  [googleDisableKey]?: boolean;
};
function googleWindow() {
  return window as GoogleWindow;
}
function disableGoogle() {
  googleWindow()[googleDisableKey] = true;
}
function googlePageView(path: string) {
  const w = googleWindow();
  const pageLocation = new URL(path, location.origin).href;
  let pageReferrer = "";
  try {
    pageReferrer = new URL(document.referrer).origin;
  } catch {}
  w[googleDisableKey] = false;
  if (!w.gtag) {
    const dataLayer = (w.dataLayer ??= []);
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params -- Google gtag requires the arguments object, not an array.
      dataLayer.push(arguments);
    };
    w.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    w.gtag("js", new Date());
    w.gtag("config", googleId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: pageLocation,
      page_referrer: pageReferrer,
      page_title: "JokeZap",
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${googleId}`;
    document.head.appendChild(script);
  }
  w.gtag("set", {
    page_location: pageLocation,
    page_referrer: pageReferrer,
    page_title: "JokeZap",
  });
  w.gtag("event", "page_view", {
    send_to: googleId,
    page_location: pageLocation,
    page_referrer: pageReferrer,
    page_title: "JokeZap",
  });
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("jokezap-consent", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("jokezap-consent", notify);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) ?? "unknown";
  } catch {
    return "denied";
  }
}
export function AnalyticsConsent() {
  const consent = useSyncExternalStore(subscribe, snapshot, () => "unknown"),
    path = usePathname(),
    params = useSearchParams(),
    last = useRef(""),
    googleLast = useRef("");
  const privatePage =
    /^\/(admin|account|api|unsubscribe|submit)(\/|$)|^\/subscribe\/(confirm|manage)/.test(
      path,
    );
  useEffect(() => {
    const allowed =
      consent === "accepted" &&
      !privatePage &&
      location.hostname === "jokezap.com" &&
      navigator.doNotTrack !== "1" &&
      !(navigator as Navigator & { globalPrivacyControl?: boolean })
        .globalPrivacyControl;
    if (!allowed) {
      disableGoogle();
      googleLast.current = "";
      return;
    }
    googleWindow()[googleDisableKey] = false;
    if (googleLast.current !== path) {
      googleLast.current = path;
      googlePageView(path);
    }
    return disableGoogle;
  }, [consent, path, privatePage]);
  useEffect(() => {
    if (
      consent !== "accepted" ||
      privatePage ||
      navigator.doNotTrack === "1" ||
      (navigator as Navigator & { globalPrivacyControl?: boolean })
        .globalPrivacyControl
    )
      return;
    const page = `${path}?${params}`;
    if (last.current === page) return;
    last.current = page;
    try {
      let session = sessionStorage.getItem("jokezap-session");
      if (!session) {
        session = crypto.randomUUID();
        sessionStorage.setItem("jokezap-session", session);
      }
      let attribution = sessionStorage.getItem("jokezap-attribution");
      if (!attribution) {
        let ref = "direct";
        try {
          const u = new URL(document.referrer);
          if (u.origin !== location.origin) ref = u.hostname;
        } catch {}
        attribution = JSON.stringify({
          source: params.get("utm_source") || ref,
          medium: params.get("utm_medium") || "",
          campaign: params.get("utm_campaign") || "",
          content: params.get("utm_content") || "",
          term: params.get("utm_term") || "",
        });
        sessionStorage.setItem("jokezap-attribution", attribution);
      }
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consent: true,
          id: crypto.randomUUID(),
          session,
          path,
          ...JSON.parse(attribution),
        }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      /* Reading remains available if browser storage is disabled. */
    }
  }, [consent, path, params, privatePage]);
  function choose(value: string) {
    if (value !== "accepted") disableGoogle();
    try {
      localStorage.setItem(key, value);
      if (value !== "accepted") {
        sessionStorage.removeItem("jokezap-session");
        sessionStorage.removeItem("jokezap-attribution");
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consent":false}',
        }).catch(() => undefined);
      }
    } catch {}
    window.dispatchEvent(new Event("jokezap-consent"));
  }
  if (privatePage) return null;
  return (
    <>
      <button
        type="button"
        className="privacy-preferences"
        onClick={() => choose("unknown")}
      >
        Privacy preferences
      </button>
      {consent === "unknown" && (
        <aside className="consent-panel" aria-label="Analytics preferences">
          <p>
            May we use optional analytics, including Google Analytics, to understand
            which jokes and topics readers enjoy? Reading and voting work without it.{" "}
            <Link className="text-link" href="/privacy">
              Privacy notice
            </Link>
          </p>
          <div className="admin-controls">
            <button onClick={() => choose("accepted")}>Allow analytics</button>
            <button onClick={() => choose("denied")}>No thanks</button>
          </div>
        </aside>
      )}
    </>
  );
}
