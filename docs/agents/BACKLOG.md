# JokeZap backlog

The single list of work. Claude maintains it; Codex reads it and does not change statuses.
Rules: `AGENTS.md`. Order and release stages: `docs/ROADMAP.md`.

**Next task for Codex: JZ-001.**

Statuses: `TODO` (planned), `READY` (may start), `IN PROGRESS`, `IN REVIEW`, `CHANGES REQUESTED`, `DONE` (accepted and merged), `BLOCKED` (reason stated).
Priorities: `P0` blocks the release or other work, `P1` needed for the release, `P2` valuable but can follow.

| ID | Task | Priority | Status | Depends on |
| --- | --- | --- | --- | --- |
| JZ-001 | Automatic checks on every pull request | P0 | READY | None |
| JZ-002 | Show a joke on the first screen | P0 | TODO | JZ-001 |
| JZ-003 | Correct 404 status and friendly error pages | P1 | TODO | JZ-001 |
| JZ-004 | Editable joke titles and addresses | P1 | TODO | JZ-001 |
| JZ-005 | Stable daily joke and no surprise dark jokes | P1 | TODO | JZ-001 |
| JZ-006 | Find and manage any joke in the admin | P1 | TODO | JZ-001, JZ-004 |
| JZ-007 | Import approved jokes without SQL | P1 | TODO | JZ-004, JZ-006 |
| JZ-008 | Small corrections keep votes and date | P1 | TODO | JZ-001, JZ-004 |
| JZ-009 | Keep readers and the administrator signed in | P2 | TODO | JZ-001 |
| JZ-010 | Trustworthy analytics | P1 | TODO | JZ-001 |
| JZ-011 | Consistent search engine signals | P1 | TODO | JZ-003 |
| JZ-012 | Standard security headers | P1 | TODO | JZ-001; coordinate with JZ-010 |
| JZ-013 | Repeatable production check | P0 | TODO | JZ-003 |
| JZ-014 | Email subscriptions: final checks and activation | P2 | BLOCKED | Founder decision and setup |
| JZ-015 | Faster pages with fewer database calls | P1 | TODO | JZ-003, JZ-005 |
| JZ-016 | Better search | P2 | TODO | JZ-004; real search data is helpful first |
| JZ-017 | Public voting on new jokes | P1 | TODO | JZ-004, JZ-006 |

Jokes come from readers and from us, and readers' votes pick the best (JZ-017). How we write and compare our own jokes is handled outside this backlog.
The founder wants three jokes a day. Turn this on in the existing schedule (one joke every 480 minutes) once enough approved jokes are queued; about 60 is suggested.
Categories may be added when approved jokes need them.

Not planned yet: moving jokes to the main feed automatically by votes, which waits for enough real votes, and a publication date for a single joke, which waits for evidence that the shared schedule is not enough.

## JZ-001: Automatic checks on every pull request

**Priority:** P0 · **Status:** READY

**Goal:** Make every later review start from a verified, green branch.

**Functionality**

- Add a GitHub Actions workflow that runs on pull requests and on pushes to `main`: install with the frozen lockfile, lint, type check, build, then all four test scripts.
- Use the pnpm version from `packageManager`, the same major Node version as production on Vercel (26 on 1 January 2027), and a dependency cache. Give the workflow read-only permissions and cancel superseded runs.
- Fix the one lint error on `main`, in `app/components/AnalyticsConsent.tsx`. Keep pushing the `arguments` object, which Google's library needs; use a one-line lint exception with a comment saying why. Do not switch to rest parameters.
- Add `typecheck`, `test` (all four suites) and `check` (everything, in order) scripts to `package.json`, and use them in the workflow.

**Boundaries:** Workflow file, `package.json` scripts, and the one line in `AnalyticsConsent.tsx`. No dependency upgrades, no other refactoring. The workflow uses no secrets and never contacts a hosted service other than package downloads.

**Dependencies:** None. If the Codex account may not push workflow files, report it as the blocker and include the file in the report.

**Acceptance criteria**

- [ ] The workflow is green on the task's own pull request.
- [ ] `pnpm check` passes on a clean clone with no environment variables.
- [ ] A deliberate lint error, type error and failing test each make the check fail (show this locally; do not leave them in the branch).
- [ ] The compiled Analytics code still pushes `arguments`.
- [ ] The report gives the exact check name, so the founder can require it on `main`.

