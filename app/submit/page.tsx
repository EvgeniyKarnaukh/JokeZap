import { requireMember } from "../../lib/account/auth";
import { getCategories } from "../../lib/categories";
import { suggestJoke } from "./actions";
export const metadata = {
  title: "Suggest a joke",
  robots: { index: false, follow: true },
};
export default async function Submit({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const categories = await getCategories();
  await requireMember();
  const { error } = await searchParams;
  return (
    <main className="page-width admin-page">
      <h1>Got a good one?</h1>
      <p>
        Send your joke to our private review queue. It appears publicly only
        after approval, with a link to your author profile.
      </p>
      {error && (
        <p role="alert">
          {error === "rate"
            ? "Please wait before submitting more jokes. You can suggest up to three per day."
            : "Check your text and permission. This joke may already have been submitted."}
        </p>
      )}
      <form action={suggestJoke} className="admin-panel admin-fields">
        <label>
          Joke
          <textarea
            name="setup"
            rows={5}
            minLength={8}
            maxLength={2000}
            required
          />
        </label>
        <label>
          Punchline (optional)
          <textarea name="punchline" rows={3} maxLength={4000} />
        </label>
        <label>
          Category
          <select name="category">
            {categories.map((c) => (
              <option value={c.slug} key={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Keywords
          <input name="keywords" maxLength={2100} />
        </label>
        <div className="sr-only" aria-hidden="true">
          <label>
            Leave blank
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label className="admin-checkbox">
          <input name="rights" type="checkbox" required />I created this joke or
          have permission to submit it and allow JokeZap to publish it with my
          public author name.
        </label>
        <button className="button button-dark">Send for review</button>
      </form>
    </main>
  );
}
