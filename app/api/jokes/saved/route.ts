import { readSaved } from "../../../../lib/feed/read";
export async function GET(request: Request) {
  const slugs =
    new URL(request.url).searchParams
      .get("slugs")
      ?.split(",")
      .filter(Boolean) ?? [];
  if (
    slugs.length > 100 ||
    slugs.some((s) => s.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))
  )
    return Response.json({ error: "Invalid saved jokes." }, { status: 400 });
  try {
    return Response.json(await readSaved(slugs), {
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  } catch {
    return Response.json(
      { error: "Saved jokes unavailable." },
      { status: 503 },
    );
  }
}
