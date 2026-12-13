"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedJoke } from "../../lib/feed/model";
import { JokeActions } from "./JokeActions";
import { JokeText } from "./JokeText";
import { Rating } from "./Rating";
export function RandomJoke({
  initial,
  keyboard = false,
  daily = false,
}: {
  initial: FeedJoke;
  keyboard?: boolean;
  daily?: boolean;
}) {
  const [joke, setJoke] = useState(initial),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const seen = useRef<string[]>([initial.slug]),
    busy = useRef(false),
    touch = useRef<{ x: number; y: number } | null>(null);
  const showAnother = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const get = async (exclude: string[]) => {
        const response = await fetch(
          `/api/jokes/random?exclude=${encodeURIComponent(exclude.join(","))}`,
          { cache: "no-store" },
        );
        if (!response.ok)
          throw new Error("Couldn't load another joke. Try again.");
        return (await response.json()).joke as FeedJoke | null;
      };
      let next = await get(seen.current);
      if (!next) {
        next = await get([joke.slug]);
        if (next) seen.current = [joke.slug];
      }
      if (!next) {
        setError("You've read every available joke. More are on the way.");
        return;
      }
      seen.current = [...seen.current, next.slug].slice(-200);
      setJoke(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [joke.slug]);
  useEffect(() => {
    if (!keyboard) return;
    const handler = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        (event.target instanceof Element &&
          event.target.closest(
            "input,textarea,select,button,a,[contenteditable=true]",
          ))
      )
        return;
      if (event.code === "Space" || event.key === "ArrowRight") {
        event.preventDefault();
        void showAnother();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [keyboard, showAnother]);
  return (
    <section
      className="random-reader"
      aria-label={daily ? "Joke of the day" : "Random joke"}
    >
      <div className="random-heading">
        <span className="eyebrow">
          {daily && joke.slug === initial.slug
            ? "JOKE OF THE DAY"
            : "A LITTLE SURPRISE"}
        </span>
        <button
          className="another-button"
          disabled={loading}
          onClick={() => void showAnother()}
        >
          🎲 {loading ? "Finding a laugh…" : "Another joke"}
        </button>
      </div>
      <article
        className="random-card"
        aria-busy={loading}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touch.current,
            t = e.changedTouches[0];
          touch.current = null;
          if (
            start &&
            start.x - t.clientX > 70 &&
            Math.abs(start.y - t.clientY) < 50 &&
            !(e.target instanceof Element && e.target.closest("a,button,input"))
          )
            void showAnother();
        }}
      >
        <div key={joke.slug} className="card-arrival">
          <Link className="reading-category" href={`/jokes/${joke.category}`}>
            {joke.category_label ?? joke.category.replaceAll("-", " ")}
          </Link>
          {joke.tone === "dark" && (
            <p className="content-label">Dark humour · 18+</p>
          )}
          <JokeText setup={joke.setup} punchline={joke.punchline} />
          {joke.id && joke.voting_enabled && (
            <Rating
              id={joke.id}
              revision={joke.revision ?? 1}
              rating={Number(joke.rating ?? 0)}
              count={joke.vote_count ?? 0}
            />
          )}
          <JokeActions
            setup={joke.setup}
            punchline={joke.punchline}
            slug={joke.slug}
            id={joke.id}
          />
          <Link className="text-link" href={`/joke/${joke.slug}`}>
            Open joke →
          </Link>
        </div>
      </article>
      <p role="status" className="reader-status">
        {error}
      </p>
    </section>
  );
}
