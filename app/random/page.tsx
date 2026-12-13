import { Suspense } from "react";
import { ReaderSkeleton } from "../components/ReaderSkeleton";
import { readRandom } from "../../lib/feed/read";
import { RandomJoke } from "../components/RandomJoke";
export const metadata = {
  title: "Random joke",
  description:
    "One good joke, then another. Discover your next favourite laugh.",
  alternates: { canonical: "/random" },
  robots: { index: false, follow: true },
};
async function RandomContent() {
  const joke = await readRandom();
  return (
    <main className="page-width feed-page">
      <h1>One more laugh.</h1>
      <p className="feed-description">
        Tap Another, swipe left, or press Space / →. A different joke with every
        tap.
      </p>
      {joke ? (
        <RandomJoke initial={joke} keyboard />
      ) : (
        <p>New laughs are on the way.</p>
      )}
    </main>
  );
}

export default function RandomPage() {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <RandomContent />
    </Suspense>
  );
}
