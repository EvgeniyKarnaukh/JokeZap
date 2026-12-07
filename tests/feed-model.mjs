import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localFeed, parseFeedOptions, pageHref, searchTerm, PAGE_SIZE } from '../lib/feed/model.ts';

test('numbered pages are disjoint, deterministic and exclude later publications', () => {
  const all = Array.from({ length: 28 }, (_, i) => ({ id: String(i).padStart(3, '0'), slug: `joke-${i}`, setup: 'A joke', punchline: 'A punchline', category: i % 2 ? 'work' : 'animals', published_at: '2026-01-01T00:00:00.000Z' }));
  all.push({ ...all[0], id: 'later', slug: 'later', published_at: '2027-01-01T00:00:00.000Z' });
  const options = { page: 1, sort: 'newest' };
  const first = localFeed(all, options, '2026-12-01T00:00:00.000Z');
  const second = localFeed(all, { ...options, page: 2 }, first.snapshot);
  assert.equal(first.items.length, PAGE_SIZE); assert.equal(first.hasMore, true);
  assert.equal(second.items.length, PAGE_SIZE); assert.equal(second.hasMore, true);
  assert.equal(new Set([...first.items, ...second.items].map(joke => joke.slug)).size, PAGE_SIZE * 2);
  assert.equal(localFeed(all, { ...options, page: 3 }, first.snapshot).hasMore, false);
  assert.ok(!first.items.some(joke => joke.slug === 'later'));
  const animals = localFeed(all, { ...options, category: 'animals' }, first.snapshot);
  assert.ok(animals.items.every(joke => joke.category === 'animals'));
});
test('search includes keywords; top-rated uses existing scores and vote counts only', () => {
  const all = [
    { slug: 'a', setup: 'One', punchline: '', category: 'work', keywords: ['meetings'], rating: 4, vote_count: 7 },
    { slug: 'b', setup: 'Two', punchline: '', category: 'work', rating: 4, vote_count: 20 },
    { slug: 'c', setup: 'Three', punchline: '', category: 'work', rating: 0, vote_count: 0 },
  ];
  const before = '2026-12-01T00:00:00.000Z';
  assert.deepEqual(localFeed(all, { page: 1, sort: 'newest', query: 'meetings' }, before).items.map(j => j.slug), ['a']);
  assert.deepEqual(localFeed(all, { page: 1, sort: 'popular' }, before).items.map(j => j.slug), ['b', 'a', 'c']);
  assert.equal(localFeed(all, { page: 1, sort: 'newest', query: ',()' }, before).items.length, 0);
});
test('filter grammar is controlled and pagination links never contain timestamps', () => {
  for (const q of ['page=0', 'page=-1', 'page=1.5', 'page=100000', 'sort=sql', 'before=invalid', 'category=a,b']) assert.throws(() => parseFeedOptions(new URLSearchParams(q)));
  assert.equal(searchTerm('cat),or=(status.eq.queued'), 'cat or status eq queued');
  assert.equal(pageHref('/jokes/work', 2, 'newest'), '/jokes/work?page=2');
  assert.equal(pageHref('/search', 2, 'popular', 'office'), '/search?page=2&sort=popular&q=office');
});