**Testing:** Run `pnpm check` from a clean install. Record the run time of each step.

## JZ-002: Show a joke on the first screen

**Priority:** P0 · **Status:** TODO

**Goal:** A first-time phone visitor reads a joke without scrolling or closing anything.

**Functionality**

- On the home page, put the daily joke directly under the header and shrink or move the large heading and introduction. Keep one `h1`.
- On phones, make the header compact; search may collapse behind a button.
- Make the consent request a slim bar that does not cover the joke. Accept and decline stay equally easy, and nothing is collected before a choice.
- Put rating, sharing and “Another joke” within easy thumb reach, with touch targets of at least 44 px.

**Boundaries:** Home page, header, consent panel and their styles. No change to consent logic, analytics events, feed queries or URLs.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] At 360x640 and 390x664, on a first visit, a joke of up to 20 words is fully visible, punchline included, with the consent bar showing.
- [ ] A longer joke shows at least its first three lines.
- [ ] The joke page `/joke/[slug]` meets the same two conditions.
- [ ] No horizontal scrolling at 320 px. Keyboard focus stays visible in both themes.
- [ ] Client JavaScript on the home page does not grow.

**Testing:** A browser check of element positions at both sizes with empty storage, plus before and after screenshots in both themes.

## JZ-003: Correct 404 status and friendly error pages

**Priority:** P1 · **Status:** TODO

**Goal:** Missing pages tell readers and search engines the truth.

**Functionality**

- Unknown, queued, archived and deleted jokes return HTTP 404. So do unknown categories, collections and authors, and page numbers past the end. Today they return 200 with `noindex`.
- Add a not-found page in the site's style that offers a joke and links to topics and search.
- Add an error page for unexpected failures, with a retry control.
- Decide the status before streaming starts. Read `loading.md` (Status codes) and `not-found.md` in the bundled Next.js docs first, and explain the chosen approach in the report.

**Boundaries:** Routing and error pages. No visual redesign of other pages. A database failure must stay an error, not become a 404.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] Each case listed above returns 404 over HTTP; valid pages return 200.
- [ ] A simulated database failure does not return 404.
- [ ] The extra work per request is at most one small database read, and it is shared with the page where possible.

**Testing:** HTTP status tests for every case, including the database failure.

## JZ-004: Editable joke titles and addresses

**Priority:** P1 · **Status:** TODO

**Goal:** Every joke has a readable title and address that the administrator controls.

**Functionality**

- Add an optional `title` to `joke_entries`. Move the nine titles hard-coded in `lib/reader/presentation.ts` into the migration, then remove them from code.
- Add the title field to the add, edit and review forms.
- Let the administrator change the address of a joke that has never been published. Today the form shows the field but silently ignores the change.
- When accepting a reader suggestion, ask for a title and address. Today it becomes `reader-<id>`, and that id appears as the page title.
- Lock the address after first publication.

**Boundaries:** One new migration, the joke forms and title display. No redirects system: published addresses do not change.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] A title set in the admin appears on the page, in metadata, structured data and the share image.
- [ ] A queued joke's address can be changed; a duplicate shows a clear message; a published joke's address cannot be changed, including by a forged form.
- [ ] An accepted suggestion never publishes with an id as its title or address.
- [ ] The migration reruns safely and keeps votes, dates and revisions.
- [ ] The site works before the migration is applied.

**Testing:** PGlite first run and rerun; function tests for address rules; HTTP test for metadata.

## JZ-005: Stable daily joke and no surprise dark jokes

**Priority:** P1 · **Status:** TODO

**Goal:** The daily joke is the same for everyone all day, and 18+ jokes appear only by choice.

**Functionality**

- Choose the daily joke so that publishing during the day does not change it. Today the pick depends on the current number of published jokes.
- Avoid repeating a daily joke until the suitable ones have been used.
- Exclude jokes marked `dark` from the daily joke, and from random and “Another joke” by default.
- Keep dark jokes reachable through the tone filter and clearly labelled.

