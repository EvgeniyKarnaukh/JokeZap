import { requireAdmin } from "../../../lib/queue/auth";
import {
  getQueue,
  getPublicationSettings,
  queueConfigured,
} from "../../../lib/queue/store";
import { getCategories } from "../../../lib/categories";
import type { QueueEntry, PublicationSettings } from "../../../lib/queue/types";
import {
  saveJoke,
  moveJoke,
  removeJoke,
  saveSchedule,
  publishNow,
} from "./actions";
import { logout } from "../login/actions";

export const metadata = {
  title: "Publication queue",
  robots: { index: false, follow: false },
};
async function JokeFields({ entry }: { entry?: QueueEntry }) {
  const categories = await getCategories();
  return (
    <>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <label>
        Setup / joke text
        <textarea
          name="setup"
          defaultValue={entry?.setup}
          required
          maxLength={2000}
          rows={3}
        />
      </label>
      <label>
        Punchline (optional)
        <textarea
          name="punchline"
          defaultValue={entry?.punchline}
          maxLength={4000}
          rows={2}
        />
      </label>
      <label>
        URL slug
        <input
          name="slug"
          defaultValue={entry?.slug}
          required
          maxLength={160}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder="a-good-joke"
        />
      </label>
      <label>
        Keywords (comma-separated)
        <input
          name="keywords"
          defaultValue={entry?.keywords.join(", ")}
          maxLength={2100}
          placeholder="office, meeting, email"
        />
      </label>
      <label>
        Category
        <select
          name="category"
          defaultValue={entry?.category ?? categories[0].slug}
        >
          {categories.map((category) => (
            <option value={category.slug} key={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  let entries: QueueEntry[] = [];
  let settings: PublicationSettings | undefined;
  let unavailable = !queueConfigured();
  if (!unavailable) {
    try {
      [entries, settings] = await Promise.all([
        getQueue(),
        getPublicationSettings(),
      ]);
    } catch {
      unavailable = true;
    }
  }
  return (
    <main className="page-width admin-page">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">JOKEZAP ADMIN · ENGLISH</p>
          <h1>Publication queue</h1>
        </div>
        <form action={logout}>
          <button className="button">Sign out</button>
        </form>
      </div>
      <p>
        Review your jokes, set their order, and choose when they go live. All
        times below are UTC.
      </p>
      {params.error && (
        <p role="alert">
          The change could not be saved. Check the fields, unique slug, and
          database connection.
        </p>
      )}
      {params.notice && (
        <p role="status">
          {params.notice === "removed"
            ? "Joke removed from the queue. Its database record is retained."
            : "Changes saved."}
        </p>
      )}
      {unavailable ? (
        <section className="admin-panel">
          <h2>Connect your queue</h2>
          <p>
            Run supabase/migrations/202612070001_queue.sql in the Supabase SQL
            Editor and configure the server credentials. No database password is
            needed.
          </p>
        </section>
      ) : (
        <>
          <section className="admin-panel">
            <h2>Publication schedule</h2>
            <p>
              {settings!.paused
                ? "Publishing is paused."
                : "Publishing is enabled. A configured scheduler must call the publication endpoint."}
            </p>
            <form action={saveSchedule} className="admin-fields">
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  name="paused"
                  defaultChecked={settings!.paused}
                />{" "}
                Pause automatic publishing
              </label>
              <label>
                Jokes per batch
                <input
                  name="batch_size"
                  type="number"
                  min="1"
                  max="50"
                  required
                  defaultValue={settings!.batch_size}
                />
              </label>
              <label>
                Minutes between batches
                <input
                  name="interval_minutes"
                  type="number"
                  min="60"
                  max="10080"
                  required
                  defaultValue={settings!.interval_minutes}
                />
              </label>
              <label>
                Next publication (UTC)
                <input
                  name="next_run_at"
                  type="datetime-local"
                  required
                  defaultValue={new Date(settings!.next_run_at)
                    .toISOString()
                    .slice(0, 16)}
                />
              </label>
              <button className="button button-dark">Save schedule</button>
            </form>
          </section>
          <section className="admin-panel">
            <h2>Add a joke</h2>
            <form action={saveJoke} className="admin-fields">
              <JokeFields />
              <button className="button button-dark">Add to queue</button>
            </form>
          </section>
          <section>
            <h2>Next in line</h2>
            <p>
              Showing up to 200 queued jokes. Use SQL imports for larger
              batches.
            </p>
            {entries.length === 0 && (
              <p>
                Your queue is empty. Add a joke above or import an approved SQL
                batch.
              </p>
            )}
            <ol className="admin-queue">
              {entries.map((entry, index) => (
                <li className="admin-panel" key={entry.id}>
                  <p className="eyebrow">
                    {index + 1} · {entry.locale.toUpperCase()}
                  </p>
                  <p className="admin-joke">{entry.setup}</p>
                  <p>{entry.punchline}</p>
                  <div className="admin-controls">
                    <form action={moveJoke}>
                      <input type="hidden" name="id" value={entry.id} />
                      <button
                        name="direction"
                        value="up"
                        disabled={index === 0}
                      >
                        Move up
                      </button>
                      <button name="direction" value="down">
                        Move down
                      </button>
                    </form>
                    <form action={removeJoke}>
                      <input type="hidden" name="id" value={entry.id} />
                      <button>Remove from queue</button>
                    </form>
                  </div>
                  <form action={publishNow}>
                    <input type="hidden" name="id" value={entry.id} />
                    <button className="button">Publish this joke now</button>
                  </form>
                  <details>
                    <summary>Edit joke</summary>
                    <form action={saveJoke} className="admin-fields">
                      <JokeFields entry={entry} />
                      <button className="button button-dark">Save joke</button>
                    </form>
                  </details>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
