import { emailReady } from "../../lib/delivery/email";
import { modulesReady } from "../../lib/modules";
import { getCategories } from "../../lib/categories";
import { subscribeEmail } from "./actions";
export const metadata = {
  title: "Email updates",
  robots: { index: false, follow: true },
};
export default async function Subscribe({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const categories = await getCategories();
  const p = await searchParams,
    ready = emailReady() && (await modulesReady());
  const notices: Record<string, string> = {
    sent: "If this address is eligible, a confirmation email has been requested. Open the newest email to confirm.",
    confirm: "Your subscription is confirmed.",
    unsubscribe: "You are unsubscribed.",
    manage: "Your preferences are saved.",
  };
  return (
    <main className="page-width admin-page">
      <h1>A little laugh in your inbox.</h1>
      <p>
        Choose daily or weekly updates and the topics you enjoy. Confirm your
        email before anything is sent.
      </p>
      {p.notice && <p role="status">{notices[p.notice] ?? "Saved."}</p>}
      {p.error && (
        <p role="alert">
          {p.error === "link"
            ? "This link is invalid or expired. Use a newer email or request a new subscription."
            : p.error === "rate"
              ? "Too many requests. Please try again later."
              : "Unable to request your subscription. Check your details or try again later."}
        </p>
      )}
      {!ready ? (
        <p>
          Email updates are not available yet. You can keep reading on the site.
        </p>
      ) : (
        <form action={subscribeEmail} className="admin-panel admin-fields">
          <label>
            Email
            <input name="email" type="email" required maxLength={254} />
          </label>
          <label>
            Frequency
            <select name="frequency" defaultValue="weekly">
              <option value="weekly">Weekly</option>
              <option value="daily">Daily</option>
            </select>
          </label>
          <fieldset>
            <legend>Topics (leave blank for all)</legend>
            {categories.map((c) => (
              <label key={c.slug} className="admin-checkbox">
                <input type="checkbox" name="categories" value={c.slug} />
                {c.name}
              </label>
            ))}
          </fieldset>
          <div className="sr-only" aria-hidden="true">
            <label>
              Leave blank
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="admin-checkbox">
            <input name="consent" type="checkbox" required />I want to receive
            JokeZap email updates. I can unsubscribe at any time.
          </label>
          <button className="button button-dark">
            Send confirmation email
          </button>
        </form>
      )}
    </main>
  );
}
