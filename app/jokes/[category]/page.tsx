import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JokeTile } from "../../components/JokeTile";
import { categories, getCategory, getJokesForCategory } from "../../../lib/jokes";

type CategoryPageProps = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return categories.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategory(slug);
  if (!category) return { title: "Topic not found" };
  return {
    title: `${category.name} jokes`,
    description: `${category.description} Browse the ${category.name.toLowerCase()} jokes collection on JokeZap.`,
    alternates: { canonical: `/jokes/${category.slug}` },
    openGraph: {
      type: "website",
      title: `${category.name} jokes | JokeZap`,
      description: `${category.description} Find a quick ${category.name.toLowerCase()} joke to share.`,
      url: `/jokes/${category.slug}`,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const categoryJokes = getJokesForCategory(slug);

  return (
    <main className="page-width listing-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/jokes">Jokes</Link><span>/</span><span>{category.name}</span></div>
      <div className="listing-heading">
        <div><p className="eyebrow">A JOKE FOR EVERY MOOD</p><h1>{category.name}<br /><span>jokes.</span></h1></div>
        <p>{category.description} Pick one, share it, and pass the good mood along.</p>
      </div>
      <div className="filter-links" aria-label="Browse other joke topics">
        <Link className="filter-pill" href="/jokes">All jokes</Link>
        {categories.map((item) => <Link className={`filter-pill${item.slug === slug ? " is-active" : ""}`} href={`/jokes/${item.slug}`} key={item.slug}>{item.name}</Link>)}
      </div>
      {categoryJokes.length ? (
        <div className="joke-grid listing-grid">
          {categoryJokes.map((joke, index) => <JokeTile joke={joke} index={index} key={joke.slug} />)}
        </div>
      ) : (
        <div className="empty-state"><span aria-hidden="true">✳</span><h2>More laughs are on the way.</h2><p>We’re adding jokes to this topic soon.</p><Link className="button button-dark" href="/jokes">Browse all jokes</Link></div>
      )}
    </main>
  );
}
