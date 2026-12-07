import { parseFeedOptions } from "../../../lib/feed/model";
import { readFeed } from "../../../lib/feed/read";
import { findCategory } from "../../../lib/categories";

export async function GET(request: Request) {
  let options;
  try {
    options = parseFeedOptions(new URL(request.url).searchParams);
    if (options.category && !(await findCategory(options.category)))
      throw new Error("Unknown category.");
  } catch {
    return Response.json(
      { error: "Invalid feed parameters." },
      { status: 400 },
    );
  }
  try {
    return Response.json(await readFeed(options), {
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  } catch {
    return Response.json(
      { error: "The joke collection is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
