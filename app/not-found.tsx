import Link from "next/link";
import { jokes } from "../lib/jokes";

export default function NotFound() {
  const joke = jokes[0];
  return (
    <main className="page-width feed-page route-message">
      <p className="eyebrow">404 · PAGE NOT FOUND</p>
      <h1>We lost the punchline.</h1>
      <p>This page might have moved or the joke is no longer available. Here’s one on us.</p>
      <article className="reading-joke">
        <p className="reading-setup">{joke.setup}</p>
        <p className="reading-punchline">{joke.punchline}</p>
      </article>
      <nav className="filter-links" aria-label="Find another joke">
        <Link className="filter-pill is-active" href="/random">Another joke</Link>
        <Link className="filter-pill" href="/topics">Browse topics</Link>
        <Link className="filter-pill" href="/search">Search jokes</Link>
      </nav>
    </main>
  );
}
