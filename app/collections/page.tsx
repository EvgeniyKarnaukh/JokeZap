import { Suspense } from "react";
import { ReaderSkeleton } from "../components/ReaderSkeleton";
import Link from "next/link";
import { populatedCollections as listCollections } from "../../lib/reader/catalog";
export async function generateMetadata() {
  const rows = await listCollections().catch(() => []);
  return {
    robots: rows.length ? undefined : { index: false, follow: true },
    title: "Joke collections",
    description: "Thoughtfully picked jokes, grouped into useful themes.",
  };
}
async function CollectionsContent() {
  let rows: Awaited<ReturnType<typeof listCollections>> = [];
  let unavailable = false;
  try {
    rows = await listCollections();
  } catch {
    unavailable = true;
  }
  return (
    <main className="page-width feed-page">
      <h1>Find a collection.</h1>
      <p>Good jokes, brought together around a theme.</p>
      {unavailable ? (
        <p role="alert">
          Collections are temporarily unavailable. Please try again.
        </p>
      ) : rows.length ? (
        rows.map((c) => (
          <article className="reading-joke" key={c.id}>
            <h2>
              <Link href={`/collections/${c.slug}`}>{c.title}</Link>
            </h2>
            <p>{c.description}</p>
          </article>
        ))
      ) : (
        <p>
          Explore our{" "}
          <Link className="text-link" href="/topics">
            joke topics
          </Link>{" "}
          while we prepare curated collections.
        </p>
      )}
    </main>
  );
}

export default function Collections() {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <CollectionsContent />
    </Suspense>
  );
}
