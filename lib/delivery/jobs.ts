import { queueRequest } from "../queue/store";
import { modulesReady } from "../modules";
import { emailReady, sendEmail, escapeHtml, type EmailPayload } from "./email";
import { subscriptionToken } from "../subscriptions/tokens";

type Delivery = {
  id: string;
  campaign_id: string;
  subscriber_id: string;
  claim_token: string;
  created_at: string;
  payload: EmailPayload | null;
};
export async function runJobs() {
  if (!(await modulesReady())) return { ready: false, published: 0, sent: 0 };
  const published = await queueRequest<number>(
    "rpc/joke_publish_due",
    "POST",
    {},
  );
  if (!emailReady())
    return { ready: true, published, sent: 0, email: "not configured" };
  await queueRequest("rpc/joke_prepare_deliveries", "POST", {});
  const deliveries = await queueRequest<Delivery[]>(
    "rpc/joke_claim_deliveries",
    "POST",
    { p_limit: 12 },
  );
  let sent = 0;
  // Provider retries use an immutable payload and one stable key per delivery.
  for (let start = 0; start < deliveries.length; start += 2)
    await Promise.all(
      deliveries.slice(start, start + 2).map(async (d) => {
        const filter = `id=eq.${d.id}&claim_token=eq.${d.claim_token}&status=eq.sending`;
        try {
          const [s] = await queueRequest<
            {
              id: string;
              email: string;
              status: string;
              frequency: string;
              categories: string[];
              token_version: number;
            }[]
          >(`joke_subscribers?id=eq.${d.subscriber_id}`);
          const [c] = await queueRequest<
            {
              id: string;
              subject: string;
              entry_ids: string[];
              status: string;
              digest_day: string | null;
            }[]
          >(`joke_campaigns?id=eq.${d.campaign_id}`);
          const [settings] = await queueRequest<{ delivery_paused: boolean }[]>(
            "joke_site_settings?id=eq.true&select=delivery_paused",
          );
          if (settings.delivery_paused) {
            await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
              status: "pending",
              locked_until: null,
            });
            return;
          }
          if (!s || s.status !== "active" || !c || c.status !== "sending") {
            await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
              status: "skipped",
              locked_until: null,
            });
            return;
          }
          let payload = d.payload;
          if (!payload) {
            const jokes = await queueRequest<
              {
                id: string;
                setup: string;
                punchline: string;
                slug: string;
                category: string;
                published_at: string;
              }[]
            >(
              `joke_entries?id=in.(${c.entry_ids.join(",")})&status=eq.published&published_at=lte.${encodeURIComponent(new Date().toISOString())}&select=id,setup,punchline,slug,category,published_at`,
            );
            const selected = jokes.filter(
              (j) =>
                (!s.categories.length || s.categories.includes(j.category)) &&
                (!c.digest_day ||
                  s.frequency === "weekly" ||
                  Date.parse(j.published_at) > Date.now() - 86400000),
            );
            if (!selected.length) {
              await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
                status: "skipped",
                locked_until: null,
              });
              return;
            }
            const base = process.env.NEXT_PUBLIC_SITE_URL!;
            const unsub = new URL(
              `/unsubscribe?token=${encodeURIComponent(subscriptionToken(s.id, s.token_version, "unsubscribe"))}`,
              base,
            ).toString();
            const oneClick = new URL(
              `/api/email/unsubscribe?token=${encodeURIComponent(subscriptionToken(s.id, s.token_version, "unsubscribe"))}`,
              base,
            ).toString();
            const manage = new URL(
              `/subscribe/manage?token=${encodeURIComponent(subscriptionToken(s.id, s.token_version, "manage"))}`,
              base,
            ).toString();
            const jokeLink = (slug: string) => {
              const u = new URL(`/joke/${slug}`, base);
              u.searchParams.set("utm_source", "jokezap");
              u.searchParams.set("utm_medium", "email");
              u.searchParams.set("utm_campaign", c.id);
              return u.toString();
            };
            const text = selected
              .map((j) => `${j.setup}\n${j.punchline}\n${jokeLink(j.slug)}`)
              .join("\n\n");
            payload = {
              from: process.env.RESEND_FROM!,
              to: [s.email],
              subject: c.subject,
              text: `${text}\n\nPreferences: ${manage}\nUnsubscribe: ${unsub}`,
              html: `<h1>${escapeHtml(c.subject)}</h1>${selected.map((j) => `<section><p>${escapeHtml(j.setup).replace(/\n/g, "<br>")}</p><p><strong>${escapeHtml(j.punchline).replace(/\n/g, "<br>")}</strong></p><p><a href="${escapeHtml(jokeLink(j.slug))}">Read on JokeZap</a></p></section>`).join("<hr>")}<p><a href="${escapeHtml(manage)}">Preferences</a> · <a href="${escapeHtml(unsub)}">Unsubscribe</a></p>`,
              headers: {
                "List-Unsubscribe": `<${oneClick}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            };
            await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
              payload,
            });
          }
          const provider_id = await sendEmail(payload, `newsletter/${d.id}`);
          await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
            status: "sent",
            provider_id,
            sent_at: new Date().toISOString(),
            error: null,
            locked_until: null,
          });
          sent++;
        } catch {
          await queueRequest(`joke_deliveries?${filter}`, "PATCH", {
            status: "failed",
            error:
              "Delivery failed; check configuration or retry within 23 hours.",
            locked_until: new Date(Date.now() + 600000).toISOString(),
          }).catch(() => undefined);
        }
      }),
    );
  const pending = await queueRequest<
    { id: string; provider_id: string; event_type: string }[]
  >(
    "joke_webhook_events?applied=eq.false&select=id,provider_id,event_type&limit=100",
  );
  for (const e of pending)
    await queueRequest("rpc/joke_delivery_event", "POST", {
      p_event: e.id,
      p_provider: e.provider_id,
      p_type: e.event_type,
    });
  await queueRequest("rpc/joke_finish_campaigns", "POST", {});
  return { ready: true, published, sent, claimed: deliveries.length };
}
