import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { localFeed, parseFeedOptions, pageHref } from "../lib/feed/model.ts";
import { categoryTitle, jokeTitle } from "../lib/reader/presentation.ts";
test("length, editorial tone, time ranges and shares keep pagination deterministic", () => {
  const now = "2026-12-13T00:00:00.000Z";
  const jokes = [
    {
      slug: "recent",
      setup: "A short story",
      punchline: "The end",
      category: "work",
      tone: "family",
      rating: 4,
      share_count: 2,
      published_at: "2026-12-12T00:00:00.000Z",
    },
    {
      slug: "older",
      setup: "Another story",
      punchline: "The end",
      category: "work",
      tone: "general",
      rating: 5,
      share_count: 10,
      published_at: "2026-11-20T00:00:00.000Z",
    },
  ];
  assert.deepEqual(
    localFeed(jokes, { page: 1, sort: "week" }, now).items.map((j) => j.slug),
    ["recent"],
  );
  assert.deepEqual(
    localFeed(jokes, { page: 1, sort: "shared" }, now).items.map((j) => j.slug),
    ["older", "recent"],
  );
  assert.deepEqual(
    localFeed(
      jokes,
      { page: 1, sort: "newest", tone: "family", length: "quick" },
      now,
    ).items.map((j) => j.slug),
    ["recent"],
  );
  assert.equal(
    pageHref("/jokes", 2, "week", undefined, {
      length: "story",
      tone: "office",
    }),
    "/jokes?page=2&sort=week&length=story&tone=office",
  );
  for (const q of ["length=wrong", "tone=children,all", "sort=last-century"])
    assert.throws(() => parseFeedOptions(new URLSearchParams(q)));
  assert.equal(categoryTitle("Dad jokes"), "Dad jokes");
  assert.equal(categoryTitle("AI"), "AI jokes");
  assert.ok(
    jokeTitle({ slug: "x".repeat(100), category: "work" }).length <= 58,
  );
});
test("reader migration is repeatable, respects RLS, and removes only an unambiguous reported test vote", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create table axo_marker(value text);insert into axo_marker values('untouched');",
    );
    const load = async (file) =>
      readFile(
        new URL("../supabase/migrations/" + file, import.meta.url),
        "utf8",
      );
    await db.exec(await load("202612070001_queue.sql"));
    await db.exec(await load("202612070002_modules.sql"));
    const [{ id }] = (
      await db.query(
        "insert into joke_entries(slug,setup,punchline,category,status,published_at) values('marketplace-sofa-heartbreak','A story','The end','work','published',now()) returning id",
      )
    ).rows;
    await db.query("select joke_cast_vote($1,$2,4,1)", [id, "a".repeat(64)]);
    const sql = await load("202612130001_reader.sql");
    await db.exec(sql);
    await db.exec(sql);
    let row = (
      await db.query(
        "select vote_count,rating_sum,word_count,length_kind,tone from joke_entries where id=$1",
        [id],
      )
    ).rows[0];
    assert.equal(Number(row.vote_count), 0);
    assert.equal(Number(row.rating_sum), 0);
    assert.equal(row.word_count, 4);
    assert.equal(row.length_kind, "quick");
    assert.equal(row.tone, "general");
    await db.query("select joke_cast_vote($1,$2,4,1)", [id, "a".repeat(64)]);
    await db.query("select joke_cast_vote($1,$2,5,1)", [id, "b".repeat(64)]);
    await db.exec(sql);
    assert.equal(
      Number(
        (
          await db.query("select vote_count from joke_entries where id=$1", [
            id,
          ])
        ).rows[0].vote_count,
      ),
      2,
    );
    await assert.rejects(
      db.query("update joke_entries set tone='guaranteed-safe' where id=$1", [
        id,
      ]),
    );
    assert.equal(
      (await db.query("select value from axo_marker")).rows[0].value,
      "untouched",
    );
    await db.exec("set role anon");
    assert.equal(
      (await db.query("select word_count,tone from joke_entries")).rows.length,
      1,
    );
    await assert.rejects(db.query("update joke_entries set tone='family'"));
  } finally {
    await db.close();
  }
});
