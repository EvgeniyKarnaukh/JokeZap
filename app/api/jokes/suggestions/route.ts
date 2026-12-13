import { readFeed } from "../../../../lib/feed/read";
import { jokeTitle } from "../../../../lib/reader/presentation";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 120)
    return Response.json([], { headers: { "X-Robots-Tag": "noindex" } });
  try {
    const page = await readFeed({ page: 1, sort: "newest", query });
    return Response.json(
      page.items
        .slice(0, 5)
        .map((j) => ({ slug: j.slug, title: jokeTitle(j) })),
      { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
    );
  } catch {
    return Response.json([], { status: 503 });
  }
}