**Boundaries:** Daily and random selection. Prefer no new table; justify one in the report if needed. No automatic tone guessing.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] Publishing or archiving a different joke mid-day does not change the daily joke.
- [ ] If today's joke is itself removed, a replacement appears without an error.
- [ ] With a mix of tones, the daily and default random joke are never dark.
- [ ] Random still avoids recently seen jokes and handles an empty or one-joke catalogue.

**Testing:** Tests with a controlled clock across a UTC day change, and with changing catalogues.

## JZ-006: Find and manage any joke in the admin

**Priority:** P1 · **Status:** TODO

**Goal:** The administrator can reach every joke, however large the collection.

**Functionality**

- One list of all jokes with search by text or address, filters by status, category and tone, sorting by date, rating and votes, and pagination. Today the queue stops at 200 and review lists stop at 100.
- Edit, tone, archive, restore, publish and queue actions from that list.
- Set the tone when adding a joke.
- Show clearly which action failed and why.

**Boundaries:** Admin pages and their queries. Reuse existing actions and functions. No change to public pages.

**Dependencies:** JZ-001, JZ-004

**Acceptance criteria**

- [ ] With 500 test jokes, any one can be found by text and edited within three actions.
- [ ] Every joke is reachable through pagination in every status.
- [ ] A signed-out or non-admin visitor can neither load the page nor call its actions.

**Testing:** HTTP tests for filters, pagination and access, using at least 500 mock jokes.

## JZ-007: Import approved jokes without SQL

**Priority:** P1 · **Status:** TODO

**Goal:** The founder can add an approved batch in minutes.

**Functionality**

- Accept pasted or uploaded CSV with setup, punchline, category, title, address, keywords and tone.
- Show a preview that marks invalid rows, exact duplicates and close duplicates of existing jokes before anything is saved.
- Save approved rows to the queue, never straight to the main feed. Once JZ-017 exists, the administrator can choose its “New jokes” section instead.
- Accept stories of several paragraphs as well as one-liners, and keep their line breaks.

**Boundaries:** Admin only. No AI calls and no scoring.

**Dependencies:** JZ-004, JZ-006

**Acceptance criteria**

- [ ] A batch of 120 valid rows imports in one step and appears in the queue in order.
- [ ] Repeating the import creates no duplicates.
- [ ] One bad row is reported by number and does not corrupt the others.
- [ ] Nothing reaches the main feed through the import, and nothing becomes public unless the administrator chose “New jokes”.

**Testing:** Parser tests (quotes, line breaks, Unicode, oversized input), duplicate tests and an access test.

## JZ-008: Small corrections keep votes and date

**Priority:** P1 · **Status:** TODO

**Goal:** Fixing a typo does not erase a joke's rating or push it to the top of the feed.

**Functionality**

- Offer two kinds of edit on a published joke: “small correction” keeps votes, date and revision; “new version” keeps today's behaviour.
- Record both kinds in the edit history.
- Explain the difference next to the choice.

**Boundaries:** Edit function and admin forms. A new migration replaces the function; the applied one is not edited.

**Dependencies:** JZ-001, JZ-004

**Acceptance criteria**

- [ ] A small correction leaves votes, rating, revision and publication date unchanged and stores the previous text.
- [ ] A new version behaves as today.
- [ ] Two edits at the same moment do not lose history.

**Testing:** PGlite tests for both paths and a migration rerun.

## JZ-009: Keep readers and the administrator signed in

**Priority:** P2 · **Status:** TODO

**Goal:** Nobody is signed out in the middle of work after an hour.

**Functionality**

- Renew sessions with the Supabase refresh token, stored in a secure, HTTP-only cookie.
- Recheck the admin address list on every request, as today.
- Sign-out ends the session at Supabase for this site's session only.
- Keep text typed in an admin form if the session has expired.

**Boundaries:** Session code only. No change to shared Auth settings. Admin and reader sessions stay separate.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] A session continues past the access token's expiry.
- [ ] A revoked or reused refresh token leads to a clean sign-in page.
- [ ] Removing an address from the admin list blocks the next request.
- [ ] Tokens never reach client code or logs.

**Testing:** Mock Auth tests for renewal, parallel requests, revocation and sign-out.

## JZ-010: Trustworthy analytics

**Priority:** P1 · **Status:** TODO

**Goal:** The founder can see which campaigns and pages bring readers.

**Functionality**

