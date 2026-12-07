# Publication queue setup

This module does not change MyDocs24/AXO tables, passwords or Auth settings.
The migration is additive and uses JokeZap-prefixed objects only. Review it before
running in the shared project. Existing user accounts can be reused for admin access.

1. Run `supabase/migrations/202612070001_queue.sql` in Supabase SQL Editor.
2. In JokeZap Vercel environment settings keep NEXT_PUBLIC_SUPABASE_URL,
   NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.
3. Set JOKEZAP_ADMIN_EMAILS to the confirmed Supabase Auth email(s), comma-separated,
   allowed to administer this site. Use an existing account or create a confirmed
   user in Supabase Authentication > Users. Do not send passwords in chat.
4. Generate a random CRON_SECRET (at least 32 bytes). Keep it server-only.
5. Redeploy. Open `/admin/login`; sign in with that Supabase user's email/password.
   Sessions expire after at most one hour. All actions re-check identity server-side.
6. Configure a scheduler to GET `/api/cron/publish` with header
   `Authorization: Bearer <CRON_SECRET>`. Choose a frequency supported by your plan;
   actual publication occurs on the first invocation at/after the UTC due time.
   No automatic scheduler is provisioned in this change, and no paid plan is assumed.
7. Add/import a joke. Check order, editing and removal. Set a due time, unpause and
   invoke the scheduler; only published rows should appear to a signed-out reader.

## Import an owner-approved batch

Use a new slug for each original joke. Re-running a batch does not duplicate it:

```sql
insert into public.joke_entries (locale, slug, setup, punchline, category, keywords)
values ('en', 'replace-with-approved-slug', 'Approved setup', 'Approved punchline',
        'technology', array['programmers'])
on conflict (locale, slug) do nothing;
```

Defaults insert into the queue, not the public feed. Preserve slug and ID on edits.
The UI currently exposes existing category slugs; category management comes later.
The queue UI shows the first 200 entries; public collection reads the newest 1,000.
Pagination/infinite scrolling is a separate planned module, not implemented here.

## Operational behavior

- Schedule starts paused; interval is 60–10,080 minutes, 1–50 jokes per batch.
- At most one batch publishes per due invocation; missed slots are not backfilled.
- A transaction lock serializes publisher retries and reorder calls.
- Removal retains a `deleted` record; nothing is permanently erased by this module.
- Public reads use RLS; drafts/settings are inaccessible through public credentials.
- With no database environment variables, existing sample content remains available.
  A configured but unavailable database returns an empty collection, not sample data.
- Every record has a locale and translation group; UI is English only today.
- Admin uses shared Supabase Auth, but its email allowlist is scoped to JokeZap.

## Validation

Run `pnpm test:queue`, `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`.
Tests use an isolated embedded PostgreSQL; they never connect to the shared project.

## Content model

Each joke is an independent entity with ID, stable slug, text, category, language,
keywords, status and timestamps. No gender, profession or age columns. Curated
collections will handle thematic groupings. `vote_count` and `rating_sum` store
aggregates; `rating` is generated from them on a 1–5 scale (zero means unrated).
The future voting module must retain individual votes and update aggregates
atomically; these counters are not manually editable in the queue. No votes or
ratings are fabricated for imported jokes.
