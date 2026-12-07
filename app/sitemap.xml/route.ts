import { publishedCount, SITE, xmlEscape } from "../../lib/seo/sitemaps";
export async function GET() {
  try {
    const count = await publishedCount(),
      pages = Math.max(1, Math.ceil(count / 1000));
    const paths = [
      "/sitemaps/core.xml",
      ...Array.from(
        { length: Math.min(pages, 49999) },
        (_, i) => `/sitemaps/jokes-${i + 1}.xml`,
      ),
    ];
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<sitemap><loc>${xmlEscape(new URL(path, SITE()).toString())}</loc></sitemap>`).join("")}</sitemapindex>`,
      {
        headers: {
          "Content-Type": "application/xml",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503 });
  }
}
