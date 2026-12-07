import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readCollection } from "../../../lib/collections/read";
import { FeedSection } from "../../components/FeedSection";
import { readFeed } from "../../../lib/feed/read";
import {
  pageOptions,
  canonicalPage,
  type SearchValues,
} from "../../../lib/feed/pages";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchValues>;
};
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const c = await readCollection((await params).slug);
  if (!c) notFound();
  const options = pageOptions(await searchParams),
    p = await readFeed({ ...options, collection: c.id });
  return {
    title: c.title,
    description: c.description,
    alternates: {
      canonical: canonicalPage(
        `/collections/${c.slug}`,
        options.page,
        options.sort,
      ),
    },
    robots:
      !p.items.length || options.sort === "popular"
        ? { index: false, follow: true }
        : undefined,
  };
}
export default async function CollectionPage({ params, searchParams }: Props) {
  const c = await readCollection((await params).slug);
  if (!c) notFound();
  const options = pageOptions(await searchParams);
  return (
    <main className="page-width feed-page">
      <div className="breadcrumbs">
        <Link href="/collections">Collections</Link>
        <span>/</span>
        <span>{c.title}</span>
      </div>
      <h1>{c.title}</h1>
      <p className="feed-description">{c.description}</p>
      <FeedSection
        options={{ ...options, collection: c.id }}
        base={`/collections/${c.slug}`}
      />
    </main>
  );
}
