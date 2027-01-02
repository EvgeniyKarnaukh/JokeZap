export const PAGE_SIZE = 12;
export type FeedSort = "newest" | "popular" | "week" | "month" | "shared";
export type FeedJoke = {
  id?: string;
  slug: string;
  setup: string;
  punchline: string;
  category: string;
  category_label?: string;
  keywords?: string[];
  word_count?: number;
  length_kind?: "quick" | "short" | "story";
  tone?: "general" | "family" | "office" | "dark";
  rating?: number;
  vote_count?: number;
  revision?: number;
  share_count?: number;
  popularity_score?: number;
  author?: { handle: string; display_name: string; avatar: string } | null;
  voting_enabled?: boolean;
  published_at?: string;
};
export type FeedOptions = {
  page: number;
  sort: FeedSort;
  category?: string;
  query?: string;
  before?: string;
  collection?: string;
  author?: string;
  length?: "quick" | "short" | "story";
  tone?: "general" | "family" | "office" | "dark";
};
export type FeedPage = {
  items: FeedJoke[];
  page: number;
  hasMore: boolean;
  snapshot: string;
};

export function parseFeedOptions(params: URLSearchParams): FeedOptions {
  const rawPage = params.get("page") ?? "1";
  if (!/^[1-9]\d{0,4}$/.test(rawPage)) throw new Error("Invalid page.");
  const sort = params.get("sort") ?? "newest";
  if (!["newest", "popular", "week", "month", "shared"].includes(sort))
    throw new Error("Invalid sort.");
  const length = params.get("length") || undefined,
    tone = params.get("tone") || undefined;
  if (length && !["quick", "short", "story"].includes(length))
    throw new Error("Invalid length.");
  if (tone && !["general", "family", "office", "dark"].includes(tone))
    throw new Error("Invalid tone.");
  const category = params.get("category") || undefined;
  if (category && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(category))
    throw new Error("Invalid category.");
  const collection = params.get("collection") || undefined,
    author = params.get("author") || undefined;
  for (const id of [collection, author])
    if (id && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
      throw new Error("Invalid collection or author.");
  const before = params.get("before") || undefined;
  if (
    before &&
    (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(before) ||
      !Number.isFinite(Date.parse(before)))
  )
    throw new Error("Invalid snapshot.");
  const query = params.get("q")?.trim();
  if (query && query.length > 120) throw new Error("Search is too long.");
  return {
    page: Number(rawPage),
    sort: sort as FeedSort,
    length: length as FeedOptions["length"],
    tone: tone as FeedOptions["tone"],
    category,
    query: query || undefined,
    before,
    collection,
    author,
  };
}

// Keep page validation and the lightweight pre-stream probe in sync.
export function parsePageOptions(values: URLSearchParams, category?: string) {
  const params = new URLSearchParams();
  for (const key of ["page", "sort", "q", "length", "tone"]) {
    const value = values.get(key);
    if (value !== null) params.set(key, value);
  }
  if (category) params.set("category", category);
  return parseFeedOptions(params);
}

// All constraints affecting membership (ordering does not affect existence).
export function feedConstraints(options: FeedOptions, snapshot: string) {
  const params = new URLSearchParams({
    locale: "eq.en",
    status: "eq.published",
    published_at: `lte.${snapshot}`,
  });
  if (options.length) params.set("length_kind", `eq.${options.length}`);
  if (options.tone) params.set("tone", `eq.${options.tone}`);
  if (["week", "month"].includes(options.sort))
    params.set(
      "and",
      `(published_at.gte.${new Date(Date.parse(snapshot) - (options.sort === "week" ? 7 : 30) * 86400000).toISOString()})`,
    );
  if (options.collection)
    params.set("joke_collection_items.collection_id", `eq.${options.collection}`);
  if (options.author) params.set("author_id", `eq.${options.author}`);
  if (options.category) params.set("category", `eq.${options.category}`);
  const term = searchTerm(options.query ?? "");
  if (term)
    params.set("or", `(setup.ilike.*${term}*,punchline.ilike.*${term}*,keywords.cs.{${term}})`);
  return params;
}

export function pageHref(
  base: string,
  page: number,
  sort: FeedSort,
  query?: string,
  filters?: Pick<FeedOptions, "length" | "tone">,
) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (sort !== "newest") params.set("sort", sort);
  if (query) params.set("q", query);
  if (filters?.length) params.set("length", filters.length);
  if (filters?.tone) params.set("tone", filters.tone);
  const suffix = params.toString();
  return suffix ? `${base}?${suffix}` : base;
}

export function searchTerm(query: string) {
  // PostgREST filter grammar stays controlled; punctuation cannot inject an OR branch.
  return query
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function localFeed(
  all: FeedJoke[],
  options: FeedOptions,
  snapshot: string,
): FeedPage {
  const query = searchTerm(options.query ?? "");
  const filtered = all.filter(
    (item) =>
      (!options.category || item.category === options.category) &&
      (!options.length ||
        (item.length_kind ??
          (`${item.setup} ${item.punchline}`.trim().split(/\s+/).length <= 20
            ? "quick"
            : `${item.setup} ${item.punchline}`.trim().split(/\s+/).length <= 60
              ? "short"
              : "story")) === options.length) &&
      (!options.tone || item.tone === options.tone) &&
      (!["week", "month"].includes(options.sort) ||
        (!!item.published_at &&
          item.published_at >=
            new Date(
              Date.parse(snapshot) -
                (options.sort === "week" ? 7 : 30) * 86400000,
            ).toISOString())) &&
      (!item.published_at || item.published_at <= snapshot) &&
      (!options.query ||
        (query.length > 0 &&
          `${item.setup} ${item.punchline} ${(item.keywords ?? []).join(" ")}`
            .toLowerCase()
            .includes(query))),
  );
  filtered.sort((a, b) => {
    if (
      options.sort === "shared" &&
      (b.share_count ?? 0) !== (a.share_count ?? 0)
    )
      return (b.share_count ?? 0) - (a.share_count ?? 0);
    if (["popular", "week", "month"].includes(options.sort)) {
      const score =
        (b.popularity_score ?? b.rating ?? 0) -
          (a.popularity_score ?? a.rating ?? 0) ||
        (b.vote_count ?? 0) - (a.vote_count ?? 0);
      if (score) return score;
    }
    return (
      (b.published_at ?? "").localeCompare(a.published_at ?? "") ||
      (b.id ?? b.slug).localeCompare(a.id ?? a.slug)
    );
  });
  const start = (options.page - 1) * PAGE_SIZE;
  return {
    items: filtered.slice(start, start + PAGE_SIZE),
    page: options.page,
    hasMore: filtered.length > start + PAGE_SIZE,
    snapshot,
  };
}
