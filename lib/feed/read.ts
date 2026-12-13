import { findCategory, getCategories } from "../categories";
import { connection } from "next/server";
import { cache } from "react";
import { jokes as samples } from "../jokes";
import { readerReady, modulesReady } from "../modules";
import { defaultLocale } from "../queue/types";
import {
  PAGE_SIZE,
  localFeed,
  searchTerm,
  type FeedOptions,
  type FeedPage,
  type FeedJoke,
} from "./model";

const fields =
  "id,slug,setup,punchline,category,keywords,rating,vote_count,published_at";
export class FeedUnavailable extends Error {}

async function publicRequest(params: URLSearchParams): Promise<FeedJoke[]> {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/joke_entries?${params}`,
    {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) {
    console.error("JokeZap feed unavailable", { status: response.status });
    throw new FeedUnavailable(
      "The joke collection is temporarily unavailable. Please try again.",
    );
  }
  return response.json() as Promise<FeedJoke[]>;
}
function configured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export async function readFeed(options: FeedOptions): Promise<FeedPage> {
  await connection();
  const now = new Date().toISOString();
  const snapshot =
    options.before && options.before < now ? options.before : now;
  if (options.category && !(await findCategory(options.category)))
    throw new Error("Unknown category.");
  if (!configured()) return localFeed(samples, options, snapshot);
  const term = searchTerm(options.query ?? "");
  if (options.query && !term)
    return { items: [], page: options.page, hasMore: false, snapshot };
  const ready = await modulesReady();
  const reader = await readerReady();
  if ((options.length || options.tone) && !reader)
    throw new FeedUnavailable("Reader filters require activation.");
  const select = ready
    ? fields +
      ",revision,share_count,popularity_score,author:joke_profiles(handle,display_name,avatar)"
    : fields;
  const params = new URLSearchParams({
    select: options.collection
      ? select + ",joke_collection_items!inner(collection_id)"
      : select,
    locale: `eq.${defaultLocale}`,
    status: "eq.published",
    published_at: `lte.${snapshot}`,
    order: ["popular", "week", "month"].includes(options.sort)
      ? ready
        ? "popularity_score.desc,vote_count.desc,published_at.desc,id.desc"
        : "rating.desc,vote_count.desc,published_at.desc,id.desc"
      : options.sort === "shared" && ready
        ? "share_count.desc,published_at.desc,id.desc"
        : "published_at.desc,id.desc",
    limit: String(PAGE_SIZE + 1),
    offset: String((options.page - 1) * PAGE_SIZE),
  });
  if (reader)
    params.set("select", params.get("select") + ",word_count,length_kind,tone");
  if (options.length) params.set("length_kind", `eq.${options.length}`);
  if (options.tone) params.set("tone", `eq.${options.tone}`);
  if (["week", "month"].includes(options.sort))
    params.set(
      "and",
      `(published_at.gte.${new Date(Date.parse(snapshot) - (options.sort === "week" ? 7 : 30) * 86400000).toISOString()})`,
    );
  if (options.collection)
    params.set(
      "joke_collection_items.collection_id",
      `eq.${options.collection}`,
    );
  if (options.author) params.set("author_id", `eq.${options.author}`);
  if (options.category) params.set("category", `eq.${options.category}`);
  if (term)
    params.set(
      "or",
      `(setup.ilike.*${term}*,punchline.ilike.*${term}*,keywords.cs.{${term}})`,
    );
  try {
    const labels = await getCategories();
    const items = (await publicRequest(params)).map((item) => ({
      ...item,
      category_label: labels.find((c) => c.slug === item.category)?.name,
      voting_enabled: ready,
    }));
    return {
      items: items.slice(0, PAGE_SIZE),
      hasMore: items.length > PAGE_SIZE,
      page: options.page,
      snapshot,
    };
  } catch (error) {
    if (error instanceof FeedUnavailable) throw error;
    throw new FeedUnavailable(
      "The joke collection is temporarily unavailable. Please try again.",
    );
  }
}

export const readJoke = cache(
  async (slug: string): Promise<FeedJoke | undefined> => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return undefined;
    if (!configured()) return samples.find((item) => item.slug === slug);
    await connection();
    const ready = await modulesReady();
    const params = new URLSearchParams({
      select: ready
        ? fields +
          ",revision,share_count,popularity_score,author:joke_profiles(handle,display_name,avatar)"
        : fields,
      locale: `eq.${defaultLocale}`,
      status: "eq.published",
      slug: `eq.${slug}`,
      limit: "1",
    });
    if (await readerReady())
      params.set(
        "select",
        params.get("select") + ",word_count,length_kind,tone",
      );
    const item = (await publicRequest(params))[0];
    return item
      ? {
          ...item,
          category_label: (await findCategory(item.category))?.name,
          voting_enabled: ready,
        }
      : undefined;
  },
);

export async function readRandom(
  exclude: string[] = [],
  daily = false,
): Promise<FeedJoke | undefined> {
  await connection();
  const safe = exclude
    .filter((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))
    .slice(0, 200);
  if (!configured()) {
    const candidates = samples.filter((j) => !safe.includes(j.slug));
    const day = Math.floor(Date.now() / 86400000);
    return candidates[
      daily
        ? day % candidates.length
        : Math.floor(Math.random() * candidates.length)
    ];
  }
  const ready = await modulesReady();
  const params = new URLSearchParams({
    select: ready ? fields + ",revision,share_count" : fields,
    status: "eq.published",
    locale: `eq.${defaultLocale}`,
    published_at: `lte.${new Date().toISOString()}`,
    order: "id.asc",
  });
  if (safe.length) params.set("slug", `not.in.(${safe.join(",")})`);
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const count = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/joke_entries?${params}`,
    {
      method: "HEAD",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: "count=exact",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!count.ok) throw new FeedUnavailable("Random joke unavailable.");
  const total = Number(count.headers.get("content-range")?.split("/")[1]);
  if (!Number.isFinite(total))
    throw new FeedUnavailable("Random joke unavailable.");
  if (!total) return undefined;
  const day = Math.floor(Date.now() / 86400000);
  params.set(
    "offset",
    String(daily ? day % total : Math.floor(Math.random() * total)),
  );
  params.set("limit", "1");
  if (await readerReady())
    params.set("select", params.get("select") + ",word_count,length_kind,tone");
  const joke = (await publicRequest(params))[0];
  return joke
    ? {
        ...joke,
        category_label: (await findCategory(joke.category))?.name,
        voting_enabled: ready,
      }
    : undefined;
}
export async function readSaved(slugs: string[]): Promise<FeedJoke[]> {
  await connection();
  if (!slugs.length) return [];
  if (!configured()) return samples.filter((j) => slugs.includes(j.slug));
  const ready = await modulesReady();
  const params = new URLSearchParams({
    select: ready ? fields + ",revision,share_count" : fields,
    status: "eq.published",
    locale: `eq.${defaultLocale}`,
    slug: `in.(${slugs.join(",")})`,
    published_at: `lte.${new Date().toISOString()}`,
    limit: "100",
  });
  if (await readerReady())
    params.set("select", params.get("select") + ",word_count,length_kind,tone");
  return publicRequest(params);
}
