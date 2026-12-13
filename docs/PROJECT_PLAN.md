# JokeZap implementation status — 7 December 2026

English UI, modular architecture and language-aware content. No per-joke images,
no OpenAI API. Domain and messaging accounts are not required for core development.

| Module              | Implementation                                                                                  | Activation                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Publication queue   | Add/edit/reorder/remove, UTC schedule, pause, manual publish                                    | Existing database migration is applied; hosted cron needs modules SQL |
| Reader feed         | Text-first, incremental loading, normal numbered URLs, category/search filters                  | Deployed in prior release                                             |
| Ratings             | Persistent per-browser votes, editable scores, revision-scoped aggregates, weighted ranking     | Modules SQL                                                           |
| Editorial review    | Configurable weak-joke thresholds, archive/remove/restore and revision storage                  | Modules SQL                                                           |
| Categories          | Create/edit topics and descriptions without code changes                                        | Modules SQL                                                           |
| Collections         | Curated subsets with descriptions and their own paginated SEO pages                             | Modules SQL                                                           |
| Accounts            | Password signup/login, recovery, preferences, emoji avatar and public author page               | Modules SQL; add email callback URLs for signup/recovery              |
| Reader suggestions  | Private inbox, duplicate/rate checks, approval to queue and attribution                         | Modules SQL                                                           |
| Admin statistics    | Content/subscriber/delivery counts, consented visits, sources, UTM campaigns and pages          | Modules SQL; traffic accumulates only after consent                   |
| Email subscriptions | Double opt-in, daily/weekly/topic preferences, manage and unsubscribe links                     | Modules SQL plus verified Resend sender                               |
| Campaign delivery   | Draft/schedule/cancel, lease-based worker, idempotency, signed delivery webhooks                | Resend credentials and reachable scheduled worker                     |
| Scheduler           | Database publication/cleanup jobs, optional HTTP delivery job, manual due-job run               | Apply SQL and inspect Cron; connect worker in admin setup             |
| SEO                 | Canonicals, pagination, sitemap index/shards, robots, author/collection pages, WebSite metadata | Core automatic; Search Console after domain verification              |
| Privacy/community   | Analytics consent controls, public data minimization, privacy and submission terms              | Included; operator should review public notices before launch         |
| Telegram/WhatsApp   | Deferred by owner                                                                               | Accounts/credentials required when resumed                            |
| Paid billing        | Deferred pending a paid offering decision                                                       | Stripe and agreed pricing only if wanted                              |

See MODULES_ACTIVATION.md for the single migration, configuration, test boundaries
and exact operational limits. Implementation does not mean unconfigured integrations
are live. No new joke is published and no external email is sent merely by deploying.

## Content workflow

Draft jokes in chat; owner selects; assistant prepares SQL; owner executes it;
selected entries enter the admin queue. Visitor suggestions follow private review.
New languages require translations and localized routing; no empty language menu.


## Reader audit follow-up — 13 December 2026

See [READER_AUDIT.md](READER_AUDIT.md) for implemented reader/SEO changes, validation, the single optional database activation step, and remaining domain/content/language/channel decisions. English remains the only live language. New content still requires editorial approval.
