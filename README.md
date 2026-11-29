# JokeZap

JokeZap is a clean, mobile-friendly English joke site. The first release includes a daily featured joke, topic pages, individual shareable joke pages, a searchable archive, and lightweight sharing controls.

## Run locally

```bash
pnpm install
pnpm dev
```

## Add or edit jokes

Jokes and topic definitions live in [`lib/jokes.ts`](lib/jokes.ts). Give each joke a unique URL-safe `slug`, its setup and punchline, and a category slug that exists in `categories`. The homepage, topic pages, archive, search, and individual joke pages all use this collection.

The content model is intentionally separate from the presentation so it can later move to a database or API shared with mobile apps. The current release has no account system, public submissions, or newsletter backend.

## Content and monetization direction

- Publish jokes on a regular schedule and keep each joke’s topic and clean/adult rating explicit as the library grows.
- Build an audience first with the free archive, shareable joke pages, and a daily email once a mailing list is connected.
- Add ads only after the site has enough original, curated content and repeat readership. Consider an ad-free paid tier and app subscriptions later.

## Stack

- Next.js App Router
- React
- Tailwind CSS v4 and a small set of hand-written styles
