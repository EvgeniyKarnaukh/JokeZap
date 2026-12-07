import { cookies } from "next/headers";
import { sameOrigin, rateLimit } from "../../../lib/security/request";
import {
  digest,
  randomUUID,
  signToken,
  verifyToken,
  uuid,
} from "../../../lib/security/tokens";
import { modulesReady } from "../../../lib/modules";
import { queueRequest } from "../../../lib/queue/store";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  try {
    const data = await request.json();
    const jar = await cookies();
    if (data.consent === false) {
      jar.delete("jokezap_analytics_id");
      return new Response(null, { status: 204 });
    }
    if (data.consent !== true || !(await modulesReady()))
      return new Response(null, { status: 204 });
    if (!(await rateLimit("analytics", 120)))
      return new Response(null, { status: 429 });
    const path = String(data.path ?? "");
    if (
      !path.startsWith("/") ||
      path.length > 200 ||
      /[?#]/.test(path) ||
      /^\/(admin|account|api|unsubscribe|submit)(\/|$)|^\/subscribe\/(confirm|manage)/.test(
        path,
      )
    )
      return new Response(null, { status: 400 });
    let id = verifyToken(
      jar.get("jokezap_analytics_id")?.value ?? "",
      "analytics",
    )?.id;
    if (typeof id !== "string") {
      id = randomUUID();
      jar.set(
        "jokezap_analytics_id",
        signToken({ purpose: "analytics", id }, 86400 * 365),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 86400 * 365,
        },
      );
    }
    const clean = (v: unknown) =>
      String(v ?? "")
        .replace(/[\r\n\x00-\x1f]/g, "")
        .slice(0, 100);
    const event = {
      id: uuid(data.id),
      visitor_key: digest(`analytics:${id}`),
      session_key: digest(`session:${uuid(data.session)}`),
      path,
      source: clean(data.source) || "direct",
      medium: clean(data.medium),
      campaign: clean(data.campaign),
      content: clean(data.content),
      term: clean(data.term),
    };
    await queueRequest("joke_pageviews", "POST", event);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
