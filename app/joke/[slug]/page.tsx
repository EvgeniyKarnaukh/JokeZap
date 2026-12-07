import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Rating } from "../../components/Rating";
import { JokeActions } from "../../components/JokeActions";
import { JokeTile } from "../../components/JokeTile";
import { categoryName } from "../../../lib/jokes";

import { readJoke, readFeed } from "../../../lib/feed/read";

type JokePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: JokePageProps): Promise<Metadata> {
  const { slug } = await params;
  const joke = await readJoke(slug);
  if (!joke) return { title: "Joke not found" };
  return {
    title: joke.setup,
    alternates: {
      canonical: new URL(
        `/joke/${slug}`,
        process.env.NEXT_PUBLIC_SITE_URL || "https://jokezap.vercel.app",
      ).toString(),
    },
    description: joke.punchline,
    openGraph: {
      title: joke.setup,
      description: joke.punchline,
      type: "article",
    },
  };
}

export default async function SingleJokePage({ params }: JokePageProps) {
  const { slug } = await params;
  const joke = await readJoke(slug);
  if (!joke) notFound();
  const related = (
    await readFeed({ page: 1, sort: "newest", category: joke.category })
  ).items
    .filter((item) => item.slug !== joke.slug)
    .slice(0, 2);

  return (
    <main className="page-width single-page">
      <div className="breadcrumbs">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href={`/jokes/${joke.category}`}>
          {joke.category_label ?? categoryName(joke.category)}
        </Link>
        <span>/</span>
        <span>Joke</span>
      </div>
      <article className="single-joke-card">
        <p className="eyebrow">
          {(joke.category_label ?? categoryName(joke.category)).toUpperCase()}{" "}
          JOKE
        </p>
        <h1>{joke.setup}</h1>
        <p className="single-punchline">{joke.punchline}</p>
        {joke.author && (
          <p>
            By{" "}
            <Link href={`/authors/${joke.author.handle}`}>
              {joke.author.display_name}
            </Link>
          </p>
        )}
        {joke.voting_enabled && joke.id && (
          <Rating
            id={joke.id}
            revision={joke.revision ?? 1}
            rating={Number(joke.rating ?? 0)}
            count={joke.vote_count ?? 0}
          />
        )}
        <JokeActions
          setup={joke.setup}
          punchline={joke.punchline}
          slug={joke.slug}
          id={joke.voting_enabled ? joke.id : undefined}
        />
      </article>
      <div className="single-bottom">
        <Link className="text-link" href={`/jokes/${joke.category}`}>
          More {categoryName(joke.category).toLowerCase()} jokes{" "}
          <span aria-hidden="true">↗</span>
        </Link>
        <Link className="text-link" href="/jokes">
          Browse all jokes <span aria-hidden="true">↗</span>
        </Link>
      </div>
      {related.length > 0 && (
        <section className="related-section">
          <p className="eyebrow">KEEP THE LAUGHS COMING</p>
          <div className="joke-grid">
            {related.map((item, index) => (
              <JokeTile joke={item} index={index} key={item.slug} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
