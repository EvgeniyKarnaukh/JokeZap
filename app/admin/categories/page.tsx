import { requireAdmin } from "../../../lib/queue/auth";
import { getCategories } from "../../../lib/categories";
import { modulesReady } from "../../../lib/modules";
import { SetupNeeded } from "../SetupNeeded";
import { saveCategory } from "./actions";
export const metadata = { title: "Categories" };
export default async function CategoryAdmin({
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
  const categories = await getCategories(),
    p = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Categories</h1>
      <p>
        Create a topic once; its page, filters and editor options update
        automatically. Keep published slugs stable.
      </p>
      {p.error && <p role="alert">Check the fields and connection.</p>}
      {p.notice && <p role="status">Saved.</p>}
      <form action={saveCategory} className="admin-panel admin-fields">
        <label>
          Slug
          <input
            name="slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={100}
          />
        </label>
        <label>
          Name
          <input name="name" required maxLength={80} />
        </label>
        <label>
          Description
          <textarea name="description" maxLength={500} />
        </label>
        <button className="button">Create category</button>
      </form>
      {categories.map((c) => (
        <details className="admin-panel" key={c.slug}>
          <summary>{c.name}</summary>
          <form action={saveCategory} className="admin-fields">
            <input name="slug" type="hidden" value={c.slug} />
            <label>
              Name
              <input
                name="name"
                required
                maxLength={80}
                defaultValue={c.name}
              />
            </label>
            <label>
              Description
              <textarea
                name="description"
                maxLength={500}
                defaultValue={c.description}
              />
            </label>
            <button className="button">Save</button>
          </form>
        </details>
      ))}
    </main>
  );
}
