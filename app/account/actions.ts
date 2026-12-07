"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  requireMember,
  saveMemberSession,
  memberCookie,
  ensureProfile,
  type Member,
} from "../../lib/account/auth";
import { queueRequest } from "../../lib/queue/store";
import { modulesReady } from "../../lib/modules";
import { rateLimit } from "../../lib/security/request";
import { getCategories } from "../../lib/categories";

export async function authenticate(form: FormData) {
  if (!(await modulesReady())) redirect("/account/login?error=unavailable");
  const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase(),
    password = String(form.get("password") ?? "");
  const mode = form.get("mode") === "signup" ? "signup" : "login";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 256
  )
    redirect("/account/login?error=credentials");
  if (!(await rateLimit("member-auth", 10, 300)))
    redirect("/account/login?error=rate");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const callback = new URL(
    "/account/confirm",
    process.env.NEXT_PUBLIC_SITE_URL!,
  ).toString();
  let response: Response;
  try {
    response = await fetch(
      `${url}/auth/v1/${mode === "signup" ? `signup?redirect_to=${encodeURIComponent(callback)}` : "token?grant_type=password"}`,
      {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      },
    );
  } catch {
    redirect("/account/login?error=unavailable");
  }
  if (!response.ok) redirect("/account/login?error=credentials");
  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    user?: Member;
  };
  if (data.access_token && data.user?.email_confirmed_at) {
    await saveMemberSession(data.access_token, data.expires_in);
    await ensureProfile(data.user);
    redirect("/account");
  }
  redirect("/account/login?notice=confirm");
}
export async function signOut() {
  (await cookies()).delete(memberCookie);
  redirect("/");
}
export async function saveProfile(form: FormData) {
  const user = await requireMember();
  await ensureProfile(user);
  const display_name = String(form.get("display_name") ?? "").trim(),
    handle = String(form.get("handle") ?? "")
      .trim()
      .toLowerCase(),
    avatar = String(form.get("avatar") ?? "🙂");
  if (
    !display_name ||
    display_name.length > 60 ||
    !/^[a-z0-9][a-z0-9-]{2,39}$/.test(handle) ||
    !["🙂", "😎", "🦊", "🐼", "🐸", "🦉", "🐱", "🐶"].includes(avatar)
  )
    redirect("/account?error=profile");
  const categories = await getCategories();
  const choices = form
    .getAll("categories")
    .map(String)
    .filter((slug) => categories.some((c) => c.slug === slug));
  try {
    await queueRequest(`joke_profiles?id=eq.${user.id}`, "PATCH", {
      display_name,
      handle,
      avatar,
    });
    const existing = await queueRequest<{ profile_id: string }[]>(
      `joke_preferences?profile_id=eq.${user.id}`,
    );
    if (existing.length)
      await queueRequest(`joke_preferences?profile_id=eq.${user.id}`, "PATCH", {
        categories: choices,
      });
    else
      await queueRequest("joke_preferences", "POST", {
        profile_id: user.id,
        categories: choices,
      });
  } catch {
    redirect("/account?error=profile");
  }
  redirect("/account?notice=saved");
}
export async function removeProfile(form: FormData) {
  const user = await requireMember();
  if (form.get("confirm") !== "remove") redirect("/account");
  await queueRequest(`joke_profiles?id=eq.${user.id}`, "DELETE");
  await queueRequest(
    `joke_subscribers?email=eq.${encodeURIComponent(user.email.toLowerCase())}`,
    "PATCH",
    { status: "unsubscribed" },
  );
  (await cookies()).delete(memberCookie);
  redirect("/account/login?notice=removed");
}
