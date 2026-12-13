import { readRandom } from "../../../../lib/feed/read";
export async function GET(request: Request) {
  const exclude =
    new URL(request.url).searchParams
      .get("exclude")
      ?.split(",")
      .filter(Boolean) ?? [];
  if (
    exclude.length > 200 ||
    exclude.some((s) => s.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))
  )
    return Response.json({ error: "Invalid exclusions." }, { status: 400 });
  try {
    const joke = await readRandom(exclude);
    return Response.json(
      { joke: joke ?? null },
      { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
    );
  } catch {
    return Response.json(
      { error: "Couldn't find another joke. Please try again." },
      { status: 503 },
    );
  }
}
