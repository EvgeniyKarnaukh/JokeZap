import {
  corePaths,
  collectionSitemapPaths,
  sitemapPaths,
  urlset,
} from "../../../lib/seo/sitemaps";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  try {
    if (file === "core.xml")
      return new Response(
        urlset([...(await corePaths()), ...(await collectionSitemapPaths())]),
        { headers: { "Content-Type": "application/xml" } },
      );
    const match = /^jokes-([1-9]\d{0,4})\.xml$/.exec(file);
    if (!match) return new Response(null, { status: 404 });
    const paths = await sitemapPaths("jokes", Number(match[1]) - 1);
    if (!paths.length) return new Response(null, { status: 404 });
    return new Response(urlset(paths), {
      headers: { "Content-Type": "application/xml" },
    });
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503 });
  }
}
