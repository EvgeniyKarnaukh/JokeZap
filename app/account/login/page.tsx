import Link from "next/link";
import { authenticate } from "../actions";
export const metadata = {
  title: "Your JokeZap account",
  robots: { index: false, follow: false },
};
export default async function AccountLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Your kind of funny.</h1>
      <p>
        Sign in to suggest jokes, follow your submissions and save your
        favourite topics.
      </p>
      {error && (
        <p role="alert">
          {error === "rate"
            ? "Too many attempts. Please wait five minutes."
            : error === "unavailable"
              ? "Accounts are not available yet. Please try again later."
              : "Unable to sign in or register. Check your email, password and email confirmation."}
        </p>
      )}
      {notice && (
        <p role="status">
          {notice === "confirm"
            ? "Check your email to confirm your account, then sign in."
            : notice === "removed"
              ? "Your JokeZap profile has been removed."
              : "You can now sign in."}
        </p>
      )}
      <form action={authenticate} className="admin-panel admin-fields">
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
            minLength={8}
            maxLength={256}
          />
        </label>
        <div className="admin-controls">
          <button className="button button-dark" name="mode" value="login">
            Sign in
          </button>
          <button className="button" name="mode" value="signup">
            Create account
          </button>
        </div>
        <p>
          By creating an account you accept our{" "}
          <Link className="text-link" href="/terms">
            terms
          </Link>{" "}
          and{" "}
          <Link className="text-link" href="/privacy">
            privacy notice
          </Link>
          .
        </p>
      </form>
      <Link className="text-link" href="/account/reset">
        Forgot your password?
      </Link>
    </main>
  );
}
