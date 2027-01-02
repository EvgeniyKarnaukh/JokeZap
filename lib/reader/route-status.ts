import { categories, jokes } from "../jokes";
import {
  feedConstraints,
  localFeed,
  PAGE_SIZE,
  parsePageOptions,
  searchTerm,
} from "../feed/model";

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const handlePattern = /^[a-z0-9][a-z0-9-]{2,39}$/;

function configured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// Only request the identifying field of one public row. No service-role key,
// full joke text, cross-request cache or personal data in the status probe.
async function exists(table: string, params: URLSearchParams, legacy?: boolean) {
  params.set("limit", "1");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?${params}`,
    {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) {
    // Older installations may not have the modules tables yet. Only a
    // confirmed absent table (not a failed request) permits the legacy fallback.
    if (legacy !== undefined && response.status === 404) {
      const error = await response.json();
      if (["42P01", "PGRST205"].includes(error.code)) return legacy;
    }
    throw new Error("Public route status unavailable.");
  }
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("Invalid route status response.");
  return rows.length > 0;
}

export async function publicRouteExists(pathname: string, query: URLSearchParams) {
  const parts = pathname.split("/").filter(Boolean);
  const [section, raw] = parts;
  let slug: string | undefined;
  try {
    slug = raw === undefined ? undefined : decodeURIComponent(raw);
  } catch {
    return false;
  }
  if (section === "joke" && slug) {
    if (!slugPattern.test(slug)) return false;
    if (!configured()) return jokes.some((j) => j.slug === slug);
    return exists("joke_entries", new URLSearchParams({
      select: "id", slug: `eq.${slug}`, locale: "eq.en", status: "eq.published",
    }));
  }
  if (slug && !(section === "authors" ? handlePattern : slugPattern).test(slug)) return false;
  let options;
  try {
    options = parsePageOptions(query, section === "jokes" ? slug : undefined);
  } catch {
    return false;
  }
  const isCollection = section === "collections" && !!slug;
  const isAuthor = section === "authors" && !!slug;
  const legacyCategory = categories.some((c) => c.slug === slug);
  if (!configured()) {
    if (isCollection || isAuthor || (section === "jokes" && slug && !legacyCategory)) return false;
    if (options.page === 1) return true;
    if (section === "search" && !options.query) return false;
    return localFeed(jokes, options, new Date().toISOString()).items.length > 0;
  }
  if (options.page === 1) {
    if (isCollection) return exists("joke_collections", new URLSearchParams({
      select: "id", slug: `eq.${slug}`, locale: "eq.en", status: "eq.published",
    }), false);
    if (isAuthor) return exists("joke_profiles", new URLSearchParams({
      select: "id", handle: `eq.${slug}`,
    }), false);
    if (section === "jokes" && slug) {
      // The unactivated modules mode uses the original category catalogue.
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.JOKEZAP_APP_SECRET) return legacyCategory;
      return exists("joke_categories", new URLSearchParams({
        select: "slug", slug: `eq.${slug}`, locale: "eq.en",
      }), legacyCategory);
    }
    return true;
  }
  if ((section === "search" && !options.query) || (options.query && !searchTerm(options.query))) return false;
  const params = feedConstraints(options, new Date().toISOString());
  params.set("select", "id");
  params.set("order", "id.asc");
  params.set("offset", String((options.page - 1) * PAGE_SIZE));
  if (isCollection) {
    params.set("select", "id,joke_collection_items!inner(joke_collections!inner(id))");
    params.set("joke_collection_items.joke_collections.slug", `eq.${slug}`);
    params.set("joke_collection_items.joke_collections.locale", "eq.en");
    params.set("joke_collection_items.joke_collections.status", "eq.published");
  }
  if (isAuthor) {
    params.set("select", "id,joke_profiles!inner(id)");
    params.set("joke_profiles.handle", `eq.${slug}`);
  }
  return exists("joke_entries", params);
}
