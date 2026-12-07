"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
export async function saveCategory(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug") ?? "").trim(),
    name = String(form.get("name") ?? "").trim(),
    description = String(form.get("description") ?? "").trim(),
    mark = name.slice(0, 1).toUpperCase();
  if (
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    slug.length > 100 ||
    !name ||
    name.length > 80 ||
    description.length > 500
  )
    redirect("/admin/categories?error=fields");
  try {
    const exists = await queueRequest<{ slug: string }[]>(
      `joke_categories?slug=eq.${slug}&locale=eq.en&select=slug`,
    );
    if (exists.length)
      await queueRequest(
        `joke_categories?slug=eq.${slug}&locale=eq.en`,
        "PATCH",
        { name, description, mark },
      );
    else
      await queueRequest("joke_categories", "POST", {
        slug,
        name,
        description,
        mark,
        locale: "en",
      });
  } catch {
    redirect("/admin/categories?error=save");
  }
  redirect("/admin/categories?notice=saved");
}
