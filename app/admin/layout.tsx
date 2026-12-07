import Link from "next/link";
import type { ReactNode } from "react";
export const metadata = { robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <nav className="page-width admin-nav" aria-label="Administration">
        {[
          ["/admin", "Overview"],
          ["/admin/queue", "Queue"],
          ["/admin/review", "Quality review"],
          ["/admin/submissions", "Suggestions"],
          ["/admin/categories", "Categories"],
          ["/admin/collections", "Collections"],
          ["/admin/subscribers", "Subscribers"],
          ["/admin/newsletters", "Newsletters"],
          ["/admin/setup", "Setup"],
        ].map(([href, label]) => (
          <Link key={href} href={href} prefetch={false}>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
