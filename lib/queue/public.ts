import { cache } from 'react';
import { connection } from 'next/server';
import { jokes as sampleJokes, type Joke } from '../jokes';
import { defaultLocale } from './types';

// Public reads use the public key and RLS; queued content is never sent to readers.
export const publishedJokes = cache(async (): Promise<Joke[]> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return sampleJokes;
  // The live clock and collection belong to the incoming request, not the build.
  await connection();
  const response = await fetch(`${url}/rest/v1/joke_entries?select=slug,setup,punchline,category,keywords,rating,vote_count&locale=eq.${defaultLocale}&status=eq.published&published_at=lte.${encodeURIComponent(new Date().toISOString())}&order=published_at.desc,id.desc&limit=1000`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store',
  });
  if (!response.ok) {
    console.error('JokeZap public collection unavailable', response.status);
    // Never substitute sample jokes for a configured, but broken, live database.
    return [];
  }
  return response.json() as Promise<Joke[]>;
});
