import { NextResponse, type NextRequest } from "next/server";
import { publicRouteExists } from "./lib/reader/route-status";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  try {
    if (await publicRouteExists(pathname, searchParams)) return NextResponse.next();
    return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  } catch {
    // A database outage is not proof of absence. Do not mask it as a 404.
    return NextResponse.rewrite(new URL("/temporarily-unavailable", request.url), {
      status: 503,
      headers: { "Cache-Control": "private, no-store", "Retry-After": "30" },
    });
  }
}

export const config = {
  matcher: ["/", "/jokes", "/jokes/:category", "/joke/:slug", "/collections/:slug", "/authors/:handle", "/search"],
};
