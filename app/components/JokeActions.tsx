"use client";

import { useState } from "react";

type JokeActionsProps = {
  setup: string;
  punchline: string;
  slug: string;
  compact?: boolean;
};

export function JokeActions({ setup, punchline, slug, compact = false }: JokeActionsProps) {
  const [copied, setCopied] = useState(false);

  async function shareJoke() {
    const text = `${setup}\n${punchline}`;
    const url = typeof window === "undefined" ? "" : `${window.location.origin}/joke/${slug}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "A joke from JokeZap", text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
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
