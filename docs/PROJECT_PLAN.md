# JokeZap delivery plan — 7 December 2026

English first, modular architecture, future languages. No per-joke images. Domain,
email providers, Telegram and WhatsApp do not block core development.

## 1. Publication queue — deployed
- Supabase tables with `joke_` prefix, English locale and translation grouping.
- Per-joke keywords and rating aggregates; no demographic/profession columns.
- Thematic audiences are expressed through curated collections, not extra fields.
- Private admin sign-in using an approved Supabase Auth account.
- Add/edit/remove queued jokes; move up/down.
- Pause, batch count, next UTC publication time and interval.
- Atomic scheduler endpoint; protected with CRON_SECRET.
- SQL import workflow, duplicate protection, public pages read published rows only.
- Owner confirmed migration, admin login, queue creation/editing work.
- Still pending: configure the scheduler; keep publishing paused until explicitly activated.

## 2. Reader experience — this change
- Text-first infinite feed on home, all jokes, categories and search, 12 jokes per page.
- Crawlable numbered pages and ordinary next/previous links; automatic loading is progressive enhancement.
- Newest / Top rated sorting from stored scores; confidence-aware ranking comes with the voting module.
- Keyword search and direct per-joke lookups no longer read only the newest 1,000 records.
- Empty collections, unavailable database, load-more retry and duplicate protection.
- Category and collection templates, joke detail pages and search.
- Reusable components, central locale configuration; no empty language switcher.

## 3. Ratings and editorial quality
- Persisted reader votes, abuse controls, confidence-aware ranking.
- Low-rating review list with minimum vote/exposure thresholds.
- Edit/archive/restore, revision history and rating treatment per revision.

## 4. Accounts and submissions
- Small reader profile, optional avatar, preferences, public author page.
- Submit a joke to a PRIVATE review inbox; no automatic public publication.
- Owner approval and author attribution before queueing.

## 5. Analytics and SEO
- Admin visits/sources/UTM, subscriptions and delivery outcomes; no placeholder metrics.
- Define consent and retention for analytics before collecting visitor identifiers.
- Canonicals, sitemap, crawlable page links, useful topic collections.
- Search Console after domain verification; no promise of Google indexing/rank.

## 6. Subscriptions and distribution
- Channel-neutral subscriptions/preferences/unsubscribe and delivery queue.
- Email with Resend, Telegram bot, WhatsApp adapter when credentials are ready.
- Decide whether any paid tier is wanted; Stripe only if applicable.

## 7. Release
- Mobile/accessibility checks, authorization and RLS checks, scheduler retry tests.
- Production migration and backup/recovery instructions.
- Domain and sender verification; enable only tested channels.

## Confirmed workflow
We draft jokes in chat; owner chooses; assistant supplies SQL; owner executes it in
Supabase SQL Editor; entries join the admin queue. Publication follows owner settings.
No OpenAI API or PostgreSQL password is needed for this workflow.

## Decisions that can wait
Domain, provider credentials, paid tier/prices, distribution budget and final content
policy. None block modules 1–3. Initial publication is PAUSED; owner controls activation.

## Integration boundaries
`lib/queue`: publication data, authorization, validation and scheduling.
Public pages read through `lib/feed/read.ts` using public credentials and RLS.
Future ratings, analytics and delivery adapters should remain separate modules.
