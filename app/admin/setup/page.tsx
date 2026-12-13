import { requireAdmin } from "../../../lib/queue/auth";
import { readerReady, modulesReady } from "../../../lib/modules";
import { queueRequest } from "../../../lib/queue/store";
import { SetupNeeded } from "../SetupNeeded";
import { connectScheduler } from "./actions";
export const metadata = { title: "Module activation" };
export default async function Setup({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  await requireAdmin();
  const reader = await readerReady();
  const ready = await modulesReady(),
    p = await searchParams;
  const health = ready
    ? await queueRequest<{ cron: boolean; http: boolean; configured: boolean }>(
        "rpc/joke_scheduler_health",
        "POST",
        {},
      )
    : null;
  return (
    <main className="page-width admin-page">
      <h1>Module activation</h1>
      {!ready ? (
        <SetupNeeded />
      ) : (
        <>
          <p>Database modules: ready.</p>
          <section className="admin-panel">
            <h2>Reader filters</h2>
            <p>
              {reader
                ? "Active: length and editorial tone filters."
                : "One database update is needed for length and editorial tone filters. The rest of the reader works now."}
            </p>
            <p>
              <a className="text-link" href="/admin/setup/reader-sql">
                Download JokeZap reader SQL
              </a>
            </p>
            <p>
              Run it once in the existing Supabase SQL Editor. It changes only
              JokeZap objects, preserves RLS, and removes the reported sofa joke
              test vote only when it is the sole current 4/5 vote.
            </p>
          </section>
          <p>
            Database scheduler: {health?.cron ? "installed" : "not installed"}.
            HTTP scheduler support:{" "}
            {health?.http ? "installed" : "not installed"}.
          </p>
          <p>
            Worker endpoint:{" "}
            {health?.configured ? "connected" : "not connected"}.
          </p>
          {p.error && (
            <p role="alert">
              {p.error === "endpoint"
                ? "The worker URL cannot be reached with its job credential. Vercel deployment protection may require a public domain. Database publication scheduling is independent; keep using Run due jobs now for manual checks."
                : "The worker secret or site URL is not configured."}
            </p>
          )}
          {p.notice && <p role="status">Connected.</p>}
          <form action={connectScheduler}>
            <button className="button button-dark">
              Connect scheduled worker
            </button>
          </form>
          <p>
            This connects the existing JokeZap-only cron job to the site.
            Publication and delivery remain subject to their own pause controls.
          </p>
          <h2>Account email callbacks</h2>
          <p>
            Add these addresses to Supabase Authentication → URL Configuration →
            Redirect URLs. Keep the shared AXO Site URL unchanged.
          </p>
          <code>{process.env.NEXT_PUBLIC_SITE_URL}/account/confirm</code>
          <br />
          <code>{process.env.NEXT_PUBLIC_SITE_URL}/account/reset</code>
          <h2>Email provider</h2>
          <p>
            Add RESEND_API_KEY and RESEND_FROM for a verified sender. Configure
            a Resend webhook at /api/webhooks/resend and add
            RESEND_WEBHOOK_SECRET to track delivery outcomes.
          </p>
        </>
      )}
    </main>
  );
}
