import { Suspense } from "react";
import { ReaderSkeleton } from "../components/ReaderSkeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { SearchForm } from "../components/SearchForm";
import { FeedSection } from "../components/FeedSection";
import { pageOptions, type SearchValues } from "../../lib/feed/pages";
export const metadata: Metadata = {
  title: "Search jokes",
  robots: { index: false, follow: true },
};
async function SearchContent({
  searchParams,
}: {
  searchParams: Promise<SearchValues>;
}) {
  const options = pageOptions(await searchParams);
  return (
    <main className="page-width feed-page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Search</span>
      </div>
      <h1>
        {options.query ? `Jokes about “${options.query}”` : "Find a joke."}
      </h1>
      <SearchForm className="listing-search" />
      {options.query ? (
        <FeedSection options={options} base="/search" />
      ) : (
        <p>Search by topic, phrase or keyword.</p>
      )}
    </main>
  );
}

export default function SearchPage(props: Parameters<typeof SearchContent>[0]) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <SearchContent {...props} />
    </Suspense>
  );
}
