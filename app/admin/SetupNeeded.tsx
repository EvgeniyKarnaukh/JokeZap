export function SetupNeeded() {
  return (
    <section className="admin-panel">
      <h2>Activate the new modules</h2>
      <p>
        Run the prepared modules SQL in Supabase SQL Editor. Your existing queue
        continues to work.
      </p>
      <a
        className="text-link"
        href="https://github.com/EvgeniyKarnaukh/JokeZap/blob/codex/full-modules-20261207/supabase/migrations/202612070002_modules.sql"
      >
        Open the modules SQL
      </a>
    </section>
  );
}
