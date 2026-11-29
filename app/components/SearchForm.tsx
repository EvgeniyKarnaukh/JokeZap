export function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form className={`search-form ${className}`} action="/search" role="search">
      <label className="sr-only" htmlFor="joke-search">Search jokes</label>
      <span className="search-icon" aria-hidden="true">⌕</span>
      <input id="joke-search" name="q" type="search" placeholder="Search jokes, topics, moods…" />
      <button type="submit">Search</button>
    </form>
  );
}
