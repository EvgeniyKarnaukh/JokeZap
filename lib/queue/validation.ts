import { categories } from "../jokes";
export function entryInput(
  form: FormData,
  allowed: { slug: string }[] = categories,
) {
  const setup = String(form.get("setup") ?? "").trim();
  const punchline = String(form.get("punchline") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim();
  const category = String(form.get("category") ?? "");
  if (
    !setup ||
    setup.length > 2000 ||
    punchline.length > 4000 ||
    slug.length > 160 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    !allowed.some((item) => item.slug === category)
  )
    throw new Error("Invalid joke fields.");
  const keywords = [
    ...new Set(
      String(form.get("keywords") ?? "")
        .split(",")
        .map((word) => word.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  if (keywords.length > 32 || keywords.some((word) => word.length > 64))
    throw new Error("Too many keywords.");
  return { setup, punchline, slug, category, keywords };
}
export function entryId(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
    throw new Error("Invalid joke ID.");
  return id;
}
export function scheduleInput(form: FormData) {
  const batch_size = Number(form.get("batch_size"));
  const interval_minutes = Number(form.get("interval_minutes"));
  const date = String(form.get("next_run_at") ?? "");
  const next = new Date(`${date}Z`);
  if (
    !Number.isInteger(batch_size) ||
    batch_size < 1 ||
    batch_size > 50 ||
    !Number.isInteger(interval_minutes) ||
    interval_minutes < 60 ||
    interval_minutes > 10080 ||
    !Number.isFinite(next.getTime())
  )
    throw new Error("Invalid publication schedule.");
  return {
    paused: form.get("paused") === "on",
    batch_size,
    interval_minutes,
    next_run_at: next.toISOString(),
  };
}
