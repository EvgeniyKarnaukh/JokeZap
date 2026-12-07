import { Webhook } from "svix";
import { queueRequest } from "../../../../lib/queue/store";
export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });
  let event: { type: string; data: { email_id?: string } };
  try {
    const raw = await request.text();
    new Webhook(secret).verify(raw, {
      "svix-id": request.headers.get("svix-id") ?? "",
      "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
      "svix-signature": request.headers.get("svix-signature") ?? "",
    });
    event = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (
    !["email.delivered", "email.bounced", "email.complained"].includes(
      event.type,
    ) ||
    !event.data?.email_id
  )
    return new Response(null, { status: 204 });
  try {
    await queueRequest("rpc/joke_delivery_event", "POST", {
      p_event: request.headers.get("svix-id"),
      p_provider: event.data.email_id,
      p_type: event.type,
    });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
