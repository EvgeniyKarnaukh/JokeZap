import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('queue RLS, ordering, publication retries and pause in isolated PostgreSQL', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    const migration = await readFile(new URL('../supabase/migrations/202612070001_queue.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.exec(migration); // SQL Editor retries must preserve existing data/settings.
    await db.exec(`insert into joke_entries(slug,setup,category) values
      ('first','First','work'),('second','Second','work'),('third','Third','work');`);
    const rows = () => db.query("select id,slug from joke_entries where status='queued' order by queue_position,id");
    const original = (await rows()).rows;
    await db.query("select joke_move_entry($1,'up')", [original[1].id]);
    assert.deepEqual((await rows()).rows.map(row => row.slug), ['second','first','third']);
    await db.query("select joke_move_entry($1,'down')", [original[1].id]);
    assert.deepEqual((await rows()).rows.map(row => row.slug), ['first','second','third']);
    await db.exec("update joke_entries set vote_count=3,rating_sum=13 where slug='first'");
    assert.equal(Number((await db.query("select rating from joke_entries where slug='first'")).rows[0].rating), 4.33);
    await assert.rejects(db.exec("update joke_entries set rating_sum=16 where slug='first'"));
    await db.exec('set role anon;');
    assert.equal((await db.query('select * from joke_entries')).rows.length, 0);
    await assert.rejects(db.exec("insert into joke_entries(slug,setup,category) values ('attack','Bad','work')"));
    await assert.rejects(db.exec('select * from joke_publication_settings'));
    await assert.rejects(db.exec('select joke_publish_due()'));
    await db.exec('reset role; set role service_role;');
    assert.equal((await db.query('select joke_publish_due() as count')).rows[0].count, 0);
    await db.exec("update joke_publication_settings set paused=false,batch_size=2,next_run_at=now()-interval '1 minute'");
    assert.equal((await db.query('select joke_publish_due() as count')).rows[0].count, 2);
    assert.equal((await db.query('select joke_publish_due() as count')).rows[0].count, 0);
    await db.exec('reset role; set role anon;');
    assert.equal((await db.query('select * from joke_entries')).rows.length, 2);
    await db.exec('reset role; set role service_role;');
    await db.exec("update joke_publication_settings set paused=true,next_run_at=now()-interval '1 minute'");
    assert.equal((await db.query('select joke_publish_due() as count')).rows[0].count, 0);
    await db.exec("update joke_entries set status='deleted' where slug='third'");
    assert.equal((await rows()).rows.length, 0);
    assert.equal((await db.query("select count(*)::int as count from joke_entries where status='deleted'")).rows[0].count, 1);
    await assert.rejects(db.exec("insert into joke_entries(slug,setup,category) values ('first','Duplicate','work')"));
    await db.exec("insert into joke_entries(locale,slug,setup,category) values ('fr','first','French','work')");
    await db.exec("update joke_publication_settings set paused=false,next_run_at=now()-interval '1 minute'");
    assert.equal((await db.query('select joke_publish_due() as count')).rows[0].count, 1);
    await assert.rejects(db.exec('update joke_publication_settings set batch_size=0'));
    await assert.rejects(db.exec("select joke_move_entry(gen_random_uuid(),'invalid')"));
  } finally { await db.close(); }
});
