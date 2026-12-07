import Link from "next/link";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
import { SetupNeeded } from "../SetupNeeded";
import { moderateSubmission } from "./actions";
export const metadata = { title: "Reader suggestions" };
export default async function Suggestions({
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
  const rows = await queueRequest<
    {
      id: string;
      setup: string;
      punchline: string;
      category: string;
      created_at: string;
      joke_profiles: { handle: string; display_name: string };
    }[]
  >(
    "joke_submissions?status=eq.pending&select=id,setup,punchline,category,created_at,joke_profiles(handle,display_name)&order=created_at.asc&limit=100",
  );
  const params = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Reader suggestions</h1>
      <p>
        This inbox is private. Approval adds a joke to the publication queue
        with author attribution.
      </p>
      {params.error && <p role="alert">Unable to save that decision.</p>}
      {params.notice && <p role="status">Decision saved.</p>}
      {!rows.length && <p>No pending suggestions.</p>}
      {rows.map((s) => (
        <article className="admin-panel" key={s.id}>
          <p>
            <Link
              className="text-link"
              href={`/authors/${s.joke_profiles.handle}`}
            >
              {s.joke_profiles.display_name}
            </Link>{" "}
            · {s.category}
          </p>
          <p className="admin-joke">{s.setup}</p>
          <p>{s.punchline}</p>
          <form action={moderateSubmission} className="admin-controls">
            <input type="hidden" name="id" value={s.id} />
            <button name="decision" value="approve">
              Approve to queue
            </button>
            <button name="decision" value="reject">
              Not selected
            </button>
          </form>
        </article>
      ))}
    </main>
  );
}
