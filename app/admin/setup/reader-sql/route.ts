import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "../../../../lib/queue/auth";
export async function GET() {
  await requireAdmin();
  const sql = await readFile(
    path.join(process.cwd(), "supabase/migrations/202612130001_reader.sql"),
    "utf8",
  );
  return new Response(sql, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": "attachment; filename=jokezap-reader.sql",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
