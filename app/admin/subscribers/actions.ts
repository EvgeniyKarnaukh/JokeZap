"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { uuid } from "../../../lib/security/tokens";
export async function stopSubscription(form: FormData) {
  await requireAdmin();
  const id = uuid(form.get("id"));
  const [s] = await queueRequest<{ token_version: number }[]>(
    `joke_subscribers?id=eq.${id}&select=token_version`,
  );
  if (s)
    await queueRequest("rpc/joke_subscription_action", "POST", {
      p_id: id,
      p_version: s.token_version,
      p_action: "unsubscribe",
    });
  redirect("/admin/subscribers");
}
