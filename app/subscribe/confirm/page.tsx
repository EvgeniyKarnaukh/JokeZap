import { subscriptionAction } from "../actions";
import { parseSubscriptionToken } from "../../../lib/subscriptions/tokens";
export const metadata = {
  title: "Confirm email updates",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Confirm({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = (await searchParams).token ?? "",
    valid = parseSubscriptionToken(token, "confirm");
  return (
    <main className="page-width admin-page">
      <h1>Confirm your subscription</h1>
      {valid ? (
        <form action={subscriptionAction}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="action" value="confirm" />
          <button className="button button-dark">
            Yes, send me JokeZap updates
          </button>
        </form>
      ) : (
        <p>
          This link is invalid or expired. Request a new email from the
          subscription page.
        </p>
      )}
    </main>
  );
}
