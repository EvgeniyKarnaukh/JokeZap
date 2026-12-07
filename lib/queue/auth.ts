import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const adminCookie = 'jokezap_admin_session';
export function isAllowedAdmin(email: string) {
  return (process.env.JOKEZAP_ADMIN_EMAILS ?? '').split(',').some(value => value.trim().toLowerCase() === email.toLowerCase());
}
export async function requireAdmin() {
  const token = (await cookies()).get(adminCookie)?.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) redirect('/admin/login');
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${token}` }, cache: 'no-store',
  });
  if (!response.ok) redirect('/admin/login');
  const user = await response.json() as { email?: string; email_confirmed_at?: string };
  if (!user.email || !user.email_confirmed_at || !isAllowedAdmin(user.email)) redirect('/admin/login');
  return user.email;
}
