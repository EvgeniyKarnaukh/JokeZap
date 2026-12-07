import { parseSubscriptionToken } from "../../../../lib/subscriptions/tokens";
import { queueRequest } from "../../../../lib/queue/store";
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "",
    payload = parseSubscriptionToken(token, "unsubscribe");
  if (!payload) return new Response("Invalid link", { status: 400 });
  try {
    await queueRequest("rpc/joke_subscription_action", "POST", {
      p_id: payload.id,
      p_version: payload.version,
      p_action: "unsubscribe",
    });
    return new Response("Unsubscribed");
  } catch {
    return new Response("Unable to unsubscribe", { status: 503 });
  }
}
