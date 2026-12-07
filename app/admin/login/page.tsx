import { login } from './actions';
export const metadata = { title: 'Admin sign in', robots: { index: false, follow: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="page-width admin-page">
    <p className="eyebrow">JOKEZAP ADMIN</p><h1>Sign in</h1>
    <p>Use your approved administrator account. Sessions last up to one hour.</p>
    {error && <p role="alert">{error === 'config' ? 'Administrator access has not been configured yet.' : 'Unable to sign in. Check your credentials and administrator access.'}</p>}
    <form action={login} className="admin-panel admin-fields">
      <label>Email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      <button className="button button-dark">Sign in</button>
    </form>
  </main>;
}
