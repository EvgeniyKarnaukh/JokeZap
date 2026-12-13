import { Suspense } from "react";
import { ReaderSkeleton } from "../../components/ReaderSkeleton";
import { populatedCategories } from "../../../lib/reader/catalog";
import { findCategory } from "../../../lib/categories";
import { readFeed } from "../../../lib/feed/read";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FeedSection } from "../../components/FeedSection";
import { categoryTitle } from "../../../lib/reader/presentation";
import { categories } from "../../../lib/jokes";
import {
  canonicalPage,
  pageOptions,
  type SearchValues,
} from "../../../lib/feed/pages";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<SearchValues>;
};
export function generateStaticParams() {
  return categories.map(({ slug }) => ({ category: slug }));
}
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await findCategory(slug);
  if (!category) notFound();
  const options = pageOptions(await searchParams, slug);
  const first = await readFeed({ ...options, page: 1 });
  return {
    robots:
      !first.items.length ||
      options.sort !== "newest" ||
      !!options.length ||
      !!options.tone
        ? { index: false, follow: true }
        : undefined,
    title: `${categoryTitle(category.name)}${options.page > 1 ? ` — Page ${options.page}` : ""}`,
    description: `${category.description} Read and share our ${categoryTitle(category.name).toLowerCase()}.`,
    alternates: {
      canonical: canonicalPage(
        `/jokes/${slug}`,
        options.page,
        options.sort,
        options,
      ),
    },
  };
}
async function CategoryContent({ params, searchParams }: Props) {
  const { category: slug } = await params;
  const category = await findCategory(slug);
  if (!category) notFound();
  const options = pageOptions(await searchParams, slug);
  const categories = await populatedCategories();
  return (
    <main className="page-width feed-page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/jokes">Jokes</Link>
        <span>/</span>
        <span>{category.name}</span>
      </div>
      <h1>{categoryTitle(category.name)}.</h1>
      <p className="feed-description">{category.description}</p>
      <nav className="filter-links" aria-label="Joke categories">
        <Link className="filter-pill" href="/jokes">
          All jokes
        </Link>
        {categories.map((item) => (
          <Link
            prefetch={false}
            className={`filter-pill${item.slug === slug ? " is-active" : ""}`}
            href={`/jokes/${item.slug}`}
            key={item.slug}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      <FeedSection options={options} base={`/jokes/${slug}`} />
    </main>
  );
}

export default function CategoryPage(
  props: Parameters<typeof CategoryContent>[0],
) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <CategoryContent {...props} />
    </Suspense>
  );
}
