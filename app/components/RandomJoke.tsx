"use client";

import Link from "next/link";
import { useState } from "react";
import type { Joke } from "../../lib/jokes";
import { JokeActions } from "./JokeActions";

export function RandomJoke({ jokes, initialIndex = 0 }: { jokes: Joke[]; initialIndex?: number }) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [seenIndexes, setSeenIndexes] = useState<number[]>([initialIndex]);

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

    setActiveIndex(nextIndex);
    setSeenIndexes((current) =>
      unseenIndexes.length ? [...current, nextIndex] : [activeIndex, nextIndex],
    );
  }

  if (!joke) return <p>New laughs are on the way. Check back soon.</p>;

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
