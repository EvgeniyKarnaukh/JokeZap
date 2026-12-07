import Link from "next/link";
import { Brand } from "./Brand";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/jokes">All jokes</Link>
          <Link href="/#topics">Topics</Link>
          <Link href="/collections">Collections</Link>
          <Link href="/account">Account</Link>
        </nav>
        <Link className="header-button" href="/jokes">
          Find a joke <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  );
}
