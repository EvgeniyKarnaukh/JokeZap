import { cache } from "react";
import { connection } from "next/server";
import { modulesReady } from "../modules";
import type { Profile } from "../account/auth";
export type Collection = {
  id: string;
  slug: string;
  title: string;
  description: string;
  locale: string;
};
export async function publicRows<T>(
  table: string,
  params: URLSearchParams,
): Promise<T[]> {
  await connection();
  if (!(await modulesReady())) return [];
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?${params}`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) throw new Error("Public collection unavailable.");
  return response.json() as Promise<T[]>;
}
export const readCollection = cache(async (slug: string) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return undefined;
  return (
    await publicRows<Collection>(
      "joke_collections",
      new URLSearchParams({
        select: "id,slug,title,description,locale",
        slug: `eq.${slug}`,
        locale: "eq.en",
        status: "eq.published",
        limit: "1",
      }),
    )
  )[0];
});
export const readAuthor = cache(async (handle: string) => {
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(handle)) return undefined;
  return (
    await publicRows<Profile>(
      "joke_profiles",
      new URLSearchParams({
        select: "id,handle,display_name,avatar",
        handle: `eq.${handle}`,
        limit: "1",
      }),
    )
  )[0];
});
export async function listCollections() {
  return publicRows<Collection>(
    "joke_collections",
    new URLSearchParams({
      select: "id,slug,title,description,locale",
      locale: "eq.en",
      status: "eq.published",
      order: "title.asc",
      limit: "1000",
    }),
  );
}
