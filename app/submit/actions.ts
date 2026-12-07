"use server";
import { getCategories } from "../../lib/categories";
import { redirect } from "next/navigation";
import { requireMember, ensureProfile } from "../../lib/account/auth";
import { entryInput } from "../../lib/queue/validation";
import { queueRequest } from "../../lib/queue/store";
import { rateLimit } from "../../lib/security/request";
export async function suggestJoke(form: FormData) {
  const user = await requireMember();
  await ensureProfile(user);
  if (form.get("website") || form.get("rights") !== "on")
    redirect("/submit?error=fields");
  try {
    const check = new FormData();
    for (const name of ["setup", "punchline", "category", "keywords"])
      check.set(name, String(form.get(name) ?? ""));
    check.set("slug", "reader-submission");
    const input = entryInput(check, await getCategories());
    if (input.setup.length < 8) throw new Error();
    if (!(await rateLimit("submission", 5, 3600)))
      redirect("/submit?error=rate");
    const count = await queueRequest<{ id: string }[]>(
      `joke_submissions?author_id=eq.${user.id}&created_at=gte.${encodeURIComponent(new Date(Date.now() - 86400000).toISOString())}&select=id&limit=3`,
    );
    if (count.length >= 3) redirect("/submit?error=rate");
    await queueRequest("rpc/joke_submit", "POST", {
      p_author: user.id,
      p_setup: input.setup,
      p_punchline: input.punchline,
      p_category: input.category,
      p_keywords: input.keywords,
    });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("NEXT_REDIRECT")) throw e;
    redirect("/submit?error=fields");
  }
  redirect("/account?notice=submitted");
}
