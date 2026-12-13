"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  bookmarkSnapshot,
  subscribeBookmarks,
} from "../../lib/reader/bookmarks";
import type { FeedJoke } from "../../lib/feed/model";
import { JokeText } from "./JokeText";
import { JokeActions } from "./JokeActions";
export function SavedJokes() {
  const slugs = useSyncExternalStore(
    subscribeBookmarks,
    bookmarkSnapshot,
    () => "[]",
  );
  const [result, setResult] = useState<{
    key: string;
    items: FeedJoke[];
    error: boolean;
  } | null>(null);
  useEffect(() => {
    const values = JSON.parse(slugs) as string[];
    if (!values.length) return;
    const controller = new AbortController();
    void fetch(
      `/api/jokes/saved?slugs=${encodeURIComponent(values.join(","))}`,
      { signal: controller.signal, cache: "no-store" },
    )
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((items) => setResult({ key: slugs, items, error: false }))
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({ key: slugs, items: [], error: true });
      });
    return () => controller.abort();
  }, [slugs]);
  if (slugs === "[]")
    return (
      <p>
        No saved jokes yet. Tap ♡ Save on a joke to keep it here.{" "}
        <Link className="text-link" href="/jokes">
          Find a favourite →
        </Link>
      </p>
    );
  if (result?.key !== slugs)
    return <p role="status">Finding your saved jokes…</p>;
  if (result.error)
    return (
      <p role="alert">
        Couldn’t load your saved jokes. Please reload to try again.
      </p>
    );
  return (
    <>
      {result.items.length === 0 && (
        <p>Your saved jokes are no longer published.</p>
      )}
      {result.items.map((j) => (
        <article className="reading-joke" key={j.slug}>
          <Link className="text-link" href={`/joke/${j.slug}`}>
            Open joke →
          </Link>
          {j.tone === "dark" && (
            <p className="content-label">Dark humour · 18+</p>
          )}
          <JokeText setup={j.setup} punchline={j.punchline} />
          <JokeActions {...j} />
        </article>
      ))}
    </>
  );
}
