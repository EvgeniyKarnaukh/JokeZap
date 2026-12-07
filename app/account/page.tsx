import Link from "next/link";
import { requireMember, ensureProfile } from "../../lib/account/auth";
import { queueRequest } from "../../lib/queue/store";
import { getCategories } from "../../lib/categories";
import { modulesReady } from "../../lib/modules";
import { signOut, saveProfile, removeProfile } from "./actions";
export const metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await requireMember();
  if (!(await modulesReady()))
    return (
      <main className="page-width admin-page">
        <h1>Account setup is in progress.</h1>
      </main>
    );
  const categories = await getCategories();
  const profile = await ensureProfile(user),
    params = await searchParams;
  const [preferences, submissions] = await Promise.all([
    queueRequest<{ categories: string[] }[]>(
      `joke_preferences?profile_id=eq.${user.id}`,
    ),
    queueRequest<
      {
        id: string;
        setup: string;
        status: string;
        entry_id: string | null;
        joke_entries: {
          slug: string;
          status: string;
          rating: number;
          vote_count: number;
        } | null;
      }[]
    >(
      `joke_submissions?author_id=eq.${user.id}&select=id,setup,status,entry_id,joke_entries(slug,status,rating,vote_count)&order=created_at.desc&limit=100`,
    ),
  ]);
  return (
    <main className="page-width admin-page">
      <div className="admin-heading">
        <h1>Your account</h1>
        <form action={signOut}>
          <button className="button">Sign out</button>
        </form>
      </div>
      <p>
        <Link className="text-link" href="/submit">
          Suggest a joke
        </Link>{" "}
        ·{" "}
        <Link className="text-link" href={`/authors/${profile.handle}`}>
          Your public profile
        </Link>
      </p>
      {params.error && (
        <p role="alert">
          Profile not saved. Check your details; that handle may already be
          taken.
        </p>
      )}
      {params.notice && <p role="status">Saved.</p>}
      <form action={saveProfile} className="admin-panel admin-fields">
        <h2>Your public profile</h2>
        <label>
          Name
          <input
            name="display_name"
            defaultValue={profile.display_name}
            required
            maxLength={60}
          />
        </label>
        <label>
          Handle
          <input
            name="handle"
            defaultValue={profile.handle}
            required
            pattern="[a-z0-9][a-z0-9-]{2,39}"
            maxLength={40}
          />
        </label>
        <label>
          Avatar
          <select name="avatar" defaultValue={profile.avatar}>
            {["🙂", "😎", "🦊", "🐼", "🐸", "🦉", "🐱", "🐶"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Your favourite topics</legend>
          {categories.map((c) => (
            <label key={c.slug} className="admin-checkbox">
              <input
                type="checkbox"
                name="categories"
                value={c.slug}
                defaultChecked={preferences[0]?.categories.includes(c.slug)}
              />
              {c.name}
            </label>
          ))}
        </fieldset>
        <p>
          Your name, handle and avatar are public. Your email stays private.
        </p>
        <button className="button button-dark">Save profile</button>
      </form>
      <h2>Your favourite topics</h2>
      <nav className="filter-links">
        {(preferences[0]?.categories ?? []).map((slug) => (
          <Link className="filter-pill" key={slug} href={`/jokes/${slug}`}>
            {categories.find((c) => c.slug === slug)?.name ?? slug}
          </Link>
        ))}
      </nav>
      <h2>Your suggestions</h2>
      {!submissions.length && <p>No suggestions yet.</p>}
      {submissions.map((s) => (
        <article className="admin-panel" key={s.id}>
          <p>{s.setup}</p>
          <p>
            {s.joke_entries?.status === "published"
              ? "Published"
              : s.status === "approved"
                ? "Approved — queued"
                : s.status === "rejected"
                  ? "Not selected"
                  : "Under review"}
          </p>
          {s.joke_entries?.status === "published" && (
            <p>
              <Link className="text-link" href={`/joke/${s.joke_entries.slug}`}>
                Read your joke
              </Link>{" "}
              · {s.joke_entries.vote_count} votes · {s.joke_entries.rating} / 5
            </p>
          )}
        </article>
      ))}
      <details className="admin-panel">
        <summary>Remove your JokeZap profile</summary>
        <p>
          This removes your profile and suggestions and removes your name from
          published jokes. It does not delete the shared Supabase login used by
          other services.
        </p>
        <form action={removeProfile}>
          <label>
            <input type="checkbox" name="confirm" value="remove" required /> I
            want to remove my JokeZap profile.
          </label>
          <button className="button">Remove profile</button>
        </form>
      </details>
    </main>
  );
}
