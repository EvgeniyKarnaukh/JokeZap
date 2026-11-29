import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="JokeZap home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none">
          <path d="M16.6 2.8 6.2 15.4h6.4l-1.2 9.8 10.4-13h-6.4l1.2-9.4Z" fill="currentColor" />
        </svg>
      </span>
      <span>Joke<span className="brand-accent">Zap</span></span>
    </Link>
  );
}
