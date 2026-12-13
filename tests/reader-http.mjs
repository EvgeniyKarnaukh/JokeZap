import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
test(
  "reader HTTP: topics, random exclusions, search fallback, metadata, PNG, filters and public saved jokes",
  { timeout: 90000 },
  async () => {
    const calls = [];
    const rows = [
      {
        id: "00000000-0000-0000-0000-000000000001",
        slug: "public-work",
        setup: "My boss asked for a short meeting.",
        punchline: "It lasted all afternoon.",
        category: "work",
        status: "published",
        locale: "en",
        revision: 1,
        word_count: 11,
        length_kind: "quick",
        tone: "office",
        rating: 0,
        vote_count: 0,
        share_count: 0,
        published_at: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "00000000-0000-0000-0000-000000000002",
        slug: "second-work",
        setup: "Another meeting.",
        punchline: "Another afternoon.",
        category: "work",
        status: "published",
        locale: "en",
        revision: 1,
        word_count: 4,
        length_kind: "quick",
        tone: "general",
        rating: 0,
        vote_count: 0,
        share_count: 0,
        published_at: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "00000000-0000-0000-0000-000000000003",
        slug: "private-animal",
        setup: "Not public",
        punchline: "Must stay private",
        category: "animals",
        status: "queued",
        locale: "en",
        revision: 1,
        published_at: null,
      },
    ];
    const mock = createServer((req, res) => {
      res.setHeader("Content-Type", "application/json");
      const u = new URL(req.url, "http://localhost"),
        q = u.searchParams;
      calls.push({ path: u.pathname, q, method: req.method });
      if (u.pathname.endsWith("joke_site_settings"))
        return res.end('[{"schema_version":3}]');
      if (u.pathname.endsWith("joke_categories"))
        return res.end(
          JSON.stringify([
            {
              slug: "work",
              name: "Work",
              description: "Office life",
              mark: "W",
            },
            {
              slug: "animals",
              name: "Animals",
              description: "Animal jokes",
              mark: "A",
            },
          ]),
        );
      if (!u.pathname.endsWith("joke_entries")) return res.end("[]");
      let found = rows.filter(
        (j) =>
          (!q.has("status") || q.get("status") === "eq." + j.status) &&
          (!q.has("category") || q.get("category") === "eq." + j.category) &&
          (!q.has("length_kind") ||
            q.get("length_kind") === "eq." + j.length_kind) &&
          (!q.has("tone") || q.get("tone") === "eq." + j.tone),
      );
      if (q.has("or") && q.get("or").includes("missing")) found = [];
      const slug = q.get("slug");
      if (slug?.startsWith("eq."))
        found = found.filter((j) => j.slug === slug.slice(3));
      if (slug?.startsWith("not.in.")) {
        const excluded = slug.slice(8, -1).split(",");
        found = found.filter((j) => !excluded.includes(j.slug));
      }
      if (slug?.startsWith("in.")) {
        const included = slug.slice(4, -1).split(",");
        found = found.filter((j) => included.includes(j.slug));
      }
      res.setHeader(
        "Content-Range",
        `0-${Math.max(0, found.length - 1)}/${found.length}`,
      );
      found = found.slice(
        Number(q.get("offset") ?? 0),
        Number(q.get("offset") ?? 0) + Number(q.get("limit") ?? 1000),
      );
      res.end(JSON.stringify(found));
    });
    await new Promise((resolve) => mock.listen(3201, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:3202";
    let log = "";
    const child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3202",
      ],
      {
        env: {
          ...process.env,
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3201",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-public",
          SUPABASE_SERVICE_ROLE_KEY: "test-private",
          JOKEZAP_APP_SECRET: "test-app-secret-at-least-thirty-two-characters",
          NEXT_PUBLIC_SITE_URL: origin,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    child.stderr.on("data", (d) => (log += d));
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error(log || "Server startup timed out")),
          20000,
        );
        child.stdout.on("data", (d) => {
          log += d;
          if (d.toString().includes("Ready")) {
            clearTimeout(timeout);
            resolve();
          }
        });
        child.on("exit", (c) => {
          clearTimeout(timeout);
          reject(new Error("Server exit " + c + " " + log));
        });
      });
      const page = async (path) =>
        (
          await fetch(origin + path, { headers: { "User-Agent": "Googlebot" } })
        ).text();
      const topics = await page("/topics");
      assert.ok(topics.includes("Work jokes"));
      assert.ok(!topics.includes('href="/jokes/animals"'));
      assert.ok(!topics.includes('href="/collections"'));
      const home = await page("/");
      assert.ok(home.includes("JOKE OF THE DAY"));
      assert.ok(home.includes('name="q"'));
      assert.ok(home.includes('property="og:image"'));
      assert.ok(home.includes('name="twitter:card"'));
      assert.ok(!home.includes("Loading JokeZap"));
      const detail = await page("/joke/public-work");
      assert.ok(detail.includes("CreativeWork"));
      assert.ok(detail.includes("BreadcrumbList"));
      assert.ok(detail.includes("/og/public-work"));
      assert.ok(detail.match(/<title>(.*?)<\/title>/s)[1].length < 100);
      const icons = detail.match(/<link[^>]*rel="icon"[^>]*>/g) ?? [];
      assert.equal(icons.length, 1);
      assert.ok(icons[0].includes("/icon.svg"));
      const image = await fetch(origin + "/og/public-work");
      assert.equal(image.status, 200);
      assert.ok(image.headers.get("content-type").includes("image/png"));
      const png = Buffer.from(await image.arrayBuffer());
      assert.equal(png.readUInt32BE(16), 1200);
      assert.equal(png.readUInt32BE(20), 630);
      const download = await fetch(origin + "/og/public-work?download=1");
      assert.ok(
        download.headers.get("content-disposition").includes("attachment"),
      );
      assert.equal(download.status, 200);
      const random = await (
        await fetch(origin + "/api/jokes/random?exclude=public-work")
      ).json();
      assert.equal(random.joke.slug, "second-work");
      const exhausted = await (
        await fetch(
          origin + "/api/jokes/random?exclude=public-work,second-work",
        )
      ).json();
      assert.equal(exhausted.joke, null);
      assert.equal(
        (await fetch(origin + "/api/jokes/random?exclude=a)or(")).status,
        400,
      );
      const suggestions = await (
        await fetch(origin + "/api/jokes/suggestions?q=meeting")
      ).json();
      assert.ok(suggestions.length);
      assert.ok(!suggestions.some((j) => j.slug === "private-animal"));
      const missing = await page("/search?q=missing");
      assert.ok(missing.includes("No jokes found"));
      assert.ok(missing.includes("You might enjoy these instead"));
      const filtered = await (
        await fetch(origin + "/api/jokes?length=quick&tone=office")
      ).json();
      assert.deepEqual(
        filtered.items.map((j) => j.slug),
        ["public-work"],
      );
      const call = calls.findLast(
        (c) =>
          c.path.endsWith("joke_entries") && c.q.get("tone") === "eq.office",
      );
      assert.equal(call.q.get("length_kind"), "eq.quick");
      assert.equal(call.q.get("status"), "eq.published");
      const saved = await (
        await fetch(
          origin + "/api/jokes/saved?slugs=public-work,private-animal",
        )
      ).json();
      assert.deepEqual(
        saved.map((j) => j.slug),
        ["public-work"],
      );
      assert.ok(
        (await fetch(origin + "/admin/setup/reader-sql")).url.includes(
          "/admin/login",
        ),
      );
    } catch (e) {
      throw new Error(e.message + "\n" + log.slice(-3000), { cause: e });
    } finally {
      child.kill();
      await new Promise((resolve) => child.once("exit", resolve));
      await new Promise((resolve) => mock.close(resolve));
    }
  },
);
