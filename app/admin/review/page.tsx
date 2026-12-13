import { reviewFilter } from "../../../lib/ratings/review";
import Link from "next/link";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { readerReady, modulesReady } from "../../../lib/modules";
import { getCategories } from "../../../lib/categories";
import type { QueueEntry } from "../../../lib/queue/types";
import { SetupNeeded } from "../SetupNeeded";
import { reviewEntry, saveReviewSettings, saveTone } from "./actions";
export const metadata = { title: "Quality review" };
export default async function Review({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; error?: string; notice?: string }>;
}) {
  await requireAdmin();
  if (!(await modulesReady()))
    return (
      <main className="page-width admin-page">
        <SetupNeeded />
      </main>
    );
  const categories = await getCategories();
  const reader = await readerReady();
  const p = await searchParams;
  const [settings] = await queueRequest<
    {
      review_min_votes: number;
      review_below: number;
      review_age_hours: number;
    }[]
  >("joke_site_settings?id=eq.true");
  const view = ["archived", "deleted", "published"].includes(p.view ?? "")
    ? p.view
    : "low";
  const filter = reviewFilter(view ?? "low", settings);
  const entries = await queueRequest<
    (QueueEntry & {
      tone?: string;
      rating: number;
      vote_count: number;
      share_count: number;
      revision: number;
    })[]
  >(`joke_entries?${filter}&order=rating.asc,vote_count.desc&limit=100`);
  return (
    <main className="page-width admin-page">
      <h1>Quality review</h1>
      <nav className="filter-links">
        {[
          ["low", "Needs review"],
          ["published", "Published"],
          ["archived", "Archived"],
          ["deleted", "Removed"],
        ].map(([value, label]) => (
          <Link className="filter-pill" href={`?view=${value}`} key={value}>
            {label}
          </Link>
        ))}
      </nav>
      {p.error && (
        <p role="alert">Change not saved. Check the fields and connection.</p>
      )}
      {p.notice && <p role="status">Saved.</p>}
      <details className="admin-panel">
        <summary>Review thresholds</summary>
        <form action={saveReviewSettings} className="admin-fields">
          <label>
            Minimum votes
            <input
              name="votes"
              type="number"
              min="1"
              max="10000"
              defaultValue={settings.review_min_votes}
            />
          </label>
          <label>
            Rating below
            <input
              name="rating"
              type="number"
              min="1"
              max="5"
              step="0.1"
              defaultValue={settings.review_below}
            />
          </label>
          <label>
            Hours since publication
            <input
              name="hours"
              type="number"
              min="0"
              max="8760"
              defaultValue={settings.review_age_hours}
            />
          </label>
          <button className="button">Save thresholds</button>
        </form>
      </details>
      {!entries.length && <p>No jokes in this list.</p>}
      {entries.map((e) => (
        <article className="admin-panel" key={e.id}>
          <p className="admin-joke">{e.setup}</p>
          <p>{e.punchline}</p>
          <p>
            {e.rating}/5 · {e.vote_count} votes · {e.share_count} shares/copies
            · revision {e.revision}
          </p>
          <form action={reviewEntry} className="admin-controls">
            <input type="hidden" name="id" value={e.id} />
            <button name="mode" value="archive">
              Archive
            </button>
            <button name="mode" value="delete">
              Remove
            </button>
            <button name="mode" value="restore">
              Return to queue
            </button>
          </form>
          {reader && (
            <form action={saveTone} className="admin-fields">
              <input type="hidden" name="id" value={e.id} />
              <label>
                Editorial tone
                <select name="tone" defaultValue={e.tone ?? "general"}>
                  <option value="general">General</option>
                  <option value="family">
                    Family friendly — reviewed for children
                  </option>
                  <option value="office">
                    Office friendly — reviewed for work
                  </option>
                  <option value="dark">Dark humour · 18+</option>
                </select>
              </label>
              <p>
                Only mark family or office friendly after checking the whole
                joke.
              </p>
              <button className="button">Save tone</button>
            </form>
          )}
          <details>
            <summary>Edit and return</summary>
            <form action={reviewEntry} className="admin-fields">
              <input type="hidden" name="id" value={e.id} />
              <input type="hidden" name="slug" value={e.slug} />
              <label>
                Joke
                <textarea
                  name="setup"
                  defaultValue={e.setup}
                  required
                  maxLength={2000}
                />
              </label>
              <label>
                Punchline
                <textarea
                  name="punchline"
                  defaultValue={e.punchline}
                  maxLength={4000}
                />
              </label>
              <label>
                Keywords
                <input name="keywords" defaultValue={e.keywords.join(", ")} />
              </label>
              <label>
                Category
                <select name="category" defaultValue={e.category}>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Return to
                <select name="return">
                  <option value="queued">Queue</option>
                  <option value="published">Public feed now</option>
                </select>
              </label>
              <p>
                Changing the joke text saves the old revision and starts a fresh
                rating.
              </p>
              <button name="mode" value="edit" className="button button-dark">
                Save revision
              </button>
            </form>
          </details>
        </article>
      ))}
      <p>
        Showing up to 100 jokes. Nothing is deleted permanently by these
        controls.
      </p>
    </main>
  );
}
