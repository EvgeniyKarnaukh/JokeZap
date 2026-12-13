import { connection } from "next/server";
import { cache } from "react";
import { getCategories } from "../categories";
import { jokes } from "../jokes";
import { publicRows } from "../collections/read";
import { defaultLocale } from "../queue/types";
export const categoryCounts = cache(async () => {
  const categories = await getCategories();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Promise.all(
    categories.map(async (category) => {
      if (!url || !key)
        return {
          ...category,
          count: jokes.filter((j) => j.category === category.slug).length,
        };
      const q = new URLSearchParams({
        select: "id",
        status: "eq.published",
        locale: `eq.${defaultLocale}`,
        category: `eq.${category.slug}`,
        published_at: `lte.${new Date().toISOString()}`,
      });
      const response = await fetch(`${url}/rest/v1/joke_entries?${q}`, {
        method: "HEAD",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          Prefer: "count=exact",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("Topic counts unavailable.");
      const count = Number(
        response.headers.get("content-range")?.split("/")[1],
      );
      if (!Number.isFinite(count)) throw new Error("Invalid topic count.");
      return { ...category, count };
    }),
  );
});
export const populatedCategories = cache(async () =>
  (await categoryCounts().catch(() => [])).filter((c) => c.count > 0),
);
export const populatedCollections = cache(async () => {
  await connection();
  return publicRows<{
    id: string;
    slug: string;
    title: string;
    description: string;
  }>(
    "joke_collections",
    new URLSearchParams({
      select:
        "id,slug,title,description,joke_collection_items!inner(joke_entries!inner(id))",
      locale: `eq.${defaultLocale}`,
      status: "eq.published",
      "joke_collection_items.joke_entries.status": "eq.published",
      "joke_collection_items.joke_entries.published_at": `lte.${new Date().toISOString()}`,
      order: "title.asc",
      limit: "1000",
    }),
  );
});
