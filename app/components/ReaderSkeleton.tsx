export function ReaderSkeleton() {
  return (
    <main className="page-width feed-page" aria-busy="true">
      <div className="reader-skeleton" aria-hidden="true">
        <div />
        <div />
        <div />
      </div>
      <span className="sr-only" role="status">
        Finding your next laugh…
      </span>
    </main>
  );
}
