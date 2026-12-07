import Link from "next/link";
import type { Metadata } from "next";
import { FeedSection } from "./components/FeedSection";
import { getCategories } from "../lib/categories";
import {
  canonicalPage,
  pageOptions,
  type SearchValues,
} from "../lib/feed/pages";

type Props = { searchParams: Promise<SearchValues> };
export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const options = pageOptions(await searchParams);
  return {
    robots:
      options.sort === "popular" ? { index: false, follow: true } : undefined,
    title:
      options.page > 1
        ? `Latest jokes — Page ${options.page}`
        : "JokeZap — Find your kind of funny",
    alternates: { canonical: canonicalPage("/", options.page, options.sort) },
    description:
      "Good jokes, thoughtfully picked. Read the latest, explore a topic, and share a laugh.",
  };
}
export default async function Home({ searchParams }: Props) {
  const options = pageOptions(await searchParams);
  const categories = await getCategories();
  return (
    <main className="page-width feed-page">
      <header className="reading-intro">
        <p className="eyebrow">A LITTLE LAUGH GOES A LONG WAY</p>
        <h1>
          Find your kind
          <br />
          of funny.
        </h1>
        <p className="feed-description">
          Good jokes. Thoughtfully picked. Yours to share.
        </p>
      </header>
      <nav className="filter-links" id="topics" aria-label="Joke categories">
        <Link className="filter-pill is-active" href="/">
          All jokes
        </Link>
        {categories.map((category) => (
          <Link
            prefetch={false}
            className="filter-pill"
            href={`/jokes/${category.slug}`}
            key={category.slug}
          >
            {category.name}
          </Link>
        ))}
      </nav>
      <FeedSection options={options} base="/" />
      <section className="reading-about" id="about">
        <h2>A good laugh belongs to everyone.</h2>
        <p>
          JokeZap is a growing collection of carefully chosen jokes. Find a
          topic you enjoy, read at your own pace, and pass a favourite to a
          friend.
        </p>
      </section>
    </main>
  );
}
