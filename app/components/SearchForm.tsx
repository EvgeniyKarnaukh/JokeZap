"use client";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
export function SearchForm({ className = "" }: { className?: string }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [items, setItems] = useState<{ slug: string; title: string }[]>([]);
  useEffect(() => {
    if (query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void fetch(
        `/api/jokes/suggestions?q=${encodeURIComponent(query.trim())}`,
        { signal: controller.signal },
      )
        .then((r) => (r.ok ? r.json() : []))
        .then(setItems)
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  return (
    <div
      className={`search-wrap ${className}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <form className="search-form" action="/search" role="search">
        <label className="sr-only" htmlFor={id}>
          Search jokes
        </label>
        <span className="search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          id={id}
          name="q"
          type="search"
          maxLength={120}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setItems([]);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFocused(false);
          }}
          autoComplete="off"
          placeholder="Search jokes and topics…"
          aria-controls={
            focused && items.length ? `${id}-suggestions` : undefined
          }
        />
        <button type="submit">Search</button>
      </form>
      {focused && query.trim().length >= 2 && items.length > 0 && (
        <ul
          className="search-suggestions"
          id={`${id}-suggestions`}
          aria-label="Suggested jokes"
        >
          {items.map((i) => (
            <li key={i.slug}>
              <Link href={`/joke/${i.slug}`} onClick={() => setFocused(false)}>
                {i.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
