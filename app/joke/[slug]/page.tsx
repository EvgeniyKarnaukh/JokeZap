import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JokeActions } from "../../components/JokeActions";
import { JokeTile } from "../../components/JokeTile";
import { categoryName } from "../../../lib/jokes";

import { publishedJokes } from "../../../lib/queue/public";

type JokePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: JokePageProps): Promise<Metadata> {
  const { slug } = await params;
  const jokes = await publishedJokes();
  const joke = jokes.find(item => item.slug === slug);
  if (!joke) return { title: "Joke not found" };
  return {
    title: `${joke.setup} | JokeZap`,
    description: joke.punchline,
    openGraph: { title: joke.setup, description: joke.punchline, type: "article" },
  };
}

export default async function SingleJokePage({ params }: JokePageProps) {
  const { slug } = await params;
  const jokes = await publishedJokes();
  const joke = jokes.find(item => item.slug === slug);
  if (!joke) notFound();
  const related = jokes.filter((item) => item.category === joke.category && item.slug !== joke.slug).slice(0, 2);

  return (
    <main className="page-width single-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href={`/jokes/${joke.category}`}>{categoryName(joke.category)}</Link><span>/</span><span>Joke</span></div>
      <article className="single-joke-card">
        <p className="eyebrow">{categoryName(joke.category).toUpperCase()} JOKE</p>
        <h1>{joke.setup}</h1>
        <p className="single-punchline">{joke.punchline}</p>
        <JokeActions setup={joke.setup} punchline={joke.punchline} slug={joke.slug} />
      </article>
      <div className="single-bottom"><Link className="text-link" href={`/jokes/${joke.category}`}>More {categoryName(joke.category).toLowerCase()} jokes <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/jokes">Browse all jokes <span aria-hidden="true">↗</span></Link></div>
      {related.length > 0 && <section className="related-section"><p className="eyebrow">KEEP THE LAUGHS COMING</p><div className="joke-grid">{related.map((item, index) => <JokeTile joke={item} index={index} key={item.slug} />)}</div></section>}
    </main>
  );
}
