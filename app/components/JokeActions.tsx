"use client";
import { useState, useSyncExternalStore } from "react";
import {
  bookmarkSnapshot,
  subscribeBookmarks,
  toggleBookmark,
} from "../../lib/reader/bookmarks";
type Props = {
  setup: string;
  punchline: string;
  slug: string;
  compact?: boolean;
  id?: string;
};
export function JokeActions({ setup, punchline, slug, id }: Props) {
  const [message, setMessage] = useState("");
  const bookmarks = useSyncExternalStore(
    subscribeBookmarks,
    bookmarkSnapshot,
    () => "[]",
  );
  const saved = (JSON.parse(bookmarks) as string[]).includes(slug);
  const text = `${setup}\n${punchline}`;
  function url() {
    return `${window.location.origin}/joke/${slug}`;
  }
  function recordShare() {
    if (id)
      void fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      }).catch(() => undefined);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text}\n${url()}`);
      recordShare();
      setMessage("Copied!");
    } catch {
      setMessage("Couldn't copy. Open the joke and copy its address.");
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "A joke from JokeZap",
          text,
          url: url(),
        });
        recordShare();
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy();
  }
  function social(network: string) {
    const link = url(),
      full = `${text}\n${link}`;
    const destination =
      network === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(full)}`
        : network === "telegram"
          ? `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`
          : `https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text.length > 200 ? text.slice(0, 197) + "…" : text)}`;
    window.open(destination, "_blank", "noopener,noreferrer");
    recordShare();
  }
  return (
    <div className="joke-actions">
      <button className="action-button" onClick={() => void share()}>
        Share
      </button>
      <details className="share-menu">
        <summary>Share options</summary>
        <div className="share-options">
          <button onClick={() => social("whatsapp")}>WhatsApp</button>
          <button onClick={() => social("telegram")}>Telegram</button>
          <button onClick={() => social("x")}>X</button>
          <button onClick={() => void copy()}>Copy text & link</button>
          <a href={`/og/${slug}?download=1`} download={`${slug}.png`}>
            Save as image
          </a>
        </div>
      </details>
      <button
        className="action-button"
        aria-pressed={saved}
        onClick={() => {
          try {
            toggleBookmark(slug);
            setMessage(
              saved ? "Removed from saved jokes" : "Saved on this device",
            );
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : "Couldn't save on this device.",
            );
          }
        }}
      >
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
      <span role="status" className="action-status">
        {message}
      </span>
    </div>
  );
}
