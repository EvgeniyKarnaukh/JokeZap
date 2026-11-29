import type { Metadata } from "next";
import Link from "next/link";
import { JokeTile } from "../components/JokeTile";
import { SearchForm } from "../components/SearchForm";
import { jokes } from "../../lib/jokes";

export const metadata: Metadata = { title: "Search jokes", robots: { index: false, follow: true } };

type SearchPageProps = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const matches = query
    ? jokes.filter((joke) => `${joke.setup} ${joke.punchline} ${joke.category}`.toLowerCase().includes(query))
    : [];

  return (
    <main className="page-width listing-page search-results-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>Search</span></div>
      <div className="search-result-heading"><p className="eyebrow">THE JOKE FINDER</p><h1>{query ? `Results for “${q}”` : "Find a joke."}</h1><SearchForm className="listing-search" /></div>
      {query ? matches.length ? (
        <><p className="result-count">{matches.length} {matches.length === 1 ? "joke" : "jokes"} found</p><div className="joke-grid listing-grid">{matches.map((joke, index) => <JokeTile joke={joke} index={index} key={joke.slug} />)}</div></>
      ) : (
        <div className="empty-state"><span aria-hidden="true">⌕</span><h2>No punchline found. Yet.</h2><p>Try another word or browse a topic.</p><Link className="button button-dark" href="/jokes">Browse all jokes</Link></div>
      ) : <p className="collection-note">Type a word, topic, or mood to search the collection.</p>}
    </main>
  );
}
