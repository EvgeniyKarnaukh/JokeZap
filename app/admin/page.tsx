import { requireAdmin } from "../../lib/queue/auth";
import { queueRequest } from "../../lib/queue/store";
import { modulesReady } from "../../lib/modules";
import { SetupNeeded } from "./SetupNeeded";
export const metadata = { title: "Admin overview" };
type Summary = {
  pageviews: number;
  visitors: number;
  sessions: number;
  published: number;
  queued: number;
  subscribers: number;
  campaigns: number;
  deliveries: Record<string, number> | null;
  sources: { source: string; medium: string; visits: number }[];
  campaign_sources: { campaign: string; visits: number }[];
  pages: { path: string; visits: number }[];
};
export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  await requireAdmin();
  if (!(await modulesReady()))
    return (
      <main className="page-width admin-page">
        <h1>Overview</h1>
        <SetupNeeded />
      </main>
    );
  const days = (await searchParams).days === "7" ? 7 : 30;
  const s = await queueRequest<Summary>("rpc/joke_dashboard", "POST", {
    p_days: days,
  });
  return (
    <main className="page-width admin-page">
      <h1>Overview</h1>
      <p>
        <a href="?days=7">Last 7 days</a> · <a href="?days=30">Last 30 days</a>
      </p>
      <div className="metrics-grid">
        {Object.entries({
          Pageviews: s.pageviews,
          Visitors: s.visitors,
          Sessions: s.sessions,
          Published: s.published,
          Queued: s.queued,
          "Active subscribers": s.subscribers,
          Campaigns: s.campaigns,
        }).map(([label, n]) => (
          <section className="admin-panel" key={label}>
            <strong>{n}</strong>
            <p>{label}</p>
          </section>
        ))}
      </div>
      <p>
        Traffic covers readers who accepted analytics. Content, subscriber and
        delivery counts are complete database totals. Visitors are estimated
        from consented browser identifiers.
      </p>
      <h2>Traffic sources</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Source</th>
            <th>Medium</th>
            <th>Pageviews</th>
          </tr>
        </thead>
        <tbody>
          {s.sources.map((row, i) => (
            <tr key={i}>
              <td>{row.source}</td>
              <td>{row.medium || "—"}</td>
              <td>{row.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>UTM campaigns</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Pageviews</th>
          </tr>
        </thead>
        <tbody>
          {s.campaign_sources.map((row) => (
            <tr key={row.campaign}>
              <td>{row.campaign}</td>
              <td>{row.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Popular pages</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Page</th>
            <th>Pageviews</th>
          </tr>
        </thead>
        <tbody>
          {s.pages.map((row) => (
            <tr key={row.path}>
              <td>{row.path}</td>
              <td>{row.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Email delivery totals</h2>
      {Object.entries(s.deliveries ?? {}).map(([status, count]) => (
        <p key={status}>
          {status}: {count}
        </p>
      ))}
      {!s.deliveries && <p>No delivery attempts yet.</p>}
      <h2>Integrations</h2>
      <p>
        Email sending:{" "}
        {process.env.RESEND_API_KEY && process.env.RESEND_FROM
          ? "configured"
          : "waiting for Resend and sender verification"}
      </p>
      <p>
        Delivery webhooks:{" "}
        {process.env.RESEND_WEBHOOK_SECRET ? "configured" : "not configured"}
      </p>
      <p>Telegram and WhatsApp: deferred until their accounts are connected.</p>
    </main>
  );
}
