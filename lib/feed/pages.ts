import { notFound } from "next/navigation";
import {
  parseFeedOptions,
  pageHref,
  type FeedSort,
  type FeedOptions,
} from "./model";
export type SearchValues = Record<string, string | string[] | undefined>;
export function pageOptions(values: SearchValues, category?: string) {
  const params = new URLSearchParams();
  for (const key of ["page", "sort", "q", "length", "tone"]) {
    const raw = values[key];
    if (raw !== undefined)
      params.set(key, Array.isArray(raw) ? (raw[0] ?? "") : raw);
  }
  if (category) params.set("category", category);
  try {
    return parseFeedOptions(params);
  } catch {
    notFound();
  }
}
export function canonicalPage(
  base: string,
  page: number,
  sort: FeedSort = "newest",
  filters?: Pick<FeedOptions, "length" | "tone">,
) {
  // Real pages keep their own canonical; duplicate all-jokes listings consolidate to home.
  return new URL(
    pageHref(base === "/jokes" ? "/" : base, page, sort, undefined, filters),
    process.env.NEXT_PUBLIC_SITE_URL || "https://jokezap.vercel.app",
  ).toString();
}
