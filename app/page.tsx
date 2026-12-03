import type { Metadata } from "next";
import Link from "next/link";
import { JokeTile } from "./components/JokeTile";
import { RandomJoke } from "./components/RandomJoke";
import { SearchForm } from "./components/SearchForm";
import { categories, jokes } from "../lib/jokes";

export const metadata: Metadata = {
  title: "Quick, clean jokes for every mood",
  description: "Take a quick break with short, clean jokes about work, technology, animals, food, and everyday life.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const freshPicks = jokes.filter((joke) => joke.slug !== "calendar-has-a-day-off").slice(0, 3);

  return (
    <main>
      <section className="hero page-width">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> YOUR DAILY MOOD BOOST</p>
          <h1>A little laugh<br />goes a <span>long way.</span></h1>
          <p className="hero-description">
            Good jokes, zero scrolling forever. Find a quick laugh for your coffee break, your group chat, or just because.
          </p>
          <div className="hero-ctas">
            <Link href="#daily-joke" className="button button-dark">Give me a laugh <span aria-hidden="true">↘</span></Link>
            <Link href="/jokes" className="button button-quiet">Browse all jokes</Link>
          </div>
          <div className="hero-note"><span aria-hidden="true">✳</span> Free to read. Better than another scroll.</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-sticker"><span className="sticker-bolt">↯</span><span>GOOD<br />VIBES<br />ONLY</span></div>
          <div className="art-spark spark-one">✳</div>
          <div className="art-spark spark-two">✦</div>
          <div className="art-caption">Small joke.<br />Big reset.</div>
        </div>
      </section>

      <section className="daily-section" id="daily-joke">
        <div className="page-width">
          <div className="section-heading daily-heading">
            <div>
              <p className="eyebrow">THE DAILY ZAP</p>
              <h2>Here’s your laugh.</h2>
            </div>
            <p className="section-aside">One good joke can turn the whole day around.</p>
          </div>
          <RandomJoke jokes={jokes} />
        </div>
      </section>

      <section className="topics-section page-width" id="topics">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PICK YOUR FLAVOUR</p>
            <h2>What are we laughing at?</h2>
          </div>
          <Link className="text-link" href="/jokes">All topics <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="topic-grid">
          {categories.map((category, index) => (
            <Link className={`topic-card topic-card-${(index % 3) + 1}`} href={`/jokes/${category.slug}`} key={category.slug}>
              <span className="topic-mark" aria-hidden="true">{category.mark}</span>
              <span className="topic-info"><strong>{category.name}</strong><small>{category.description}</small></span>
              <span className="topic-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="fresh-section">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FRESH FROM THE JOKE SHELF</p>
              <h2>Keep the good mood going.</h2>
            </div>
            <Link className="text-link" href="/jokes">See the whole collection <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="joke-grid">
            {freshPicks.map((joke, index) => <JokeTile joke={joke} index={index} key={joke.slug} />)}
          </div>
        </div>
      </section>

      <section className="search-section page-width">
        <div className="search-copy">
          <p className="eyebrow">GOT A TOPIC IN MIND?</p>
          <h2>Find your kind<br />of funny.</h2>
          <p>Search by topic, or just see where the punchline takes you.</p>
        </div>
        <SearchForm />
      </section>

      <section className="about-strip" id="about">
        <div className="page-width about-inner">
          <div className="about-spark" aria-hidden="true">✳</div>
          <div>
            <p className="eyebrow">A LITTLE JOY, ON PURPOSE</p>
            <h2>The world could use<br />one more good joke.</h2>
          </div>
          <p className="about-copy">JokeZap is building a bright little corner of the internet: quick laughs, thoughtful picks, and new jokes across every kind of day.</p>
        </div>
      </section>
    </main>
  );
}
