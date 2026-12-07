import { subscriptionAction } from "../subscribe/actions";
import { parseSubscriptionToken } from "../../lib/subscriptions/tokens";
export const metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Unsubscribe({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = (await searchParams).token ?? "",
    valid = parseSubscriptionToken(token, "unsubscribe");
  return (
    <main className="page-width admin-page">
      <h1>Unsubscribe</h1>
      {valid ? (
        <form action={subscriptionAction}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="action" value="unsubscribe" />
          <p>
            Stop future JokeZap newsletters. A message already being sent may
            still arrive.
          </p>
          <button className="button button-dark">Unsubscribe me</button>
        </form>
      ) : (
        <p>This link is invalid. Use the link from a recent newsletter.</p>
      )}
    </main>
  );
}
