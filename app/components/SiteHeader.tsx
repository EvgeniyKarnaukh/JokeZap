import Link from "next/link";
import { Brand } from "./Brand";
import { SearchForm } from "./SearchForm";
import { populatedCollections } from "../../lib/reader/catalog";
import { ThemeToggle } from "./ThemeToggle";
export async function SiteHeader() {
  const collections = await populatedCollections().catch(() => []);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/jokes">All jokes</Link>
          <Link href="/topics">Topics</Link>
          {collections.length > 0 && (
            <Link href="/collections">Collections</Link>
          )}
          <Link href="/saved">Saved</Link>
          <Link href="/submit">Suggest a joke</Link>
        </nav>
        <Link className="header-button" href="/random">
          🎲 Random
        </Link>
        <ThemeToggle />
        <SearchForm className="header-search" />
      </div>
    </header>
  );
}
