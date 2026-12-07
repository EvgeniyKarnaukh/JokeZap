import type { Metadata } from "next";
import Link from "next/link";
import { JokeTile } from "../components/JokeTile";
import { SearchForm } from "../components/SearchForm";
import { categories } from "../../lib/jokes";

export const metadata: Metadata = {
  title: "Browse all jokes",
  description: "Browse JokeZap’s growing collection of short, clean jokes by topic.",
};

import { publishedJokes } from "../../lib/queue/public";

export default async function AllJokesPage() {
  const jokes = await publishedJokes();
  return (
    <main className="page-width listing-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>All jokes</span></div>
      <div className="listing-heading">
        <div><p className="eyebrow">THE JOKE SHELF</p><h1>Find your next<br /><span>favourite joke.</span></h1></div>
        <p>Short, shareable jokes for work breaks, family dinners, and all the little moments in between.</p>
      </div>
      <SearchForm className="listing-search" />
      <div className="filter-links" aria-label="Filter jokes by topic">
        <Link className="filter-pill is-active" href="/jokes">All jokes</Link>
        {categories.map((category) => <Link className="filter-pill" href={`/jokes/${category.slug}`} key={category.slug}>{category.name}</Link>)}
      </div>
      <div className="joke-grid listing-grid">
        {jokes.map((joke, index) => <JokeTile joke={joke} index={index} key={joke.slug} />)}
      </div>
      <p className="collection-note">More jokes are on the way. We add new ones regularly, one topic at a time.</p>
    </main>
  );
}
