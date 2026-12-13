import { readerReady } from "../../lib/modules";
import { ReaderFilters } from "./ReaderFilters";
import { JokeTile } from "./JokeTile";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JokeFeed } from "./JokeFeed";
import { readFeed } from "../../lib/feed/read";
import {
  pageHref,
  type FeedOptions,
  type FeedPage,
} from "../../lib/feed/model";

export async function FeedSection({
  options,
  base,
}: {
  options: FeedOptions;
  base: string;
}) {
  let page: FeedPage;
  try {
    page = await readFeed(options);
  } catch {
    return (
      <div className="feed-empty" role="alert">
        <h2>The collection is taking a moment.</h2>
        <p>Please try again shortly.</p>
        <a
          className="text-link"
          href={pageHref(
            base,
            options.page,
            options.sort,
            options.query,
            options,
          )}
        >
          Reload this page
        </a>
      </div>
    );
  }
  if (!page.items.length && options.page > 1) notFound();
  const recommendations =
    !page.items.length && options.query
      ? (await readFeed({ page: 1, sort: "popular" })).items.slice(0, 3)
      : [];
  return (
    <>
      {(await readerReady()) && <ReaderFilters options={options} base={base} />}
      <div className="feed-toolbar">
        <nav className="feed-sorts" aria-label="Sort jokes">
          {[
            ["newest", "Newest"],
            ["popular", "Top rated"],
            ["week", "Top · 7 days"],
            ["month", "Top · 30 days"],
            ["shared", "Most shared"],
          ].map(([sort, label]) => (
            <Link
              key={sort}
              prefetch={false}
              href={pageHref(
                base,
                1,
                sort as FeedOptions["sort"],
                options.query,
                options,
              )}
              aria-current={options.sort === sort ? "page" : undefined}
              title={
                sort === "week" || sort === "month"
                  ? "Top-rated jokes published in this period"
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <span>Page {options.page}</span>
      </div>
      {!page.items.length ? (
        <div className="feed-empty">
          <h2>
            {options.query
              ? "No jokes found."
              : "Good jokes are worth the wait."}
          </h2>
          <p>
            {options.query
              ? "Try another word or browse a category."
              : "Our next picks will appear here after publication."}
          </p>
        </div>
      ) : (
        <JokeFeed
          key={`${base}:${options.page}:${options.sort}:${options.query ?? ""}:${options.length ?? ""}:${options.tone ?? ""}`}
          initial={page}
          options={options}
          base={base}
        />
      )}
      {recommendations.length > 0 && (
        <section className="related-section">
          <h2>You might enjoy these instead</h2>
          <div className="joke-grid">
            {recommendations.map((j, i) => (
              <JokeTile joke={j} index={i} key={j.slug} />
            ))}
          </div>
          <Link className="text-link" href="/topics">
            Browse all topics →
          </Link>
        </section>
      )}
    </>
  );
}
