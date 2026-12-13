import { Suspense } from "react";
import { ReaderSkeleton } from "../components/ReaderSkeleton";
import Link from "next/link";
import { populatedCategories } from "../../lib/reader/catalog";
import { categoryTitle } from "../../lib/reader/presentation";
export const metadata = {
  title: "Joke topics",
  description: "Find your kind of funny. Browse our published jokes by topic.",
  alternates: { canonical: "/topics" },
};
async function TopicsContent() {
  const topics = await populatedCategories();
  return (
    <main className="page-width feed-page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <span>Topics</span>
      </div>
      <h1>Find your kind of funny.</h1>
      <p className="feed-description">
        Pick a topic. Every one has something to read.
      </p>
      <div className="topic-grid">
        {topics.map((t) => (
          <Link className="topic-card" href={`/jokes/${t.slug}`} key={t.slug}>
            <span className="topic-mark" aria-hidden="true">
              {t.mark}
            </span>
            <span className="topic-info">
              <strong>{categoryTitle(t.name)}</strong>
              <small>
                {t.count} {t.count === 1 ? "joke" : "jokes"} · {t.description}
              </small>
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}

export default function Topics() {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <TopicsContent />
    </Suspense>
  );
}
