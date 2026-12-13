import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";

test(
  "feed HTTP: pagination, RLS filter, category, search, detail, failure and admin gate",
  { timeout: 60000 },
  async () => {
    const requests = [];
    let fail = false;
    const data = Array.from({ length: 30 }, (_, i) => ({
      id: String(i + 1).padStart(3, "0"),
      slug: `mock-${i + 1}`,
      setup: `Mock joke ${i + 1}?`,
      punchline: `Mock punchline ${i + 1}.`,
      category: i % 2 ? "work" : "animals",
      keywords: ["meeting"],
      rating: 0,
      vote_count: 0,
      published_at: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z`,
    })).reverse();
    const mock = createServer((req, res) => {
      res.setHeader("content-type", "application/json");
      const url = new URL(req.url, "http://localhost");
      const q = url.searchParams;
      requests.push({ q, auth: req.headers.authorization });
      if (fail) {
        res.statusCode = 503;
        return res.end("{}");
      }
      let rows = data.filter(
        (row) =>
          (!q.has("category") || q.get("category") === `eq.${row.category}`) &&
          (!q.has("slug") || q.get("slug") === `eq.${row.slug}`),
      );
      res.setHeader(
        "content-range",
        `0-${Math.max(0, rows.length - 1)}/${rows.length}`,
      );
      const start = Number(q.get("offset") ?? 0);
      rows = rows.slice(start, start + Number(q.get("limit")));
      res.end(JSON.stringify(rows));
    });
    await new Promise((resolve) => mock.listen(3197, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:3198";
    const child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3198",
      ],
      {
        env: {
          ...process.env,
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3197",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-public",
          SUPABASE_SERVICE_ROLE_KEY: "test-private",
          NEXT_PUBLIC_SITE_URL: origin,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    try {
      await new Promise((resolve, reject) => {
        child.stdout.on("data", (d) => {
          if (d.toString().includes("Ready")) resolve();
        });
        child.on("error", reject);
        child.on("exit", (code) =>
          reject(new Error(`Dev server exited ${code}`)),
        );
      });
      const first = await (await fetch(origin + "/api/jokes")).json();
      const next = await (
        await fetch(origin + `/api/jokes?page=2&before=${first.snapshot}`)
      ).json();
      assert.equal(first.items.length, 12);
      assert.equal(next.items.length, 12);
      assert.equal(
        new Set([...first.items, ...next.items].map((j) => j.slug)).size,
        24,
      );
      assert.equal(requests[0].q.get("status"), "eq.published");
      assert.equal(requests[0].q.get("locale"), "eq.en");
      assert.equal(requests[0].q.get("limit"), "13");
      assert.equal(requests[0].auth, "Bearer test-public");
      assert.equal(requests[1].q.get("published_at"), `lte.${first.snapshot}`);
      for (const path of [
        "/api/jokes?page=-1",
        "/api/jokes?sort=bad",
        "/api/jokes?category=missing",
      ])
        assert.equal((await fetch(origin + path)).status, 400);
      const category = await (
        await fetch(origin + "/api/jokes?category=work")
      ).json();
      assert.ok(category.items.every((j) => j.category === "work"));
      await fetch(origin + "/api/jokes?q=meeting&sort=popular");
      assert.equal(
        requests.at(-1).q.get("order"),
        "rating.desc,vote_count.desc,published_at.desc,id.desc",
      );
      assert.ok(requests.at(-1).q.get("or").includes("keywords.cs.{meeting}"));
      const page = await (await fetch(origin + "/jokes?page=2")).text();
      assert.ok(page.includes("Mock joke 18?"));
      assert.ok(!page.includes("Mock joke 30?"));
      assert.ok(page.includes("/jokes?page=3"));
      assert.ok(page.includes("Previous page"));
      assert.ok(page.includes('rel="canonical"'));
      const detail = await (await fetch(origin + "/joke/mock-1")).text();
      assert.ok(detail.includes("Mock joke 1?"));
      const anonymous = await (await fetch(origin + "/admin/queue")).text();
      assert.ok(anonymous.includes("/admin/login"));
      assert.ok(!anonymous.includes('name="setup"'));
      fail = true;
      assert.equal((await fetch(origin + "/api/jokes")).status, 503);
      const unavailable = await (await fetch(origin + "/jokes")).text();
      assert.ok(unavailable.includes("Reload this page"));
      assert.ok(!unavailable.includes("Mock joke 30?"));
    } finally {
      child.kill();
      await new Promise((resolve) => child.once("exit", resolve));
      await new Promise((resolve) => mock.close(resolve));
    }
  },
);
