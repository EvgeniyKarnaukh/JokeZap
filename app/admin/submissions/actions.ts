"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { uuid } from "../../../lib/security/tokens";
export async function moderateSubmission(form: FormData) {
  await requireAdmin();
  try {
    await queueRequest("rpc/joke_review_submission", "POST", {
      p_id: uuid(form.get("id")),
      p_accept: form.get("decision") === "approve",
    });
  } catch {
    redirect("/admin/submissions?error=save");
  }
  redirect("/admin/submissions?notice=saved");
}
