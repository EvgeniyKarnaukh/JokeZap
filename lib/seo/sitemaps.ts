import { populatedCategories, populatedCollections } from "../reader/catalog";
import { jokes } from "../jokes";
import { connection } from "next/server";
import { modulesReady } from "../modules";
export const SITE = () =>
  process.env.NEXT_PUBLIC_SITE_URL || "https://jokezap.vercel.app";
export function xmlEscape(text: string) {
  return text.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
}
export function urlset(paths: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${xmlEscape(new URL(path, SITE()).toString())}</loc></url>`).join("")}</urlset>`;
}
export const corePaths = async () => [
  "/",
  "/jokes",
  "/topics",
  ...((await populatedCollections()).length ? ["/collections"] : []),
  "/privacy",
  "/terms",
  ...(await populatedCategories()).map((c) => `/jokes/${c.slug}`),
];
export async function publishedCount() {
  await connection();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key || !process.env.NEXT_PUBLIC_SUPABASE_URL) return jokes.length;
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/joke_entries?select=id&locale=eq.en&status=eq.published`,
    {
      method: "HEAD",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: "count=exact",
      },
      cache: "no-store",
    },
  );
  if (!response.ok) throw new Error("Sitemap count unavailable.");
  const n = Number(response.headers.get("content-range")?.split("/")[1]);
  if (!Number.isFinite(n)) throw new Error("Invalid sitemap count.");
  return n;
}
export async function sitemapPaths(kind: string, page: number) {
  await connection();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (kind === "jokes" && (!key || !url))
    return jokes
      .slice(page * 1000, page * 1000 + 1000)
      .map((j) => `/joke/${j.slug}`);
  if (!key || !url) return [];
  const table = kind === "jokes" ? "joke_entries" : "joke_collections";
  const query = new URLSearchParams({
    select: "slug",
    locale: "eq.en",
    status: "eq.published",
    order: "id.asc",
    limit: "1000",
    offset: String(page * 1000),
  });
  const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Sitemap unavailable.");
  const rows = (await response.json()) as { slug: string }[];
  return rows.map(
    (row) => `/${kind === "jokes" ? "joke" : "collections"}/${row.slug}`,
  );
}
export async function collectionSitemapPaths() {
  if (!(await modulesReady())) return [];
  return (await populatedCollections()).map((c) => `/collections/${c.slug}`);
}
