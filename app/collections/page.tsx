import Link from "next/link";
import { listCollections } from "../../lib/collections/read";
export const metadata = {
  title: "Joke collections",
  description: "Thoughtfully picked jokes, grouped into useful themes.",
};
export default async function Collections() {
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
        <p>New collections are being prepared.</p>
      )}
    </main>
  );
}
