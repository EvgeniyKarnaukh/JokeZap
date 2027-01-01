# JokeZap

JokeZap is an English joke site with one promise: open it and get a good joke almost instantly.

- Goals and release conditions: [`docs/PRODUCT.md`](docs/PRODUCT.md)
- How the code is organised: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Stages: [`docs/ROADMAP.md`](docs/ROADMAP.md)
- Tasks: [`docs/agents/BACKLOG.md`](docs/agents/BACKLOG.md)
- Rules for AI agents: [`AGENTS.md`](AGENTS.md)

## Run locally

```bash
pnpm install
pnpm dev
```

Without database variables the site runs on 12 sample jokes from [`lib/jokes.ts`](lib/jokes.ts).

## Add or edit jokes

The administrator manages jokes at `/admin`; they are stored in Supabase. Editing `lib/jokes.ts` does not change the live site.
Database and scheduler setup: [`docs/QUEUE_SETUP.md`](docs/QUEUE_SETUP.md) and [`docs/MODULES_ACTIVATION.md`](docs/MODULES_ACTIVATION.md).

## Stack

- Next.js App Router
- React
- Tailwind CSS v4 and a small set of hand-written styles
- Supabase (PostgreSQL and Auth)
- Vercel
