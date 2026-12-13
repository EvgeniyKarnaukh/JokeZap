import { Suspense } from "react";
import { ReaderSkeleton } from "../components/ReaderSkeleton";
import { populatedCategories } from "../../lib/reader/catalog";
import type { Metadata } from "next";
import Link from "next/link";
import { FeedSection } from "../components/FeedSection";
import { SearchForm } from "../components/SearchForm";
import {
  canonicalPage,
  pageOptions,
  type SearchValues,
} from "../../lib/feed/pages";

type Props = { searchParams: Promise<SearchValues> };
export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const options = pageOptions(await searchParams);
  return {
    robots:
      options.sort !== "newest" || !!options.length || !!options.tone
        ? { index: false, follow: true }
        : undefined,
    title: `Browse jokes${options.page > 1 ? ` — Page ${options.page}` : ""}`,
    description:
      "Read our latest jokes or find the highest-rated laughs. Browse by topic and share a favourite.",
    alternates: {
      canonical: canonicalPage("/jokes", options.page, options.sort, options),
    },
  };
}
async function AllJokesContent({ searchParams }: Props) {
  const options = pageOptions(await searchParams);
  const categories = await populatedCategories();
  return (
    <main className="page-width feed-page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>All jokes</span>
      </div>
      <h1>Find your kind of funny.</h1>
      <p className="feed-description">
        A little reading. A good laugh. Keep going until you find your
        favourite.
      </p>
      <SearchForm className="listing-search" />
      <nav className="filter-links" aria-label="Joke categories">
        <Link className="filter-pill is-active" href="/jokes">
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
      <FeedSection options={options} base="/jokes" />
    </main>
  );
}

export default function AllJokesPage(
  props: Parameters<typeof AllJokesContent>[0],
) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <AllJokesContent {...props} />
    </Suspense>
  );
}
