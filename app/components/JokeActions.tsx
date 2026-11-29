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
  const [liked, setLiked] = useState(false);

  async function shareJoke() {
    const text = `${setup}\n${punchline}`;
    const url = typeof window === "undefined" ? "" : `${window.location.origin}/joke/${slug}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: "A joke from JokeZap", text, url });
        return;
      } catch {
        // A cancelled share is a normal user action.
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
      <button
        type="button"
        className={`action-button like-button${liked ? " is-liked" : ""}`}
        onClick={() => setLiked((value) => !value)}
        aria-pressed={liked}
        aria-label={liked ? "Remove laugh" : "This joke made me laugh"}
      >
        <span aria-hidden="true">{liked ? "♥" : "♡"}</span>
        {!compact && <span>{liked ? "Nice one" : "Made me laugh"}</span>}
      </button>
      <button type="button" className="action-button" onClick={shareJoke}>
        <span aria-hidden="true">↗</span>
        {!compact && <span>{copied ? "Link copied" : "Share joke"}</span>}
      </button>
    </div>
  );
}
