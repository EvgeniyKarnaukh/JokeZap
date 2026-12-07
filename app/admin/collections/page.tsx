import Link from "next/link";
import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
import { SetupNeeded } from "../SetupNeeded";
import { saveCollection } from "./actions";
export const metadata = { title: "Thematic collections" };
type Collection = {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  joke_collection_items: { joke_entries: { slug: string } }[];
};
function Fields({ c }: { c?: Collection }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <label>
        Title
        <input name="title" required maxLength={100} defaultValue={c?.title} />
      </label>
      <label>
        URL slug
        <input
          name="slug"
          required
          maxLength={100}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={c?.slug}
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          maxLength={1500}
          defaultValue={c?.description}
        />
      </label>
      <label>
        Joke slugs (one per line)
        <textarea
          name="slugs"
          rows={5}
          defaultValue={c?.joke_collection_items
            .map((i) => i.joke_entries.slug)
            .join("\n")}
        />
      </label>
      <label className="admin-checkbox">
        <input
          type="checkbox"
          name="published"
          defaultChecked={c?.status === "published"}
        />
        Publish collection (requires at least one published joke)
      </label>
      <button className="button button-dark">Save collection</button>
    </>
  );
}
export default async function CollectionsAdmin({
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
  const rows = await queueRequest<Collection[]>(
      "joke_collections?select=*,joke_collection_items(joke_entries(slug))&order=created_at.desc&limit=100",
    ),
    p = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Thematic collections</h1>
      {p.error && (
        <p role="alert">
          Not saved. Check that the slug is unique and every joke slug exists.
          Publishing needs at least one published joke.
        </p>
      )}
      {p.notice && <p role="status">Saved.</p>}
      <details className="admin-panel">
        <summary>Create a collection</summary>
        <form action={saveCollection} className="admin-fields">
          <Fields />
        </form>
      </details>
      {rows.map((c) => (
        <details className="admin-panel" key={c.id}>
          <summary>
            {c.title} · {c.status}
          </summary>
          <p>
            <Link className="text-link" href={`/collections/${c.slug}`}>
              Open collection
            </Link>
          </p>
          <form action={saveCollection} className="admin-fields">
            <Fields c={c} />
          </form>
        </details>
      ))}
    </main>
  );
}
