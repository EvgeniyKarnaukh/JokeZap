"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { uuid } from "../../../lib/security/tokens";
export async function saveCollection(form: FormData) {
  await requireAdmin();
  try {
    const slug = String(form.get("slug") ?? "").trim(),
      title = String(form.get("title") ?? "").trim(),
      description = String(form.get("description") ?? "").trim();
    const slugs = [
      ...new Set(
        String(form.get("slugs") ?? "")
          .split(/[\s,]+/)
          .filter(Boolean),
      ),
    ];
    if (
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
      slug.length > 100 ||
      title.length < 2 ||
      title.length > 100 ||
      description.length > 1500 ||
      slugs.length > 1000 ||
      slugs.some((s) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))
    )
      throw new Error();
    const data = {
      slug,
      title,
      description,
      locale: "en",
      status: form.get("published") === "on" ? "published" : "draft",
    };
    const entries = slugs.length
      ? await queueRequest<{ id: string; slug: string; status: string }[]>(
          `joke_entries?slug=in.(${slugs.join(",")})&locale=eq.en&select=id,slug,status&limit=1000`,
        )
      : [];
    if (
      entries.length !== slugs.length ||
      (data.status === "published" &&
        !entries.some((e) => e.status === "published"))
    )
      throw new Error();
    const id = form.get("id")
      ? uuid(form.get("id"))
      : (
          await queueRequest<{ id: string }[]>("joke_collections", "POST", data)
        )[0].id;
    if (form.get("id"))
      await queueRequest(`joke_collections?id=eq.${id}`, "PATCH", data);
    await queueRequest("rpc/joke_replace_collection", "POST", {
      p_id: id,
      p_entries: slugs.map((slug) => entries.find((entry) => entry.slug === slug)!.id),
    });
  } catch {
    redirect("/admin/collections?error=save");
  }
  redirect("/admin/collections?notice=saved");
}
