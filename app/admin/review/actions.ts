"use server";
import { getCategories } from "../../../lib/categories";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { entryInput, entryId } from "../../../lib/queue/validation";
export async function reviewEntry(form: FormData) {
  await requireAdmin();
  try {
    const id = entryId(form),
      mode = String(form.get("mode"));
    if (mode === "archive" || mode === "delete" || mode === "restore")
      await queueRequest(`joke_entries?id=eq.${id}`, "PATCH", {
        status:
          mode === "archive"
            ? "archived"
            : mode === "delete"
              ? "deleted"
              : "queued",
      });
    else if (mode === "edit") {
      const input = entryInput(form, await getCategories());
      await queueRequest("rpc/joke_edit_entry", "POST", {
        p_id: id,
        p_setup: input.setup,
        p_punchline: input.punchline,
        p_category: input.category,
        p_keywords: input.keywords,
        p_status: form.get("return") === "published" ? "published" : "queued",
      });
    } else throw new Error();
  } catch {
    redirect("/admin/review?error=save");
  }
  revalidatePath("/", "layout");
  redirect("/admin/review?notice=saved");
}
export async function saveReviewSettings(form: FormData) {
  await requireAdmin();
  const review_min_votes = Number(form.get("votes")),
    review_below = Number(form.get("rating")),
    review_age_hours = Number(form.get("hours"));
  if (
    !Number.isInteger(review_min_votes) ||
    review_min_votes < 1 ||
    review_min_votes > 10000 ||
    !Number.isFinite(review_below) ||
    review_below < 1 ||
    review_below > 5 ||
    !Number.isInteger(review_age_hours) ||
    review_age_hours < 0 ||
    review_age_hours > 8760
  )
    redirect("/admin/review?error=settings");
  await queueRequest("joke_site_settings?id=eq.true", "PATCH", {
    review_min_votes,
    review_below,
    review_age_hours,
  });
  redirect("/admin/review?notice=saved");
}

export async function saveTone(form: FormData) {
  await requireAdmin();
  const tone = String(form.get("tone"));
  if (!["general", "family", "office", "dark"].includes(tone))
    redirect("/admin/review?error=tone");
  try {
    await queueRequest(`joke_entries?id=eq.${entryId(form)}`, "PATCH", {
      tone,
    });
  } catch {
    redirect("/admin/review?error=tone");
  }
  revalidatePath("/", "layout");
  redirect("/admin/review?view=published&notice=saved");
}
