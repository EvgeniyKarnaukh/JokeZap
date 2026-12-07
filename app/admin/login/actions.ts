'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminCookie, isAllowedAdmin } from '../../../lib/queue/auth';

export async function login(form: FormData) {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !process.env.JOKEZAP_ADMIN_EMAILS) redirect('/admin/login?error=config');
  // Supabase Auth handles password validation and rate limiting.
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }), cache: 'no-store',
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => ({})) as { error_code?: string; code?: string };
    const code = String(failure.error_code ?? failure.code ?? 'unknown').slice(0, 80).replace(/[^a-zA-Z0-9_]/g, '');
    console.warn('JokeZap admin sign-in rejected', { status: response.status, code });
    redirect(failure.error_code === 'email_not_confirmed' ? '/admin/login?error=confirmation' : '/admin/login?error=login');
  }
  const session = await response.json() as { access_token?: string; expires_in: number; user?: { email?: string; email_confirmed_at?: string } };
  if (!session.access_token || !session.user?.email) {
    console.warn('JokeZap admin sign-in rejected', { code: 'missing_session' });
    redirect('/admin/login?error=session');
  }
  if (!session.user.email_confirmed_at) {
    console.warn('JokeZap admin sign-in rejected', { code: 'email_not_confirmed' });
    redirect('/admin/login?error=confirmation');
  }
  if (!isAllowedAdmin(session.user.email)) {
    console.warn('JokeZap admin sign-in rejected', { code: 'admin_not_allowed' });
    redirect('/admin/login?error=access');
  }
  (await cookies()).set(adminCookie, session.access_token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/admin',
    maxAge: Math.min(session.expires_in, 3600),
  });
  redirect('/admin/queue');
}
export async function logout() {
  (await cookies()).delete(adminCookie);
  redirect('/admin/login');
}
