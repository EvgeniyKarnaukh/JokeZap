import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
import { emailReady } from "../../../lib/delivery/email";
import { SetupNeeded } from "../SetupNeeded";
import {
  newsletterSettings,
  createCampaign,
  cancelCampaign,
  runDueJobs,
  scheduleDraft,
} from "./actions";
export const metadata = { title: "Newsletters and jobs" };
export default async function Newsletters({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  await requireAdmin();
  if (!(await modulesReady()))
    return (
      <main className="page-width admin-page">
        <SetupNeeded />
      </main>
    );
  const [settings] = await queueRequest<
    { delivery_paused: boolean; auto_digest: boolean }[]
  >("joke_site_settings?id=eq.true");
  const [campaigns, deliveries] = await Promise.all([
    queueRequest<
      { id: string; subject: string; status: string; scheduled_at: string }[]
    >("joke_campaigns?order=created_at.desc&limit=50"),
    queueRequest<
      {
        id: string;
        status: string;
        attempts: number;
        error: string | null;
        created_at: string;
      }[]
    >("joke_deliveries?order=created_at.desc&limit=100"),
  ]);
  const p = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Newsletters and jobs</h1>
      {p.error && (
        <p role="alert">
          Campaign not saved. Check the published joke slugs and UTC date.
        </p>
      )}
      {p.notice && (
        <p role="status">
          {p.notice === "jobs"
            ? "Due jobs checked. See the delivery log below."
            : "Saved."}
        </p>
      )}
      <p>
        Email provider:{" "}
        {emailReady()
          ? "configured"
          : "not configured — no emails will be sent"}
        . All times are UTC.
      </p>
      <form action={newsletterSettings} className="admin-panel admin-fields">
        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="paused"
            defaultChecked={settings.delivery_paused}
          />
          Pause newsletter sending
        </label>
        <label className="admin-checkbox">
          <input
            type="checkbox"
            name="digest"
            defaultChecked={settings.auto_digest}
          />
          Prepare automatic daily/weekly digests
        </label>
        <p>
          Weekly digests are prepared on Mondays. Daily subscribers receive only
          new jokes from the last 24 hours; empty matching selections are
          skipped.
        </p>
        <button className="button">Save delivery settings</button>
      </form>
      <details className="admin-panel">
        <summary>Create a newsletter</summary>
        <form action={createCampaign} className="admin-fields">
          <label>
            Subject
            <input name="subject" required maxLength={150} />
          </label>
          <label>
            Published joke slugs (up to 20)
            <textarea name="slugs" required rows={5} />
          </label>
          <label>
            Send at (UTC)
            <input name="scheduled_at" type="datetime-local" required />
          </label>
          <label className="admin-checkbox">
            <input name="schedule" type="checkbox" />
            Schedule this newsletter (otherwise save as draft)
          </label>
          <button className="button button-dark">Save newsletter</button>
        </form>
      </details>
      <form action={runDueJobs}>
        <button className="button">Run due jobs now</button>
        <p>This respects the publication and delivery pause settings.</p>
      </form>
      <h2>Campaigns</h2>
      {campaigns.map((c) => (
        <article className="admin-panel" key={c.id}>
          <h3>{c.subject}</h3>
          <p>
            {c.status} · {c.scheduled_at}
          </p>
          {c.status === "draft" && (
            <form action={scheduleDraft}>
              <input type="hidden" name="id" value={c.id} />
              <button className="button">Schedule draft</button>
            </form>
          )}
          <form action={cancelCampaign}>
            <input type="hidden" name="id" value={c.id} />
            <button className="button">Cancel future sends</button>
          </form>
        </article>
      ))}
      <h2>Delivery log</h2>
      <table className="admin-table">
        <thead>
          <tr>
            <th>State</th>
            <th>Attempts</th>
            <th>Created</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((d) => (
            <tr key={d.id}>
              <td>{d.status}</td>
              <td>{d.attempts}</td>
              <td>{d.created_at}</td>
              <td>{d.error ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Sent means accepted by the provider. Delivered/bounced/complained
        requires a verified webhook. Failed deliveries older than 23 hours
        require manual review and are not resent automatically.
      </p>
    </main>
  );
}
