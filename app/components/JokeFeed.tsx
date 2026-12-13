"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { categoryName } from "../../lib/jokes";
import {
  pageHref,
  type FeedPage,
  type FeedOptions,
} from "../../lib/feed/model";
import { JokeText } from "./JokeText";
import { Rating } from "./Rating";
import { JokeActions } from "./JokeActions";

export function JokeFeed({
  initial,
  options,
  base,
}: {
  initial: FeedPage;
  options: FeedOptions;
  base: string;
}) {
  const [feed, setFeed] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const pendingRequest = useRef<AbortController | null>(null);

  const loadMore = useCallback(async () => {
    if (busy.current || !feed.hasMore) return;
    busy.current = true;
    setLoading(true);
    setError("");
    const controller = new AbortController();
    pendingRequest.current = controller;
    const params = new URLSearchParams({
      page: String(feed.page + 1),
      sort: options.sort,
      before: initial.snapshot,
    });
    if (options.category) params.set("category", options.category);
    if (options.collection) params.set("collection", options.collection);
    if (options.author) params.set("author", options.author);
    if (options.query) params.set("q", options.query);
    if (options.length) params.set("length", options.length);
    if (options.tone) params.set("tone", options.tone);
    try {
      const response = await fetch(`/api/jokes?${params}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error("Unable to load more jokes. Please try again.");
      const next = (await response.json()) as FeedPage;
      if (controller.signal.aborted) return;
      setFeed((current) => {
        const seen = new Set(current.items.map((item) => item.slug));
        return {
          ...next,
          items: [
            ...current.items,
            ...next.items.filter((item) => !seen.has(item.slug)),
          ],
        };
      });
    } catch {
      if (!controller.signal.aborted)
        setError("Unable to load more jokes. Your place is saved; try again.");
    } finally {
      busy.current = false;
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [
    feed.page,
    feed.hasMore,
    initial.snapshot,
    options.sort,
    options.category,
    options.query,
    options.collection,
    options.author,
    options.length,
    options.tone,
  ]);

  useEffect(() => () => pendingRequest.current?.abort(), []);
  useEffect(() => {
    const target = sentinel.current;
    if (
      !target ||
      !feed.hasMore ||
      error ||
      !("IntersectionObserver" in window)
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "300px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore, feed.hasMore, error]);

  return (
    <>
      <div className="reading-feed" aria-busy={loading}>
        {feed.items.map((joke) => (
          <article className="reading-joke" key={joke.slug}>
            <Link className="reading-category" href={`/jokes/${joke.category}`}>
              {joke.category_label ?? categoryName(joke.category)}
            </Link>
            <Link
              className="joke-story-link"
              href={`/joke/${joke.slug}`}
              aria-label={`Read joke: ${joke.setup.slice(0, 80)}`}
            >
              <span className="reading-setup">{joke.setup}</span>
            </Link>
            {joke.tone === "dark" && (
              <p className="content-label">Dark humour · 18+</p>
            )}
            <JokeText setup="" punchline={joke.punchline} />
            {joke.author && (
              <p className="reading-author">
                By{" "}
                <Link href={`/authors/${joke.author.handle}`}>
                  {joke.author.avatar} {joke.author.display_name}
                </Link>
              </p>
            )}
            <div className="reading-actions">
              {joke.voting_enabled && joke.id ? (
                <Rating
                  id={joke.id}
                  revision={joke.revision ?? 1}
                  rating={Number(joke.rating ?? 0)}
                  count={joke.vote_count ?? 0}
                />
              ) : (
                <span className="reading-rating">
                  {joke.vote_count
                    ? `${Number(joke.rating ?? 0).toFixed(1)} / 5 · ${joke.vote_count} ${joke.vote_count === 1 ? "vote" : "votes"}`
                    : "Not rated yet"}
                </span>
              )}
              <JokeActions
                setup={joke.setup}
                punchline={joke.punchline}
                slug={joke.slug}
                id={joke.voting_enabled ? joke.id : undefined}
              />
              {Boolean(joke.share_count) && (
                <span className="reading-rating">
                  {joke.share_count} shares/copies
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
      <div ref={sentinel} className="feed-progress">
        {loading && <p role="status">Loading more jokes…</p>}
        {error && <p role="alert">{error}</p>}
        {!feed.hasMore && feed.items.length > 0 && (
          <p>You’re all caught up. More laughs are on the way.</p>
        )}
      </div>
      <nav className="feed-pagination" aria-label="Joke pages">
        {initial.page > 1 && (
          <Link
            prefetch={false}
            href={pageHref(
              base,
              initial.page - 1,
              options.sort,
              options.query,
              options,
            )}
          >
            ← Previous page
          </Link>
        )}
        {feed.hasMore && (
          <a
            href={pageHref(
              base,
              feed.page + 1,
              options.sort,
              options.query,
              options,
            )}
            onClick={(event) => {
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault();
                void loadMore();
              }
            }}
            aria-disabled={loading}
          >
            {error ? "Try loading again" : "Next page →"}
          </a>
        )}
      </nav>
    </>
  );
}
