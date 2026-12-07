"use server";
import { redirect } from "next/navigation";
import { rateLimit } from "../../../lib/security/request";
import { modulesReady } from "../../../lib/modules";
import { identity } from "../../../lib/account/auth";
export async function requestReset(form: FormData) {
  if (!(await modulesReady())) redirect("/account/reset?error=unavailable");
  const email = String(form.get("email") ?? "").trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    redirect("/account/reset?error=fields");
  if (!(await rateLimit("reset", 5, 3600)))
    redirect("/account/reset?error=rate");
  const to = new URL(
    "/account/reset",
    process.env.NEXT_PUBLIC_SITE_URL!,
  ).toString();
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(to)}`,
      {
        method: "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error();
  } catch {
    redirect("/account/reset?error=send");
  }
  redirect("/account/reset?sent=1");
}
export async function finishReset(
  _state: { error: string },
  form: FormData,
): Promise<{ error: string }> {
  const token = String(form.get("token") ?? ""),
    password = String(form.get("password") ?? "");
  if (
    !token ||
    token.length > 8192 ||
    password.length < 12 ||
    password.length > 256 ||
    password !== String(form.get("confirmation"))
  )
    return {
      error: "Use 12–256 characters and make sure both passwords match.",
    };
  try {
    const user = await identity(token);
    if (!user)
      return { error: "This link has expired. Request a new reset email." };
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`,
      {
        method: "PUT",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
        cache: "no-store",
      },
    );
    if (!response.ok)
      return {
        error:
          "Password not changed. Choose a different password that meets the account policy, or request a new email.",
      };
  } catch {
    return { error: "Unable to reach the account service." };
  }
  redirect("/account/login?notice=password-updated");
}