- Send campaign labels (`utm_*`) to Google Analytics. They are removed today, so campaigns cannot be measured there. Send no other query values.
- Send the real page title instead of “JokeZap” for every page.
- Keep exactly one page view per page, including back and forward navigation.
- When consent is withdrawn, remove the Google Analytics cookies set for this site.
- Update the privacy notice to match.

**Boundaries:** `AnalyticsConsent.tsx` and the privacy page. No tag manager, advertising features or new events.

**Dependencies:** JZ-001

**Acceptance criteria**

- [ ] Before consent, and with Do Not Track or Global Privacy Control, no request goes to Google.
- [ ] After consent, a landing page with campaign labels sends one page view carrying them.
- [ ] Three in-site navigations send three page views with three titles.
- [ ] Search text and tokens never appear in any event.
- [ ] Withdrawing consent stops events and removes the cookies.

**Testing:** A browser test with Google requests intercepted. Claude then checks production in the Analytics real-time view.

## JZ-011: Consistent search engine signals

**Priority:** P1 · **Status:** TODO

**Goal:** Search engines see one address for each page.

**Functionality**

- Remove `/jokes` from the sitemap, since its canonical address is the home page, and point internal links to the canonical address.
- Add real last-modified dates to joke entries in the sitemap.
- Redirect `jokezap.vercel.app` pages to `jokezap.com` permanently. Leave preview deployments, API and webhook addresses alone.
- Cap nothing silently: split the sitemap correctly past 1,000 collections.
- Document the Search Console steps.

**Boundaries:** Sitemaps, canonical links and the host redirect. No new landing pages.

**Dependencies:** JZ-003

**Acceptance criteria**

- [ ] Every sitemap address returns 200, is indexable and is its own canonical.
- [ ] Unpublished jokes never appear.
- [ ] The old host redirects to the same path and query with 308; previews still work.

**Testing:** An automated crawl of the sitemap against the built app; host tests for production, preview and old addresses.

## JZ-012: Standard security headers

**Priority:** P1 · **Status:** TODO

**Goal:** Use the browser's built-in protections.

**Functionality**

- Add a content security policy, framing protection, content type protection, a referrer policy and a permissions policy. Remove the `X-Powered-By` header.
- Allow only what the site uses, including Google Analytics after consent.
- Start the content policy in report-only mode if it cannot be enforced safely with the current rendering, and say what is missing.

**Boundaries:** Headers only. Do not make every page dynamic just to support the policy.

**Dependencies:** JZ-001; coordinate with JZ-010

**Acceptance criteria**

- [ ] Headers are present on pages, the admin and API responses.
- [ ] Home, joke, search, admin sign-in, sharing and consented analytics work with no policy errors in the browser console.
- [ ] The site cannot be framed by another origin.

**Testing:** HTTP header tests and a browser pass over the listed pages.

## JZ-013: Repeatable production check

**Priority:** P0 · **Status:** TODO

**Goal:** Know within minutes whether the live site works.

**Functionality**

- A read-only script that takes a site address and checks main pages, status codes, canonical links, the sitemap, share images, search, random and that private pages stay private.
- Keep requests few and spaced out. Vercel may answer automated traffic with a security challenge (403 and `x-vercel-mitigated: challenge`); report that as “not checked”, never as a site failure, and never try to get around it.
- A short manual checklist for actions that change data: vote, suggestion, scheduled publish, archive and restore, sign-up and reset.
- Rollback and backup steps.

**Boundaries:** A script and a document. The script changes nothing and needs no credentials.

**Dependencies:** JZ-003. Running the manual part needs the founder's admin access.

**Acceptance criteria**

- [ ] The script passes against a healthy build and fails with a clear message for a missing page, wrong canonical or broken image.
- [ ] Each manual step says what to do, what to expect and how to undo it.
- [ ] Results can be pasted straight into a release record.

**Testing:** Run against a local build and one deliberately broken response of each kind.

## JZ-014: Email subscriptions: final checks and activation

**Priority:** P2 · **Status:** BLOCKED

**Goal:** Turn on joke emails only when they are proven reliable.

**Functionality**

- Verify sign-up, confirmation, preferences, unsubscribe, digest and delivery tracking end to end with the founder's own address.
- Hide the subscription entry points while email is not configured.
- Show the provider's sending limit in the admin and never exceed it silently.

