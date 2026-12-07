"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export function Confirm() {
  const [error, setError] = useState("");
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const hash = new URLSearchParams(location.hash.slice(1));
    const token = hash.get("access_token");
    history.replaceState(null, "", location.pathname);
    if (!token) {
      queueMicrotask(() =>
        setError("This link is invalid or has expired. Request a new email."),
      );
      return;
    }
    void fetch("/api/account/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error);
        location.replace("/account");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Unable to sign in."),
      );
  }, []);
  return error ? (
    <>
      <p role="alert">{error}</p>
      <Link className="text-link" href="/account/login">
        Back to sign in
      </Link>
    </>
  ) : (
    <p>Confirming your account…</p>
  );
}
