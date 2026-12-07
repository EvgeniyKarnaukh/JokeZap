import { cache } from "react";
import { connection } from "next/server";
import { categories as initial, type JokeCategory } from "./jokes";
import { modulesReady } from "./modules";
export const getCategories = cache(async (): Promise<JokeCategory[]> => {
  await connection();
  if (!(await modulesReady())) return initial;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/joke_categories?locale=eq.en&select=slug,name,description,mark&order=name.asc&limit=1000`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("Categories unavailable.");
  return response.json() as Promise<JokeCategory[]>;
});
export async function findCategory(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug);
}
