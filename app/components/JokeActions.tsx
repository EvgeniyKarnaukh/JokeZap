"use client";

import { useState } from "react";

type JokeActionsProps = {
  setup: string;
  punchline: string;
  slug: string;
  compact?: boolean;
  id?: string;
};

export function JokeActions({
  setup,
  punchline,
  slug,
  compact = false,
  id,
}: JokeActionsProps) {
  const [copied, setCopied] = useState(false);

  function recordShare() {
    if (id)
      void fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      }).catch(() => undefined);
  }
  async function shareJoke() {
    const text = `${setup}\n${punchline}`;
    const url =
      typeof window === "undefined"
        ? ""
        : `${window.location.origin}/joke/${slug}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "A joke from JokeZap", text, url });
        recordShare();
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      recordShare();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`joke-actions${compact ? " joke-actions-compact" : ""}`}>
      <button type="button" className="action-button" onClick={shareJoke}>
        <span aria-hidden="true">↗</span>
        {!compact && <span>{copied ? "Link copied" : "Share joke"}</span>}
      </button>
    </div>
  );
}
