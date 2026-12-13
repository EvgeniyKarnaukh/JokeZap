import { Suspense } from "react";
import { ReaderSkeleton } from "../../components/ReaderSkeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JokeText } from "../../components/JokeText";
import { jokeTitle, clip } from "../../../lib/reader/presentation";
import { languageAlternates } from "../../../lib/i18n/config";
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
    title: `${jokeTitle(joke)} — ${joke.category_label ?? categoryName(joke.category)} joke`,
    alternates: {
      languages: languageAlternates(`/joke/${slug}`),
      canonical: new URL(
        `/joke/${slug}`,
        process.env.NEXT_PUBLIC_SITE_URL || "https://jokezap.vercel.app",
      ).toString(),
    },
    description: clip(joke.setup),
    twitter: {
      card: "summary_large_image",
      title: jokeTitle(joke),
      description: clip(joke.setup),
      images: [`/og/${slug}`],
    },
    openGraph: {
      title: `${jokeTitle(joke)} — ${joke.category_label ?? categoryName(joke.category)} joke`,
      description: clip(joke.setup),
      type: "article",
      url: `/joke/${slug}`,
      images: [
        { url: `/og/${slug}`, width: 1200, height: 630, alt: jokeTitle(joke) },
      ],
    },
  };
}

async function SingleJokeContent({ params }: JokePageProps) {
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "CreativeWork",
                "@id": new URL(
                  `/joke/${slug}`,
                  process.env.NEXT_PUBLIC_SITE_URL ||
                    "https://jokezap.vercel.app",
                ).toString(),
                name: jokeTitle(joke),
                text: `${joke.setup}\n${joke.punchline}`,
                inLanguage: "en",
                genre: "Humour",
                keywords: joke.keywords?.join(", "),
                datePublished: joke.published_at,
                image: new URL(
                  `/og/${slug}`,
                  process.env.NEXT_PUBLIC_SITE_URL ||
                    "https://jokezap.vercel.app",
                ).toString(),
                ...(joke.author
                  ? {
                      author: {
                        "@type": "Person",
                        name: joke.author.display_name,
                      },
                    }
                  : {}),
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { name: "Home", item: "/" },
                  {
                    name: joke.category_label ?? categoryName(joke.category),
                    item: `/jokes/${joke.category}`,
                  },
                  { name: jokeTitle(joke), item: `/joke/${slug}` },
                ].map((v, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: v.name,
                  item: new URL(
                    v.item,
                    process.env.NEXT_PUBLIC_SITE_URL ||
                      "https://jokezap.vercel.app",
                  ).toString(),
                })),
              },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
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
        <h1 className="single-title">{jokeTitle(joke)}</h1>
        {joke.tone === "dark" && (
          <p className="content-label">Dark humour · 18+</p>
        )}
        <JokeText setup={joke.setup} punchline={joke.punchline} />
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
          More{" "}
          {(joke.category_label ?? categoryName(joke.category)).toLowerCase()}{" "}
          jokes <span aria-hidden="true">↗</span>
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

export default function SingleJokePage(
  props: Parameters<typeof SingleJokeContent>[0],
) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <SingleJokeContent {...props} />
    </Suspense>
  );
}
