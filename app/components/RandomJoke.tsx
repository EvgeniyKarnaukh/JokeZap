"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { Joke } from "../../lib/jokes";
import { JokeActions } from "./JokeActions";

function subscribeToUtcDay(callback: () => void) {
  const timer = setInterval(callback, 60 * 60 * 1000);
  return () => clearInterval(timer);
}

function getDailyIndex(length: number) {
  if (length === 0) return 0;
  const today = new Date();
  const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000);
  return ((dayNumber % length) + length) % length;
}

export function RandomJoke({ jokes }: { jokes: Joke[] }) {
  const dailyIndex = useSyncExternalStore(
    subscribeToUtcDay,
    () => getDailyIndex(jokes.length),
    () => 0,
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [seenIndexes, setSeenIndexes] = useState<number[]>([]);
  const activeIndex = selectedIndex ?? dailyIndex;
  const joke = jokes[activeIndex] ?? jokes[0];

  function showAnother() {
    if (jokes.length < 2) return;

    const unseenIndexes = jokes
      .map((_, index) => index)
      .filter((index) => index !== activeIndex && !seenIndexes.includes(index));
    const candidates = unseenIndexes.length
      ? unseenIndexes
      : jokes.map((_, index) => index).filter((index) => index !== activeIndex);
    const nextIndex = candidates[Math.floor(Math.random() * candidates.length)];

    setSelectedIndex(nextIndex);
    setSeenIndexes((current) => {
      const currentAndSeen = current.includes(activeIndex) ? current : [...current, activeIndex];
      return unseenIndexes.length ? [...currentAndSeen, nextIndex] : [activeIndex, nextIndex];
    });
  }

  return (
    <article className="daily-card" aria-live="polite">
      <div className="daily-card-top">
        <span className="daily-label"><span className="sparkle" aria-hidden="true">✳</span> TODAY’S JOKE</span>
        <span className="daily-date">A fresh one, every day</span>
      </div>
      <div className="daily-joke-copy">
        <p className="joke-setup">{joke.setup}</p>
        <p className="joke-punchline">{joke.punchline}</p>
      </div>
      <div className="daily-card-bottom">
        <JokeActions setup={joke.setup} punchline={joke.punchline} slug={joke.slug} />
        <div className="daily-card-buttons">
          <Link className="text-link" href={`/joke/${joke.slug}`}>Read joke <span aria-hidden="true">↗</span></Link>
          <button className="another-button" type="button" onClick={showAnother}>
            <span aria-hidden="true">↻</span> Another
          </button>
        </div>
      </div>
      <p className="repeat-note">No repeats until you’ve seen every joke in this run.</p>
    </article>
  );
}
