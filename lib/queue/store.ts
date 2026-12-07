import { QueueEntry, PublicationSettings } from './types';

export function queueConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

// Server module: never import into a client component.
export async function queueRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Queue database is not configured.');
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method, cache: 'no-store',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    // Do not expose credentials, SQL details, or the database response to visitors.
    console.error('JokeZap queue request failed', response.status);
    throw new Error('Queue request failed. Check the migration and database connection.');
  }
  const text = await response.text();
  return text ? JSON.parse(text) as T : undefined as T;
}

export async function getQueue() {
  return queueRequest<QueueEntry[]>('joke_entries?status=eq.queued&order=queue_position.asc,id.asc&limit=200');
}
export async function getPublicationSettings() {
  const rows = await queueRequest<PublicationSettings[]>('joke_publication_settings?id=eq.true&select=paused,batch_size,interval_minutes,next_run_at');
  if (!rows[0]) throw new Error('Run the queue migration before using this page.');
  return rows[0];
}
