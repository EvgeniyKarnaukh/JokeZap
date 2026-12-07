import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

test(
  "module HTTP boundaries: voting, consent, member session, webhooks and cron",
  { timeout: 60000 },
  async () => {
    const calls = [];
    let limited = false;
    const id = "00000000-0000-0000-0000-000000000001",
      member = "00000000-0000-0000-0000-000000000002";
    const webhookSecret =
      "whsec_" +
      Buffer.from("local-webhook-secret-32-characters").toString("base64");
    const mock = createServer(async (req, res) => {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const body = raw ? JSON.parse(raw) : null;
      calls.push({ path: req.url, body });
      res.setHeader("content-type", "application/json");
      if (req.url === "/auth/v1/user")
        return res.end(
          JSON.stringify({
            id: member,
            email: "reader@example.test",
            email_confirmed_at: "2026-12-01",
          }),
        );
      if (req.url.startsWith("/rest/v1/joke_site_settings"))
        return res.end('[{"schema_version":2,"delivery_paused":true}]');
      if (req.url.includes("/rpc/joke_check_rate"))
        return res.end(limited ? "false" : "true");
      if (req.url.includes("/rpc/joke_cast_vote"))
        return res.end('{"rating":4,"vote_count":1,"score":4,"revision":1}');
      if (req.url.includes("/rpc/joke_publish_due")) return res.end("0");
      if (req.url.startsWith("/rest/v1/joke_profiles"))
        return res.end(
          JSON.stringify([
            {
              id: member,
              handle: "test-reader",
              display_name: "Reader",
              avatar: "🙂",
            },
          ]),
        );
      return res.end("[]");
    });
    await new Promise((resolve) => mock.listen(3199, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:3200";
    const child = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3200",
      ],
      {
        env: {
          ...process.env,
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3199",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-public",
          SUPABASE_SERVICE_ROLE_KEY: "test-private",
          JOKEZAP_APP_SECRET: "test-app-secret-at-least-thirty-two-characters",
          RESEND_WEBHOOK_SECRET: webhookSecret,
          RESEND_API_KEY: "",
          RESEND_FROM: "",
          CRON_SECRET: "test-cron-secret",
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
        child.on("exit", (c) => reject(new Error(`Dev server exit ${c}`)));
      });
      const post = (path, body, headers = {}) =>
        fetch(origin + path, {
          method: "POST",
          headers: {
            Origin: origin,
            "Content-Type": "application/json",
            ...headers,
          },
          body: JSON.stringify(body),
        });
      assert.equal(
        (
          await post(
            "/api/votes",
            { id, score: 4, revision: 1 },
            { Origin: "https://attacker.example" },
          )
        ).status,
        403,
      );
      assert.equal(
        (await post("/api/votes", { id, score: 9, revision: 1 })).status,
        400,
      );
      const vote = await post("/api/votes", { id, score: 4, revision: 1 });
      assert.equal(vote.status, 200);
      assert.ok(vote.headers.get("set-cookie").includes("HttpOnly"));
      assert.equal((await vote.json()).vote_count, 1);
      assert.equal(
        calls.find((c) => c.path.endsWith("/rpc/joke_cast_vote")).body.p_voter
          .length,
        64,
      );
      limited = true;
      assert.equal(
        (await post("/api/votes", { id, score: 4, revision: 1 })).status,
        429,
      );
      limited = false;
      let count = calls.length;
      assert.equal(
        (await post("/api/analytics", { consent: false })).status,
        204,
      );
      assert.equal(calls.length, count);
      await post("/api/analytics", {
        consent: true,
        id,
        session: member,
        path: "/",
        source: "google",
        campaign: "campaign",
      });
      const event = calls.find(
        (c) => c.path === "/rest/v1/joke_pageviews",
      ).body;
      assert.equal(event.source, "google");
      assert.equal(event.visitor_key.length, 64);
      assert.ok(!("ip" in event));
      count = calls.filter((c) => c.path === "/rest/v1/joke_pageviews").length;
      assert.equal(
        (
          await post("/api/analytics", {
            consent: true,
            id,
            session: member,
            path: "/admin/queue",
          })
        ).status,
        400,
      );
      assert.equal(
        calls.filter((c) => c.path === "/rest/v1/joke_pageviews").length,
        count,
      );
      const session = await post("/api/account/session", {
        token: "test-access-token",
      });
      assert.equal(session.status, 200);
      assert.ok(
        session.headers.get("set-cookie").includes("jokezap_member_session"),
      );
      assert.equal((await fetch(origin + "/api/cron/jobs")).status, 401);
      const jobs = await fetch(origin + "/api/cron/jobs", {
        headers: { Authorization: "Bearer test-cron-secret" },
      });
      assert.equal(jobs.status, 200);
      assert.equal((await jobs.json()).email, "not configured");
      assert.equal((await post("/api/webhooks/resend", {})).status, 400);
      const raw = JSON.stringify({
          type: "email.delivered",
          data: { email_id: "provider-1" },
        }),
        eventId = "msg_test",
        timestamp = String(Math.floor(Date.now() / 1000));
      const sig = createHmac(
        "sha256",
        Buffer.from(webhookSecret.slice(6), "base64"),
      )
        .update(`${eventId}.${timestamp}.${raw}`)
        .digest("base64");
      const hook = await fetch(origin + "/api/webhooks/resend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "svix-id": eventId,
          "svix-timestamp": timestamp,
          "svix-signature": `v1,${sig}`,
        },
        body: raw,
      });
      assert.equal(hook.status, 204);
      assert.equal(
        calls.find((c) => c.path === "/rest/v1/rpc/joke_delivery_event").body
          .p_event,
        eventId,
      );
    } finally {
      child.kill();
      await new Promise((resolve) => child.once("exit", resolve));
      await new Promise((resolve) => mock.close(resolve));
    }
  },
);
