import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JokeFeed } from './JokeFeed';
import { readFeed } from '../../lib/feed/read';
import { pageHref, type FeedOptions, type FeedPage } from '../../lib/feed/model';

export async function FeedSection({ options, base }: { options: FeedOptions; base: string }) {
  let page: FeedPage;
  try { page = await readFeed(options); }
  catch { return <div className="feed-empty" role="alert"><h2>The collection is taking a moment.</h2><p>Please try again shortly.</p><a className="text-link" href={pageHref(base, options.page, options.sort, options.query)}>Reload this page</a></div>; }
  if (!page.items.length && options.page > 1) notFound();
  return <>
    <div className="feed-toolbar">
      <nav className="feed-sorts" aria-label="Sort jokes">
        <Link prefetch={false} href={pageHref(base, 1, 'newest', options.query)} aria-current={options.sort === 'newest' ? 'page' : undefined}>Newest</Link>
        <Link prefetch={false} href={pageHref(base, 1, 'popular', options.query)} aria-current={options.sort === 'popular' ? 'page' : undefined}>Top rated</Link>
      </nav>
      <span>Page {options.page}</span>
    </div>
    {!page.items.length ? <div className="feed-empty"><h2>{options.query ? 'No jokes found.' : 'Good jokes are worth the wait.'}</h2><p>{options.query ? 'Try another word or browse a category.' : 'Our next picks will appear here after publication.'}</p></div> :
      <JokeFeed key={`${base}:${options.page}:${options.sort}:${options.query ?? ''}`} initial={page} options={options} base={base} />}
  </>;
}
