import { timingSafeEqual } from "node:crypto";
import { runJobs } from "../../../../lib/delivery/jobs";
export const maxDuration = 60;
async function execute(request: Request) {
  const key = process.env.CRON_SECRET;
  if (!key) return new Response(null, { status: 503 });
  const received = Buffer.from(request.headers.get("authorization") ?? ""),
    expected = Buffer.from(`Bearer ${key}`);
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  )
    return new Response(null, { status: 401 });
  try {
    return Response.json(await runJobs(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Jobs failed." }, { status: 503 });
  }
}
export const GET = execute;
export const POST = execute;
