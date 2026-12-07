"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
export async function connectScheduler() {
  await requireAdmin();
  const base = process.env.NEXT_PUBLIC_SITE_URL,
    token = process.env.CRON_SECRET;
  if (!base || !token) redirect("/admin/setup?error=config");
  const url = new URL("/api/cron/jobs", base).toString();
  if (!url.startsWith("https://")) redirect("/admin/setup?error=config");
  let check: Response;
  try {
    check = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    redirect("/admin/setup?error=endpoint");
  }
  if (!check.ok) redirect("/admin/setup?error=endpoint");
  const existing = await queueRequest<{ id: boolean }[]>(
    "joke_scheduler_config?id=eq.true&select=id",
  );
  if (existing.length)
    await queueRequest("joke_scheduler_config?id=eq.true", "PATCH", {
      url,
      token,
    });
  else
    await queueRequest("joke_scheduler_config", "POST", {
      id: true,
      url,
      token,
    });
  redirect("/admin/setup?notice=saved");
}
