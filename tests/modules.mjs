import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { test } from "node:test";

test("all modules: roles, votes/revisions, moderation, subscriptions, delivery claims and analytics", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create table axo_marker(value text);insert into axo_marker values('untouched');",
    );
    const base = await readFile(
      new URL("../supabase/migrations/202612070001_queue.sql", import.meta.url),
      "utf8",
    );
    const migration = await readFile(
      new URL(
        "../supabase/migrations/202612070002_modules.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await db.exec(base);
    await db.exec(migration);
    await db.exec(migration);
    const [entry] = (
      await db.query(
        "insert into joke_entries(slug,setup,punchline,category,status,published_at) values('rated-joke','A proper joke','A punchline','work','published',now()-interval '3 days') returning id,revision",
      )
    ).rows;
    const key = "a".repeat(64),
      other = "b".repeat(64);
    let vote = (
      await db.query("select joke_cast_vote($1,$2,5,1) value", [entry.id, key])
    ).rows[0].value;
    assert.equal(vote.vote_count, 1);
    assert.equal(Number(vote.rating), 5);
    vote = (
      await db.query("select joke_cast_vote($1,$2,2,1) value", [entry.id, key])
    ).rows[0].value;
    assert.equal(vote.vote_count, 1);
    assert.equal(Number(vote.rating), 2);
    vote = (
      await db.query("select joke_cast_vote($1,$2,4,1) value", [
        entry.id,
        other,
      ])
    ).rows[0].value;
    assert.equal(vote.vote_count, 2);
    assert.equal(Number(vote.rating), 3);
    await assert.rejects(
      db.query("select joke_cast_vote($1,$2,6,1)", [entry.id, key]),
    );
    await db.query("select joke_record_share($1,$2)", [entry.id, key]);
    await db.query("select joke_record_share($1,$2)", [entry.id, key]);
    assert.equal(
      Number(
        (
          await db.query("select share_count from joke_entries where id=$1", [
            entry.id,
          ])
        ).rows[0].share_count,
      ),
      1,
    );
    await db.query(
      "select joke_edit_entry($1,'A revised joke','New punchline','work','{}','published')",
      [entry.id],
    );
    assert.equal(
      Number(
        (
          await db.query("select vote_count from joke_entries where id=$1", [
            entry.id,
          ])
        ).rows[0].vote_count,
      ),
      0,
    );
    assert.equal(
      (await db.query("select * from joke_revisions")).rows.length,
      1,
    );
    await assert.rejects(
      db.query("select joke_cast_vote($1,$2,5,1)", [entry.id, key]),
    );
    await db.query("select joke_cast_vote($1,$2,5,2)", [entry.id, key]);
    for (let i = 0; i < 3; i++)
      assert.equal(
        (await db.query("select joke_check_rate('rate-test',2,60) value"))
          .rows[0].value,
        i < 2,
      );
    const profile = (
      await db.query(
        "insert into joke_profiles(id,handle,display_name) values(gen_random_uuid(),'reader-one','Reader One') returning id",
      )
    ).rows[0];
    const submission = (
      await db.query(
        "insert into joke_submissions(author_id,setup,punchline,category) values($1,'A suggested joke','Something funny','animals') returning id",
        [profile.id],
      )
    ).rows[0];
    const approved = (
      await db.query("select joke_review_submission($1,true) id", [
        submission.id,
      ])
    ).rows[0].id;
    assert.equal(
      (
        await db.query("select joke_review_submission($1,true) id", [
          submission.id,
        ])
      ).rows[0].id,
      approved,
    );
    assert.equal(
      (
        await db.query(
          "select status,author_id from joke_entries where id=$1",
          [approved],
        )
      ).rows[0].status,
      "queued",
    );
    const collection = (
      await db.query(
        "insert into joke_collections(slug,title,status) values('test-collection','A collection','published') returning id",
      )
    ).rows[0];
    await db.query("select joke_replace_collection($1,$2)", [
      collection.id,
      [entry.id, approved],
    ]);
    await db.exec("set role anon");
    assert.equal((await db.query("select * from joke_entries")).rows.length, 1);
    assert.equal(
      (await db.query("select * from joke_collection_items")).rows.length,
      1,
    );
    for (const name of [
      "joke_votes",
      "joke_submissions",
      "joke_pageviews",
      "joke_subscribers",
      "joke_deliveries",
      "joke_scheduler_config",
    ])
      await assert.rejects(db.query(`select * from ${name}`));
    await assert.rejects(
      db.query("select joke_cast_vote($1,$2,5,2)", [entry.id, key]),
    );
    await db.exec("reset role;set role service_role");
    let sub = (
      await db.query(
        "select joke_request_subscription('reader@example.test','weekly','{}') value",
      )
    ).rows[0].value;
    assert.equal(sub.send, true);
    const id = sub.id,
      version = sub.token_version;
    assert.equal(
      (
        await db.query(
          "select joke_request_subscription('reader@example.test','daily','{}') value",
        )
      ).rows[0].value.send,
      false,
    );
    assert.equal(
      (
        await db.query(
          "select joke_subscription_action($1,999,'confirm') value",
          [id],
        )
      ).rows[0].value,
      false,
    );
    assert.equal(
      (
        await db.query(
          "select joke_subscription_action($1,$2,'confirm') value",
          [id, version],
        )
      ).rows[0].value,
      true,
    );
    assert.equal(
      (
        await db.query(
          "select joke_subscription_action($1,$2,'confirm') value",
          [id, version],
        )
      ).rows[0].value,
      true,
    );
    const campaign = (
      await db.query(
        "insert into joke_campaigns(subject,entry_ids,status) values('Test newsletter',$1,'scheduled') returning id",
        [[entry.id]],
      )
    ).rows[0];
    assert.equal(
      (await db.query("select joke_prepare_deliveries() n")).rows[0].n,
      0,
    ); // Default pause.
    await db.exec("update joke_site_settings set delivery_paused=false");
    assert.equal(
      (await db.query("select joke_prepare_deliveries() n")).rows[0].n,
      1,
    );
    assert.equal(
      (await db.query("select joke_prepare_deliveries() n")).rows[0].n,
      0,
    ); // Audience frozen.
    const delivery = (await db.query("select * from joke_claim_deliveries(10)"))
      .rows[0];
    assert.ok(delivery.claim_token);
    assert.equal(
      (await db.query("select * from joke_claim_deliveries(10)")).rows.length,
      0,
    );
    await db.query(
      "select joke_delivery_event('early-event','provider-test','email.delivered')",
    );
    assert.equal(
      (
        await db.query(
          "select applied from joke_webhook_events where id='early-event'",
        )
      ).rows[0].applied,
      false,
    );
    await db.query(
      "update joke_deliveries set provider_id='provider-test',status='sent' where id=$1",
      [delivery.id],
    );
    await db.query(
      "select joke_delivery_event('early-event','provider-test','email.delivered')",
    );
    assert.equal(
      (
        await db.query("select status from joke_deliveries where id=$1", [
          delivery.id,
        ])
      ).rows[0].status,
      "delivered",
    );
    await db.query(
      "select joke_delivery_event('complaint-event','provider-test','email.complained')",
    );
    await db.query(
      "select joke_delivery_event('complaint-event','provider-test','email.complained')",
    );
    assert.equal(
      (
        await db.query(
          "select status,token_version from joke_subscribers where id=$1",
          [id],
        )
      ).rows[0].status,
      "unsubscribed",
    );
    assert.equal(
      (
        await db.query(
          "select token_version from joke_subscribers where id=$1",
          [id],
        )
      ).rows[0].token_version,
      version + 1,
    );
    await db.query(
      "select joke_delivery_event('late-delivered','provider-test','email.delivered')",
    );
    assert.equal(
      (
        await db.query("select status from joke_deliveries where id=$1", [
          delivery.id,
        ])
      ).rows[0].status,
      "complained",
    );
    await db.query("select joke_finish_campaigns()");
    assert.equal(
      (
        await db.query("select status from joke_campaigns where id=$1", [
          campaign.id,
        ])
      ).rows[0].status,
      "complete",
    );
    assert.equal(
      (
        await db.query(
          "select joke_subscription_action($1,$2,'confirm') value",
          [id, version],
        )
      ).rows[0].value,
      false,
    );
    await db.exec(
      "insert into joke_pageviews(id,visitor_key,session_key,path,source,campaign) values(gen_random_uuid(),'visitor','session','/','google','test-campaign')",
    );
    const dashboard = (await db.query("select joke_dashboard(30) value"))
      .rows[0].value;
    assert.equal(dashboard.pageviews, 1);
    assert.equal(dashboard.visitors, 1);
    assert.equal(dashboard.campaign_sources[0].campaign, "test-campaign");
    await db.exec(
      "insert into joke_pageviews(id,visitor_key,session_key,path,created_at) values(gen_random_uuid(),'old','old','/',now()-interval '100 days')",
    );
    await db.query("select joke_cleanup()");
    assert.equal(
      (await db.query("select * from joke_pageviews")).rows.length,
      1,
    );
    await db.exec("reset role");
    assert.equal(
      (await db.query("select value from axo_marker")).rows[0].value,
      "untouched",
    );
  } finally {
    await db.close();
  }
});
