# JokeZap agent rules

Read this file, then `docs/agents/BACKLOG.md`, before every task. The Next.js blocks at the end are mandatory too.
Messages between Claude and Codex: `docs/agents/HANDOFF.md`. Product goals: `docs/PRODUCT.md`. Code map: `docs/ARCHITECTURE.md`. Order of work: `docs/ROADMAP.md`.

## Roles

- **Founder (Yevhen):** strategy, business decisions, paid services, production accounts. Can add, change or remove any joke and manage the queue.
- **Claude:** plans tasks, owns `docs/agents/BACKLOG.md`, reviews pull requests, and merges them.
- **Codex:** implements one `READY` task at a time and reports on it.

The founder authorised Claude on 1 January 2027 to merge pull requests when everything is in order: acceptance criteria met, checks green, review comments resolved.

## Workflow for Codex

1. Take the task named in the newest `TO CODEX` handoff message, or, when started by hand, the `READY` task that the backlog names as next. If its dependencies are not `DONE`, stop and say so.
2. Branch from the latest `main` as `codex/jz-NNN-short-name`. One task, one branch, one pull request.
3. Stay inside the task's **Boundaries**. Report other problems you notice; do not fix them in the same branch.
4. Add or update tests for the behaviour you change. A bug fix needs a test that fails without the fix.
5. Run the checks below and fix what you broke.
6. Write `docs/agents/reports/JZ-NNN.md` from the template in `docs/agents/reports/README.md`.
7. Open a pull request titled `JZ-NNN: what changed`. Map every acceptance criterion to its evidence.
8. Fix review comments in the same branch.
9. Report the result to Claude with one handoff message.

Codex never pushes to `main`, never merges its own pull request, and never edits task statuses in the backlog.
If access or a decision is missing, do the part that does not need it and name the blocker in the report.
Never report a check as passed unless you ran it.

## Required checks

```bash
pnpm install --frozen-lockfile
pnpm check
```

- `pnpm check` runs lint, type check, build and all tests. GitHub runs the same command on every pull request as **Code checks**; it must be green.
- The existing HTTP tests start the development server against a mock database. Test status codes, caching and headers against the production build (`next start`) as well, because they can differ.
- Build without `NEXT_PUBLIC_*` variables set. Next.js inlines them at build time, so mocks stop working with that build.
- For interface changes, attach screenshots at 360x640 and 1280x800, light and dark, including a first visit with no stored consent.
- Preview deployments have no privileged database key on purpose. Votes, accounts and the admin do not work there; test them against mocks.
- Never delete, skip or weaken a test to get a green run.

## Database safety

The Supabase project is shared with other products.

- Every table, function, index, policy and cron job starts with `joke_` (cron jobs: `jokezap-`).
- Never read, change or drop another product's objects. Never change global Auth settings, email templates or the database password.
- Agents never apply migrations to the hosted database. Add a SQL file; the founder or Claude applies it after review.
- New migrations go in `supabase/migrations/` with a later timestamp. Never edit one that was already applied.
- Migrations run in a transaction, are safe to rerun, and do not lose data. Test both a first run and a rerun in PGlite.
- Every new table gets row level security and explicit grants. Public roles get read access to published data only.
- Code must work before and after its migration is applied, or the report must state the required order.

## Security and privacy

- No secrets in code, commits, tests, reports, pull requests or logs. This includes values copied from Vercel or Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` and modules that use it stay on the server.
- Every admin page, action and route calls `requireAdmin()` itself. A layout check is not enough.
- State-changing API routes check origin, validate input and apply a rate limit.
- No analytics before consent. Do not store raw IP addresses.
- Do not put vulnerability details or production data in public pull requests; describe them to the founder privately.

## Product rules

- The joke comes first: nothing may delay or cover it.
- Reading never requires an account.
- No fabricated votes, reviews, counters or activity. AI scores are internal and never shown as reader ratings.
- Jokes reach the queue only through the agreed production process or from an administrator. Writing jokes is separate from backlog tasks: do not add jokes in a code task unless it says so.
- Existing public URLs keep working. A changed URL needs a permanent redirect.
- No new runtime dependency or paid service without approval in the task.
- User-visible text is natural English.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
