"use server";
import { redirect } from "next/navigation";
import { queueRequest } from "../../lib/queue/store";
import { rateLimit } from "../../lib/security/request";
import { randomUUID } from "../../lib/security/tokens";
import {
  subscriptionToken,
  parseSubscriptionToken,
} from "../../lib/subscriptions/tokens";
import { emailReady, sendEmail, escapeHtml } from "../../lib/delivery/email";
import { modulesReady } from "../../lib/modules";
import { getCategories } from "../../lib/categories";
export async function subscribeEmail(form: FormData) {
  if (!emailReady() || !(await modulesReady()))
    redirect("/subscribe?error=unavailable");
  const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
    frequency = form.get("frequency") === "daily" ? "daily" : "weekly";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    form.get("consent") !== "on" ||
    form.get("website")
  )
    redirect("/subscribe?error=fields");
  if (!(await rateLimit("subscribe", 5, 3600)))
    redirect("/subscribe?error=rate");
  const categories = await getCategories();
  const topics = form
    .getAll("categories")
    .map(String)
    .filter((slug) => categories.some((c) => c.slug === slug));
  try {
    const s = await queueRequest<{
      send: boolean;
      id: string;
      token_version: number;
    }>("rpc/joke_request_subscription", "POST", {
      p_email: email,
      p_frequency: frequency,
      p_categories: topics,
    });
    if (s.send) {
      const token = subscriptionToken(s.id, s.token_version, "confirm"),
        url = new URL(
          `/subscribe/confirm?token=${encodeURIComponent(token)}`,
          process.env.NEXT_PUBLIC_SITE_URL!,
        ).toString();
      await sendEmail(
        {
          from: process.env.RESEND_FROM!,
          to: [email],
          subject: "Confirm your JokeZap email updates",
          text: `Confirm your subscription: ${url}\nIf you did not request this, ignore this email.`,
          html: `<p>One more step to your next laugh.</p><p><a href="${escapeHtml(url)}">Confirm your subscription</a></p><p>If you did not request this, ignore this email.</p>`,
        },
        `confirm/${s.id}/${randomUUID()}`,
      );
    }
  } catch {
    redirect("/subscribe?error=send");
  }
  redirect("/subscribe?notice=sent");
}
export async function subscriptionAction(form: FormData) {
  const action = String(form.get("action"));
  if (!["confirm", "unsubscribe", "manage"].includes(action))
    redirect("/subscribe?error=link");
  const payload = parseSubscriptionToken(
    String(form.get("token") ?? ""),
    action as "confirm" | "unsubscribe" | "manage",
  );
  if (!payload) redirect("/subscribe?error=link");
  const categories = await getCategories();
  const topics = form
    .getAll("categories")
    .map(String)
    .filter((slug) => categories.some((c) => c.slug === slug));
  const ok = await queueRequest<boolean>(
    "rpc/joke_subscription_action",
    "POST",
    {
      p_id: payload.id,
      p_version: payload.version,
      p_action: action,
      p_frequency: form.get("frequency") === "daily" ? "daily" : "weekly",
      p_categories: topics,
    },
  );
  redirect(ok ? `/subscribe?notice=${action}` : "/subscribe?error=link");
}
