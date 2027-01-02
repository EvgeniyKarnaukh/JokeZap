"use client";
import Link from "next/link";

export function RouteError({ retry }: { retry: () => void }) {
  return (
    <main className="page-width feed-page route-message" role="alert">
      <p className="eyebrow">TEMPORARILY UNAVAILABLE</p>
      <h1>That wasn’t part of the joke.</h1>
      <p>Something went wrong while loading this page. Please try again.</p>
      <div className="filter-links">
        <button className="filter-pill is-active" type="button" onClick={retry}>Try again</button>
        <Link className="filter-pill" href="/">Go home</Link>
        <Link className="filter-pill" href="/topics">Browse topics</Link>
      </div>
    </main>
  );
}
