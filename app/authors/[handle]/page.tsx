import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readAuthor } from "../../../lib/collections/read";
import { readFeed } from "../../../lib/feed/read";
import { FeedSection } from "../../components/FeedSection";
import {
  pageOptions,
  canonicalPage,
  type SearchValues,
} from "../../../lib/feed/pages";
type Props = {
  params: Promise<{ handle: string }>;
  searchParams: Promise<SearchValues>;
};
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const author = await readAuthor((await params).handle);
  if (!author) notFound();
  const options = pageOptions(await searchParams),
    feed = await readFeed({ ...options, author: author.id });
  return {
    title: `Jokes by ${author.display_name}`,
    alternates: {
      canonical: canonicalPage(
        `/authors/${author.handle}`,
        options.page,
        options.sort,
      ),
    },
    robots:
      !feed.items.length || options.sort === "popular"
        ? { index: false, follow: true }
        : undefined,
  };
}
export default async function Author({ params, searchParams }: Props) {
  const author = await readAuthor((await params).handle);
  if (!author) notFound();
  const options = pageOptions(await searchParams);
  return (
    <main className="page-width feed-page">
      <h1>
        {author.avatar} {author.display_name}
      </h1>
      <p>Published jokes by @{author.handle}.</p>
      <FeedSection
        options={{ ...options, author: author.id }}
        base={`/authors/${author.handle}`}
      />
    </main>
  );
}
