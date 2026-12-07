import { subscriptionAction } from "../actions";
import { parseSubscriptionToken } from "../../../lib/subscriptions/tokens";
import { queueRequest } from "../../../lib/queue/store";
import { getCategories } from "../../../lib/categories";
export const metadata = {
  title: "Email preferences",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Manage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const categories = await getCategories();
  const token = (await searchParams).token ?? "",
    payload = parseSubscriptionToken(token, "manage");
  const rows = payload
    ? await queueRequest<{ frequency: string; categories: string[] }[]>(
        `joke_subscribers?id=eq.${payload.id}&token_version=eq.${payload.version}&status=eq.active&select=frequency,categories`,
      )
    : [];
  const s = rows[0];
  return (
    <main className="page-width admin-page">
      <h1>Email preferences</h1>
      {s ? (
        <form action={subscriptionAction} className="admin-fields admin-panel">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="action" value="manage" />
          <label>
            Frequency
            <select name="frequency" defaultValue={s.frequency}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </label>
          <fieldset>
            <legend>Topics (leave blank for all)</legend>
            {categories.map((c) => (
              <label className="admin-checkbox" key={c.slug}>
                <input
                  type="checkbox"
                  name="categories"
                  value={c.slug}
                  defaultChecked={s.categories.includes(c.slug)}
                />
                {c.name}
              </label>
            ))}
          </fieldset>
          <button className="button button-dark">Save preferences</button>
        </form>
      ) : (
        <p>
          This link is invalid, expired or no longer active. Use a recent
          newsletter.
        </p>
      )}
    </main>
  );
}
