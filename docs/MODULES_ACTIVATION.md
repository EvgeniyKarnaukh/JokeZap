# JokeZap modules v2 — activation and operational limits

## One database update

The existing queue migration is already applied. Run only
`supabase/migrations/202612070002_modules.sql` in the same Supabase SQL Editor.
The script creates JokeZap-prefixed objects and standard optional Supabase
extensions, not AXO/MyDocs24 tables or Auth settings. It is transaction-based and
can be re-run without resetting data. New mutations are restricted to service_role;
public profiles, categories and published collections expose no email addresses.

The optional scheduler block installs pg_cron/pg_net when available. It schedules
only `jokezap-publish` (every minute), `jokezap-cleanup` (03:15 UTC daily), and
`jokezap-delivery` (every five minutes). Existing jobs are not edited. Unsupported
local environments skip installation. Check Supabase Cron for actual job status;
SQL and mocked HTTP tests do not prove hosted pg_cron/pg_net availability.

Both publication and email sending retain their existing pause settings. A new
site-settings row defaults newsletter delivery to PAUSED and auto digests OFF.
Migration itself publishes nothing and sends nothing.

## Project configuration

`JOKEZAP_APP_SECRET` and `CRON_SECRET` are generated and saved to Vercel by the
implementation task. No user secret belongs in source control or chat. Existing
Supabase variables and JOKEZAP_ADMIN_EMAILS remain in place. Redeploy after changes.

Account signup/reset emails require these exact Supabase additional redirect URLs:

- https://jokezap.vercel.app/account/confirm
- https://jokezap.vercel.app/account/reset

Keep the shared Site URL used by AXO unchanged. The shared email templates must
use the standard ConfirmationURL; review any hardcoded AXO links before enabling
these flows. Existing password login works without changing redirect settings.
Do not change the PostgreSQL password.

## Scheduled email worker

After SQL activation, open `/admin/setup` and choose Connect scheduled worker.
This probes the endpoint before saving the private credential in the database;
Supabase pg_net then calls `/api/cron/jobs` with its Bearer token. The credential
is never put in cron command text or a public table. If Vercel deployment protection
blocks external requests, connection is refused with a message. Use a publicly
reachable production domain or an authorized scheduler configuration later;
this implementation does not disable deployment protection. Database publication
scheduling does not depend on that HTTP endpoint. Admin Run due jobs now is also
available and respects both pause controls.

Configure RESEND_API_KEY and RESEND_FROM for a verified sender before email
subscription requests are enabled. Add a Resend webhook for email.delivered,
email.bounced and email.complained at `/api/webhooks/resend`, and configure
RESEND_WEBHOOK_SECRET. Subscription links use a signed ID/version, not a raw email.
Email confirmation is an explicit POST button so link scanners do not subscribe
people just by opening a URL. Newsletters include one-click and visible unsubscribe.

Sending is opt-in only. A campaign freezes its recipient set when first prepared.
Each delivery has a lease, attempt limit, stable payload and provider idempotency
key. Automatic retries stop after 23 hours to stay inside the provider's 24-hour
idempotency window. Failed older deliveries require human investigation; creating
a new campaign is a deliberate action, not an automatic resend. A sent message can
still be delivered after an opt-out if it was already in flight. Signed webhooks
are deduplicated and can arrive before provider acknowledgement. Bounces/complaints
suppress the subscriber. Empty topic selections are skipped, not sent as blank mail.
Weekly digests are Monday UTC; daily matching jokes must be newer than 24 hours.

Resend delivery was NOT tested with real recipients without sender credentials.
Telegram, WhatsApp and paid billing remain deferred by the owner; no fake buttons,
trial subscriptions or unconfigured-channel sends are introduced.

## Editorial workflow

Chat -> owner selection -> approved SQL imports -> queue -> scheduled/manual publish.
Reader submissions require login and rights confirmation, remain private, and join
the queue only after admin approval. Approval retries cannot duplicate a joke.
Profiles have a user-selected name, handle and emoji avatar. No gender, profession
or age fields. Topic collections are managed separately from the content entity.

Anonymous readers rate 1–5 using a signed browser identity; changing a score updates
one vote for the current revision. Request limits and private voting RPCs provide
basic abuse resistance, not proof that every browser is a distinct human. Clearing
cookies or using multiple networks remains an anonymity limitation. A weighted
score `(rating_sum + 35) / (vote_count + 10)` ranks jokes with a 10-vote prior at
3.5. The visible average is the actual mean. Review thresholds default to at least
10 votes, below 2.5/5, and 48 hours since publication, all configurable. Removal is
soft. Text edits retain history and start a fresh rating; old votes remain attached
to the old revision. Sharing counts unique browser/day successful native share or
clipboard copy actions, not confirmed forwarding or unique recipients.

## Analytics and SEO

Analytics is off until consent. DNT/GPC disables collection. It records allowed page
paths, UTM labels, referring domain and keyed browser/tab-session identifiers.
No raw IP is stored by these modules. Auth/admin/token pages are excluded. Dashboard
traffic metrics therefore cover consented readers only. Subscriber and content
counts are full totals. Source attribution is tab-session based. Maintenance retains
raw analytics for 90 days and unconfirmed subscriptions for 30 days. Provider and
infrastructure log retention is managed separately by those providers.

A sitemap index lists core pages and 1,000-joke shards; draft/removed jokes stay out.
Categories and collections have canonical pages. Sort variants/search remain
noindex; real numbered pages stay crawlable. Account/admin/token routes are not
indexable. No guaranteed Google ranking or unsupported star-review markup is used.
At this stage the core sitemap lists up to 1,000 collections; pagination for a
larger collection catalogue should be added before passing that scale.

## Verification

Run `pnpm test:queue`, `pnpm test:feed`, `pnpm test:modules`, `pnpm lint`, and build
with database variables set. SQL tests use isolated PostgreSQL, never production.
HTTP tests mock Auth/database/provider callbacks, including wrong-origin rejection,
rate limits, consent boundaries, signed webhook verification and cron authentication.
After applying SQL, verify an actual admin login, one vote, a revised joke, one private
submission approval, a collection and the dashboard. Test email only using the
owner's address after provider verification, before enabling public subscriptions.
