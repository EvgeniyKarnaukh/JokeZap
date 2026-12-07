export const PAGE_SIZE = 12;
export type FeedSort = "newest" | "popular";
export type FeedJoke = {
  id?: string;
  slug: string;
  setup: string;
  punchline: string;
  category: string;
  category_label?: string;
  keywords?: string[];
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
  if (sort !== "newest" && sort !== "popular") throw new Error("Invalid sort.");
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
    sort,
    category,
    query: query || undefined,
    before,
    collection,
    author,
  };
}

export function pageHref(
  base: string,
  page: number,
  sort: FeedSort,
  query?: string,
) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (sort !== "newest") params.set("sort", sort);
  if (query) params.set("q", query);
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
      (!item.published_at || item.published_at <= snapshot) &&
      (!options.query ||
        (query.length > 0 &&
          `${item.setup} ${item.punchline} ${(item.keywords ?? []).join(" ")}`
            .toLowerCase()
            .includes(query))),
  );
  filtered.sort((a, b) => {
    if (options.sort === "popular") {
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
