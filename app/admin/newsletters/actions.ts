"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { uuid } from "../../../lib/security/tokens";
import { runJobs } from "../../../lib/delivery/jobs";
export async function newsletterSettings(form: FormData) {
  await requireAdmin();
  await queueRequest("joke_site_settings?id=eq.true", "PATCH", {
    delivery_paused: form.get("paused") === "on",
    auto_digest: form.get("digest") === "on",
  });
  redirect("/admin/newsletters?notice=saved");
}
export async function createCampaign(form: FormData) {
  await requireAdmin();
  try {
    const subject = String(form.get("subject") ?? "").trim(),
      slugs = [
        ...new Set(
          String(form.get("slugs") ?? "")
            .split(/[\s,]+/)
            .filter(Boolean),
        ),
      ],
      date = new Date(String(form.get("scheduled_at")) + "Z");
    if (
      !subject ||
      subject.length > 150 ||
      !slugs.length ||
      slugs.length > 20 ||
      slugs.some((s) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) ||
      !Number.isFinite(date.getTime())
    )
      throw new Error();
    const entries = await queueRequest<{ id: string }[]>(
      `joke_entries?slug=in.(${slugs.join(",")})&locale=eq.en&status=eq.published&select=id`,
    );
    if (entries.length !== slugs.length) throw new Error();
    await queueRequest("joke_campaigns", "POST", {
      subject,
      entry_ids: entries.map((e) => e.id),
      scheduled_at: date.toISOString(),
      status: form.get("schedule") === "on" ? "scheduled" : "draft",
    });
  } catch {
    redirect("/admin/newsletters?error=campaign");
  }
  redirect("/admin/newsletters?notice=saved");
}
export async function cancelCampaign(form: FormData) {
  await requireAdmin();
  const id = uuid(form.get("id"));
  await queueRequest(`joke_campaigns?id=eq.${id}`, "PATCH", {
    status: "cancelled",
  });
  await queueRequest(
    `joke_deliveries?campaign_id=eq.${id}&status=in.(pending,failed)`,
    "PATCH",
    { status: "skipped" },
  );
  redirect("/admin/newsletters?notice=saved");
}
export async function runDueJobs() {
  await requireAdmin();
  await runJobs();
  redirect("/admin/newsletters?notice=jobs");
}

export async function scheduleDraft(form: FormData) {
  await requireAdmin();
  await queueRequest(
    `joke_campaigns?id=eq.${uuid(form.get("id"))}&status=eq.draft`,
    "PATCH",
    { status: "scheduled" },
  );
  redirect("/admin/newsletters?notice=saved");
}
