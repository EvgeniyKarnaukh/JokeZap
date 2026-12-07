"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
const key = "jokezap-analytics-consent";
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
    last = useRef("");
  const privatePage =
    /^\/(admin|account|api|unsubscribe|submit)(\/|$)|^\/subscribe\/(confirm|manage)/.test(
      path,
    );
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
            May we use optional analytics to understand which jokes and topics
            readers enjoy? Reading and voting work without it.{" "}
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
