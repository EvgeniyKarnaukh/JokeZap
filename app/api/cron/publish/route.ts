import { timingSafeEqual } from 'node:crypto';
import { queueRequest } from '../../../../lib/queue/store';
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: 'Scheduler is not configured.' }, { status: 503 });
  const received = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const published = await queueRequest<number>('rpc/joke_publish_due', 'POST', {});
    return Response.json({ published }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: 'Publication failed.' }, { status: 503 }); }
}
