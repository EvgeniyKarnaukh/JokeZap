# JokeZap product

**Goal:** become the best-known English joke site in the world.
**Promise:** open JokeZap and get a good joke almost instantly.

## Audience

English-speaking readers anywhere, mostly on phones, who want a quick laugh or something to send to a friend.

## Principles

1. **Joke first.** The reader sees a joke on the first screen, without scrolling, registering or closing anything.
2. **Quality over quantity.** Every joke is checked for humour, clarity, originality and category fit. Any length is fine, from one-liners to short stories, if the joke is funny.
3. **Fast on cheap phones.** Little JavaScript, no image per joke. Share cards are generated on demand.
4. **Honest.** Ratings come from readers only. AI scores stay internal.
5. **Cheap to run.** No paid service without the founder's agreement.
6. **Reusable content.** Jokes are structured data that apps, channels and an API can use later.

## Where jokes come from

- **The founder** adds jokes and orders the queue alone; they go out on schedule.
- **Readers** send jokes. After a check for abuse they are published at once in “New”.
- **Claude and Codex** compete to write the best jokes. The winners go straight to the queue and wait at least a day, so the founder can cancel any of them.

One rating covers every joke, whoever wrote it. Visitors see the best first, with new jokes mixed in so that they get rated too.
The target pace is three jokes a day from the queue. Over time most jokes should come from readers.

## First full release

The release is ready when all of these are verified in production, not only in code:

- Reading, random, daily joke, topics, collections, search, saving, sharing and rating work.
- Sign-up, sign-in, password reset and joke suggestions work.
- The administrator can find, add, edit, schedule, publish, archive and restore any joke without code or SQL.
- Scheduled publishing has run unattended for at least seven days.
- The opening collection is published and more jokes wait in the queue.
- Search Console accepts the sitemap; analytics records one page view per page and only after consent.
- No open critical or high defects; rollback and backup steps are written down and tried.

Email is part of the release only if the founder approves its activation (see JZ-014).

## Open decisions

- Opening collection size: 60 minimum and 120 target were discussed, not confirmed.

## Not in this release

Other languages, mobile apps, a public API, advertising, paid subscriptions, Telegram and WhatsApp channels.
Other languages later need adapted humour, not machine translation. English URLs must not change.
