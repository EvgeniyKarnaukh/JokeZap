# JokeZap architecture

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Supabase (PostgreSQL and Auth), Vercel.
There is no ORM or Supabase client library: server code calls the Supabase REST and Auth endpoints with `fetch`.

## Code map

| Area | Location |
| --- | --- |
| Public pages | `app/page.tsx`, `app/joke`, `app/jokes`, `app/topics`, `app/collections`, `app/random`, `app/search`, `app/saved`, `app/authors` |
| Feed reading, filters, random and daily joke | `lib/feed`, `lib/reader` |
| Admin pages and actions | `app/admin` |
| Admin identity and privileged database access | `lib/queue/auth.ts`, `lib/queue/store.ts` |
| Accounts and suggestions | `app/account`, `app/submit`, `lib/account` |
| Votes, shares, analytics | `app/api/votes`, `app/api/shares`, `app/api/analytics` |
| Signed tokens, origin check, rate limit | `lib/security` |
| Email subscriptions and delivery worker | `app/subscribe`, `lib/subscriptions`, `lib/delivery` |
| Sitemaps, robots, share images | `lib/seo`, `app/sitemap.xml`, `app/sitemaps`, `app/robots.ts`, `app/og` |
| Schema | `supabase/migrations` |
| Tests | `tests` (Node test runner; PGlite for SQL, mock HTTP server for the app) |

## Data access

- **Public reads** use the anonymous key. Row level security exposes only published jokes and other public data.
- **Writes and private reads** use the service role key through `queueRequest()`, on the server only. Database functions for these are executable only by `service_role`.
- `joke_site_settings.schema_version` switches features on: 2 enables modules, 3 enables length and tone filters.
- Without database variables the app serves the 12 sample jokes in `lib/jokes.ts`. With them, a database failure shows an error, never samples.

## Joke lifecycle

`queued` → `published` → `archived` or `deleted` (soft), with restore to `queued`.
Editing text stores the old revision, resets votes and, for a joke returned to the public feed, moves its publication date to now.
Accepted reader suggestions become queued jokes with the slug `reader-<id>`.

## Scheduled work

- `jokezap-publish`: every minute, calls `joke_publish_due()`, which respects the pause switch, batch size and interval.
- `jokezap-cleanup`: daily at 03:15 UTC.
- `jokezap-delivery`: every five minutes, calls `/api/cron/jobs` once the worker is connected in `/admin/setup`.

`/api/cron/publish` is the older HTTP alternative to the database job.

## Rendering

`cacheComponents` is on. Pages send a static shell, then stream content from Suspense boundaries.
Database reads currently use `no-store`, so every visit queries Supabase.
Once streaming starts the HTTP status is fixed, so `proxy.ts` decides it first: one small public read returns 404 for a missing page and 503 when the database fails. Add new public routes to its matcher. `notFound()` inside a boundary is only a fallback and returns 200 with `noindex`.

## Analytics

Two systems, both only after consent: first-party events in `joke_pageviews` (kept 90 days) and Google Analytics 4.
Google Analytics loads only on `jokezap.com`, with automatic page views off; the app sends one `page_view` per path.
Google's library reads the JavaScript `arguments` object from its queue, so `gtag()` must push `arguments`, not an array.

## Configuration

Names only; values live in Vercel: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `JOKEZAP_APP_SECRET`, `JOKEZAP_ADMIN_EMAILS`, `CRON_SECRET`, and for email `RESEND_API_KEY`,
`RESEND_FROM`, `RESEND_WEBHOOK_SECRET`, optional `SUPPORT_EMAIL`.

Setup details: `docs/QUEUE_SETUP.md` and `docs/MODULES_ACTIVATION.md`. Where they disagree with the code, the code is right.