**Boundaries:** Existing email modules. No new provider. Sending stays paused until the founder turns it on.

**Dependencies:** Founder: approve email for the release, verify a JokeZap sending domain, and add the provider settings.

**Acceptance criteria**

- [ ] A test subscriber confirms, receives one digest and can unsubscribe in one click.
- [ ] Delivery, bounce and complaint events are recorded.
- [ ] Nothing is sent while paused or to unconfirmed addresses.
- [ ] No visible form leads to an “unavailable” message.

**Testing:** Existing mock tests plus one recorded live test with the founder's address.

## JZ-015: Faster pages with fewer database calls

**Priority:** P1 · **Status:** TODO

**Goal:** Pages start quickly on slow phones and cost little to run.

**Functionality**

- Measure database calls and response time for home, joke and topic pages first. Each page currently makes several uncached reads, including one count per topic. Record how much time is spent waiting for the database, and whether the function region is close to it.
- Cache public reads with the framework's cache and refresh them when content changes, including jokes published by the database schedule.
- Replace per-topic counts with one query.
- Keep votes and personal data out of shared caches.

**Boundaries:** Public read code. No extra cache service. Recommend a region change if it helps; do not make it.

**Dependencies:** JZ-003, JZ-005

**Acceptance criteria**

- [ ] A repeat view of home makes at most two database calls.
- [ ] A newly published joke appears within two minutes; an archived one disappears within two minutes.
- [ ] Ratings shown after voting are correct.
- [ ] On a simulated slow phone, the largest content appears within 2.5 seconds on home and joke pages.

**Testing:** Call counts from the mock server before and after, freshness tests, and three lab speed runs per page.

## JZ-016: Better search

**Priority:** P2 · **Status:** TODO

**Goal:** Readers find a joke when they remember only part of it.

**Functionality**

- Match several words in any order, across text, title, keywords and topic name, with the best matches first.
- Tolerate small typing mistakes if the database extension is already available.

**Boundaries:** Search query and its index. No external search service.

**Dependencies:** JZ-004; real search data is helpful first

**Acceptance criteria**

- [ ] Words in a different order find the joke.
- [ ] Results are ranked and paginate without repeats.
- [ ] Punctuation and long input are safe.
- [ ] Only published jokes appear.

**Testing:** PGlite tests with a fixed set of queries and expected results.

## JZ-017: Public voting on new jokes

**Priority:** P1 · **Status:** TODO

**Goal:** Readers help choose which new jokes reach the main feed.

**Functionality**

- Add a public “New jokes” section for candidates: moderated reader suggestions and jokes we add. Today an accepted suggestion goes straight to the queue, and only published jokes accept votes.
- Anyone can vote there without an account, with the same scale, limits and rules as in the main feed, whoever wrote the joke.
- Votes stay with the joke when it moves to the main feed.
- Order candidates by a score that accounts for the number of votes, so a single vote cannot lead the list. Give candidates with few votes a fair share of views.
- In the admin, list candidates with score and votes, and let the administrator queue, keep or reject each one.
- When accepting a suggestion, the administrator chooses “New jokes” or the queue.

**Boundaries:** No automatic promotion: the administrator decides. No comments, author rankings or rewards. AI scores are never shown or counted as votes. The applied migrations are not edited.

**Dependencies:** JZ-004, JZ-006

**Acceptance criteria**

- [ ] A suggestion is not public anywhere before an administrator accepts it, including through the public database key.
- [ ] A reader can vote once per candidate and change that vote; rate limits apply.
- [ ] A candidate with one vote of 5 does not rank above one with many high votes.
- [ ] Every candidate gets views: in a simulated run, those with the fewest votes appear on the first page regularly.
- [ ] Queueing and publishing a candidate keeps its votes, title and address.
- [ ] Candidates are `noindex` and never appear in the sitemap, main feed, search, random, daily joke or emails.
- [ ] A rejected candidate disappears from public view and can be restored by the administrator.
- [ ] The migration reruns safely, leaves existing jokes and votes unchanged, and the site works before it is applied.

**Testing:** PGlite tests for access rules, votes, ordering and every status change; HTTP tests for each place candidates must not appear; screenshots as `AGENTS.md` requires.
