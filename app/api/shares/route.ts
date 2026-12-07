import {
  sameOrigin,
  visitorKey,
  rateLimit,
} from "../../../lib/security/request";
import { uuid } from "../../../lib/security/tokens";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  if (!(await modulesReady())) return new Response(null, { status: 503 });
  try {
    const { id } = await request.json();
    if (!(await rateLimit("share", 30)))
      return new Response(null, { status: 429 });
    await queueRequest("rpc/joke_record_share", "POST", {
      p_entry: uuid(id),
      p_visitor: await visitorKey("share"),
    });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
