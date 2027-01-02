import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const author = { id: "00000000-0000-0000-0000-000000000100", handle: "test-author", display_name: "Test author", avatar: "" };
const collection = { id: "00000000-0000-0000-0000-000000000200", slug: "test-collection", title: "Test collection", description: "Test fixture", locale: "en", status: "published" };
const categories = [{ slug: "work", name: "Work", description: "Test topic", mark: "W" }, { slug: "empty", name: "Empty", description: "Empty topic", mark: "E" }];
const rows = Array.from({ length: 14 }, (_, i) => ({
  id: String(i + 1).padStart(3, "0"), slug: `public-${i + 1}`,
  setup: `Fixture joke ${i + 1}.`, punchline: "Fixture punchline.",
  category: "work", keywords: ["fixture"], status: "published", locale: "en",
  published_at: "2026-01-01T00:00:00.000Z", revision: 1, rating: 0,
  vote_count: 0, tone: "office", length_kind: "quick", word_count: 5,
  author_id: author.id, author, collection_id: collection.id,
})).concat(["queued", "archived", "deleted"].map((status) => ({
  id: status, slug: status + "-joke", setup: "Private fixture", punchline: "Private fixture",
  category: "work", status, locale: "en", published_at: null,
})));

test("production route status: real 404, readable error, one small preflight read", { timeout: 180000 }, async () => {
  // pnpm check builds first, without NEXT_PUBLIC variables. Also permit running
  // this test on a clean checkout, using the same environment-free build.
  if (!existsSync(".next/BUILD_ID")) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("NEXT_PUBLIC_")));
    const build = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], { env, stdio: "inherit" });
    assert.equal((await once(build, "exit"))[0], 0);
  }
  let fail = false;
  const calls = [];
  const db = createServer((req, res) => {
    const u = new URL(req.url, "http://localhost"), q = u.searchParams;
    const table = u.pathname.split("/").at(-1);
    calls.push({ table, q, auth: req.headers.authorization });
    res.setHeader("Content-Type", "application/json");
    if (fail) { res.statusCode = 503; return res.end("{}"); }
    const matches = (row, field, param = field) => !q.has(param) || q.get(param) === "eq." + row[field];
    let found = [];
    if (table === "joke_site_settings") found = [{ schema_version: 3 }];
    if (table === "joke_categories") found = categories.filter((r) => matches(r, "slug"));
    if (table === "joke_profiles") found = [author].filter((r) => matches(r, "handle"));
    if (table === "joke_collections") found = [collection].filter((r) => matches(r, "slug") && matches(r, "status"));
    if (table === "joke_entries") {
      found = rows.filter((r) =>
        ["status", "locale", "slug", "category", "tone", "length_kind", "author_id"].every((f) => matches(r, f)) &&
        matches(r, "collection_id", "joke_collection_items.collection_id") &&
        matches(collection, "slug", "joke_collection_items.joke_collections.slug") &&
        matches(author, "handle", "joke_profiles.handle") &&
        (!q.has("published_at") || (r.published_at && r.published_at <= q.get("published_at").slice(4))) &&
        (!q.has("or") || q.get("or").includes("fixture")) &&
        !q.has("and")
      );
    }
    res.setHeader("Content-Range", `0-${Math.max(0, found.length - 1)}/${found.length}`);
    const offset = Number(q.get("offset") ?? 0);
    found = found.slice(offset, offset + Number(q.get("limit") ?? 1000));
    // Respect the ID/slug-only projection on status probes.
    if (q.get("select") === "id" || q.get("select")?.startsWith("id,joke_"))
      found = found.map(({ id }) => ({ id }));
    if (q.get("select") === "slug") found = found.map(({ slug }) => ({ slug }));
    res.end(JSON.stringify(found));
  });
  db.listen(0, "127.0.0.1");
  await once(db, "listening");
  const port = Number(process.env.ROUTE_STATUS_PORT ?? 3286), origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${db.address().port}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-public", SUPABASE_SERVICE_ROLE_KEY: "test-private", JOKEZAP_APP_SECRET: "test-app-secret-at-least-thirty-two-characters" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stderr.on("data", (chunk) => log += chunk);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Start timed out")), 20000);
      child.stdout.on("data", (chunk) => { log += chunk; if (chunk.toString().includes("Ready")) { clearTimeout(timer); resolve(); } });
      child.once("exit", (code) => { clearTimeout(timer); reject(new Error(`Start exited ${code}`)); });
    });
    const check = async (path, expected, marker) => {
      const before = calls.length;
      const response = await fetch(origin + path);
      const html = await response.text();
      assert.equal(response.status, expected, path);
      assert.match(response.headers.get("content-type"), /text\/html/, path);
      assert.match(response.headers.get("cache-control"), /no-store/, path);
      const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<!--.*?-->/g, "");
      assert.ok(markup.includes(marker), path + ": missing " + marker);
      if (expected === 200) assert.ok(!markup.includes("We lost the punchline"), path);
      if (expected === 404 || expected === 503) assert.match(html, /noindex/i, path);
      const probes = calls.slice(before).filter(({ q }) => q.get("limit") === "1" &&
        (q.get("select") === "id" || q.get("select") === "slug" || q.get("select")?.startsWith("id,joke_")));
      assert.ok(probes.length <= 1, path + ": more than one status probe");
      for (const probe of probes) assert.equal(probe.auth, "Bearer test-public");
      return { html, probes };
    };
    for (const path of ["/joke/unknown-joke", "/joke/queued-joke", "/joke/archived-joke", "/joke/deleted-joke", "/jokes/unknown-category", "/collections/unknown-collection", "/authors/unknown-author", "/?page=3", "/jokes?page=3", "/jokes/work?page=3", "/collections/test-collection?page=3", "/authors/test-author?page=3", "/search?q=fixture&page=3", "/jokes/work?page=2&tone=dark", "/jokes?page=2&sort=week", "/search?q=missing&page=2", "/search?page=2", "/?page=0", "/no-such-route"]) {
      const { html } = await check(path, 404, "We lost the punchline");
      assert.ok(!html.includes("Private fixture"), path);
      assert.ok(html.includes('href="/topics"') && html.includes('href="/search"'), path);
    }
    for (const [path, marker] of [
      ["/joke/public-1", "Fixture joke 1."], ["/jokes/work", "Work jokes"],
      ["/jokes/empty", "Good jokes are worth the wait"],
      ["/collections/test-collection", "Test collection"], ["/authors/test-author", "Test author"],
      ["/", "Find your kind of funny"], ["/?page=2", "Page 2"],
      ["/jokes?page=2", "Page 2"], ["/jokes/work?page=2", "Page 2"],
      ["/collections/test-collection?page=2", "Page 2"], ["/authors/test-author?page=2", "Page 2"],
      ["/search?q=fixture&page=2", "Page 2"], ["/search?q=missing", "No jokes found"],
    ]) await check(path, 200, marker);
    assert.ok(calls.some(({ table }) => table === "joke_entries"), "production build must use the runtime mock database");
    fail = true;
    for (const path of ["/joke/public-1", "/jokes/work", "/collections/test-collection", "/authors/test-author", "/jokes?page=2"])
      await check(path, 503, "Try again");
    fail = false;
    await check("/joke/public-1", 200, "Fixture joke 1.");
  } catch (error) {
    throw new Error(error.message + "\n" + log.slice(-3000), { cause: error });
  } finally {
    child.kill();
    await once(child, "exit");
    db.closeAllConnections();
    await new Promise((resolve) => db.close(resolve));
  }
});
