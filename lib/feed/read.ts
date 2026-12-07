import { connection } from 'next/server';
import { cache } from 'react';
import { jokes as samples, getCategory } from '../jokes';
import { defaultLocale } from '../queue/types';
import { PAGE_SIZE, localFeed, searchTerm, type FeedOptions, type FeedPage, type FeedJoke } from './model';

const fields = 'id,slug,setup,punchline,category,keywords,rating,vote_count,published_at';
export class FeedUnavailable extends Error {}

async function publicRequest(params: URLSearchParams): Promise<FeedJoke[]> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/joke_entries?${params}`, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
    cache: 'no-store', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    console.error('JokeZap feed unavailable', { status: response.status });
    throw new FeedUnavailable('The joke collection is temporarily unavailable. Please try again.');
  }
  return response.json() as Promise<FeedJoke[]>;
}
function configured() { return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY); }

export async function readFeed(options: FeedOptions): Promise<FeedPage> {
  await connection();
  const now = new Date().toISOString();
  const snapshot = options.before && options.before < now ? options.before : now;
  if (options.category && !getCategory(options.category)) throw new Error('Unknown category.');
  if (!configured()) return localFeed(samples, options, snapshot);
  const term = searchTerm(options.query ?? '');
  if (options.query && !term) return { items: [], page: options.page, hasMore: false, snapshot };
  const params = new URLSearchParams({ select: fields, locale: `eq.${defaultLocale}`, status: 'eq.published', published_at: `lte.${snapshot}`,
    order: options.sort === 'popular' ? 'rating.desc,vote_count.desc,published_at.desc,id.desc' : 'published_at.desc,id.desc',
    limit: String(PAGE_SIZE + 1), offset: String((options.page - 1) * PAGE_SIZE) });
  if (options.category) params.set('category', `eq.${options.category}`);
  if (term) params.set('or', `(setup.ilike.*${term}*,punchline.ilike.*${term}*,keywords.cs.{${term}})`);
  try {
    const items = await publicRequest(params);
    return { items: items.slice(0, PAGE_SIZE), hasMore: items.length > PAGE_SIZE, page: options.page, snapshot };
  } catch (error) {
    if (error instanceof FeedUnavailable) throw error;
    throw new FeedUnavailable('The joke collection is temporarily unavailable. Please try again.');
  }
}

export const readJoke = cache(async (slug: string): Promise<FeedJoke | undefined> => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return undefined;
  if (!configured()) return samples.find(item => item.slug === slug);
  await connection();
  const params = new URLSearchParams({ select: fields, locale: `eq.${defaultLocale}`, status: 'eq.published', slug: `eq.${slug}`, limit: '1' });
  return (await publicRequest(params))[0];
});
