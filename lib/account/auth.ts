import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queueRequest } from "../queue/store";
export const memberCookie = "jokezap_member_session";
export type Member = {
  id: string;
  email: string;
  email_confirmed_at?: string;
  user_metadata?: { display_name?: string };
};
export type Profile = {
  id: string;
  handle: string;
  display_name: string;
  avatar: string;
};
export async function identity(token: string): Promise<Member | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !token) return null;
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  const user = (await response.json()) as Member;
  return user.id && user.email_confirmed_at ? user : null;
}
export async function member() {
  try {
    return await identity((await cookies()).get(memberCookie)?.value ?? "");
  } catch {
    return null;
  }
}
export async function requireMember() {
  const user = await member();
  if (!user) redirect("/account/login");
  return user;
}
export async function saveMemberSession(token: string, expires = 3600) {
  (await cookies()).set(memberCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.min(expires, 3600),
  });
}
export async function ensureProfile(user: Member): Promise<Profile> {
  const rows = await queueRequest<Profile[]>(`joke_profiles?id=eq.${user.id}`);
  if (rows[0]) return rows[0];
  const profile = {
    id: user.id,
    handle: `reader-${user.id.slice(0, 20)}`,
    display_name: "Reader",
    avatar: "🙂",
  };
  await queueRequest("joke_profiles?on_conflict=id", "POST", profile).catch(
    () => undefined,
  );
  return (await queueRequest<Profile[]>(`joke_profiles?id=eq.${user.id}`))[0];
}
