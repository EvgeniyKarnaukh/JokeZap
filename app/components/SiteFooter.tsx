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
          <a href="/#topics">Topics</a>
          <a href="/#about">About JokeZap</a>
        </div>
        <span className="copyright">© {new Date().getFullYear()} JokeZap</span>
      </div>
    </footer>
  );
}
