import Link from "next/link";
import { Brand } from "./Brand";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <Brand />
          <p>A small joke can change the whole day.</p>
        </div>
        <div className="footer-links">
          <Link href="/jokes">Browse jokes</Link>
          <Link href="/#topics">Topics</Link>
          <Link href="/#about">About JokeZap</Link>
        </div>
        <span className="copyright">© JokeZap</span>
      </div>
    </footer>
  );
}
