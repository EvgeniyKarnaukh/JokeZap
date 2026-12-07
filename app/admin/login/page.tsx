import Link from "next/link";
import { login } from "./actions";
export const metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const messages: Record<string, string> = {
    config: "Administrator access has not been configured yet.",
    login:
      "Sign-in failed. Check the email and password for your site user in Supabase Authentication.",
    confirmation:
      "Your email is not confirmed. Confirm this user in Supabase Authentication.",
    access:
      "Your email and password are valid, but this account is not listed in JOKEZAP_ADMIN_EMAILS for this deployment.",
    session: "A sign-in session could not be created. Please try again.",
  };
  return (
    <main className="page-width admin-page">
      <p className="eyebrow">JOKEZAP ADMIN</p>
      <h1>Sign in</h1>
      <p>
        Use your approved administrator account. Sessions last up to one hour.
      </p>
      {error && (
        <p role="alert">
          {messages[error] ?? "Unable to sign in. Please try again."}
        </p>
      )}
      <form action={login} className="admin-panel admin-fields">
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={256}
          />
        </label>
        <button className="button button-dark">Sign in</button>
      </form>
      <Link className="text-link" href="/account/reset">
        Forgot your password?
      </Link>
    </main>
  );
}
