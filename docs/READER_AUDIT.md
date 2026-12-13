# Reader improvements — 13 December 2026

The approved nine English jokes remain the editorial collection. No bulk content, ratings or demographic attributes are fabricated.

## Implemented

- Home: deterministic daily pick (UTC day) and another-joke control. A dedicated random reader supports touch swipes, Space and Right Arrow. Typing, links, buttons and modifier keys keep their normal behaviour.
- Random selection queries the published English catalogue, rather than only the current feed page. It avoids the last 200 items in the current run, cycles when exhausted and never immediately repeats a joke when another is available.
- Search in the header across the site, debounced suggestions, keyboard-accessible suggestion links, and published recommendations after an empty result.
- Topics page with exact published counts. Empty topics are hidden from public navigation and sitemap. Administrators can still manage them. Empty topic URLs remain valid but non-indexable, so a topic can return when content is published.
- Empty Collections link hidden from navigation and sitemap; empty landing is noindex and points to topics. No empty editorial pages are generated to create search volume.
- Short titles for individual jokes; category titles do not duplicate “jokes”. English language alternatives point only to existing English pages.
- Site and joke Open Graph/Twitter cards. `/og/site` is the brand card; `/og/{slug}` renders a published joke preview using `next/og` (the bundled Vercel OG renderer). The download variant renders the complete text on a taller PNG. Unpublished jokes return 404.
- One application favicon: `app/icon.svg`, the branded lightning bolt. No template data-URI icon is defined by the app.
- Reactions 😂 / 🙂 / 😐 map to 5 / 3 / 1 on the existing rating scale. Existing numeric votes and quality thresholds remain compatible. The existing per-visitor vote update and rate limits remain in use.
- Share sheet, WhatsApp, Telegram, X, copy text/link, and PNG download. Counts measure share/copy actions; external social platforms do not report whether a message was actually sent.
- Saved jokes without an account: up to 100 slugs on the device. Saved content is fetched through the public catalogue; archived and removed text is not returned. Account sync is not claimed.
- Text links open joke pages; the small Permalink control is removed. Interactive controls remain separate links/buttons.
- Optional reveal-on-tap punchline. The full joke remains server-rendered by default; visitors choose to conceal it.
- Light, dark and system theme; visible focus, touch targets, and reduced-motion support. Card transitions and reaction animations are disabled for reduced motion.
- Newest, all-time top, top among jokes published in the last 7/30 days, and most shared sorting. Feed pagination and infinite loading preserve filters and the publication snapshot. These are publication-period rankings, not votes recorded only within that period.
- CreativeWork and BreadcrumbList structured data on individual jokes; existing related jokes remain. No unsupported “Joke” schema type or guaranteed Google rich-result claim.
- Removed the generic “Loading JokeZap…” fallback. Reader pages have local Suspense boundaries with neutral placeholders; server-rendered content and metadata are checked with a crawler user agent.
- Existing consent-based first-party analytics remains in place. No additional tracker or paid service was added.

## One Supabase update required

Run `supabase/migrations/202612130001_reader.sql` after the existing queue/modules migrations. Download it from `/admin/setup/reader-sql` while signed in. It is repeatable and modifies only JokeZap objects.

This enables:

- Database-generated word count and length groups: quick (up to 20 words), short (21–60), story (over 60).
- Editorial tone: general, family friendly, office friendly, dark humour (18+). Existing jokes default to general. Family/office suitability requires explicit human review in Quality review; it is not guessed from keywords.
- Filter controls appear only after schema version 3 is active. The rest of the site runs on the existing version 2 database.
- Removal of the reported test vote on `marketplace-sofa-heartbreak` **only** when exactly one current vote exists and it is 4/5, with matching aggregate counters. A transaction locks the same entry row as voting. If several votes exist, the query leaves them unchanged and emits a notice. A rerun after successful removal does nothing.

## Still separate decisions/work

- Domain: owner will buy one before New Year. Connect it, set `NEXT_PUBLIC_SITE_URL`, update callback allowlists and redeploy; preserve unrelated AXO auth settings. Canonicals, sitemap and share URLs use that configured origin.
- Content: continue selecting original/adapted jokes in chat and approving publication. A specific thousands-of-jokes quota is not a prerequisite built into the product. Quality and real page usefulness guide expansion.
- Languages: English only as agreed. Locale-aware records already exist; the language config is centralised. Add another locale only with native-quality editorial content and real routes, then emit reciprocal hreflang. Existing English URLs stay stable; a forced /en migration would require redirects and a separate migration plan.
- Curated occasion collections need approved content and descriptions before publication. Admin collection tools already exist. Do not auto-publish thousands of thin SEO pages.
- Email delivery requires the configured verified sender and provider credentials. Telegram distribution, WhatsApp subscriptions and push remain separate service integrations. Sharing a joke into those apps works without connecting a broadcast provider.
- Author profile links exist for moderated accepted submissions. A public author leaderboard, bookmark account sync and new distribution channels are not included in this reader change.

## Validation

Production build, TypeScript, lint, feed and module HTTP tests, reader HTTP tests (including actual PNG generation), pagination/filter model tests, and a real PostgreSQL-compatible migration test covering reruns, anonymous restrictions and ambiguous-vote preservation.
