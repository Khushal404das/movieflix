import Link from "next/link";
import { classics, poster } from "@/lib/archive";
import Card from "@/components/Card";

import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";

function pageFor(raw) {
  const page = Number(raw ?? 1);
  if (!Number.isSafeInteger(page) || page < 1) notFound();
  return page;
}

export function generateMetadata({ searchParams }) {
  const page = pageFor(searchParams.page);
  const suffix = page > 1 ? ` – Page ${page}` : "";
  return {
    ...pageMetadata(page > 1 ? `/classics?page=${page}` : "/classics", "Classic Films from the Internet Archive" + suffix,
      "Explore vintage films from the Internet Archive, sorted by downloads. Search the collection by title and view the original archive records."),
    ...(searchParams.q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function Classics({ searchParams }) {
  const q = String(searchParams.q || "").trim();
  const page = pageFor(searchParams.page);
  const { docs, total } = await classics({ q, page });
  if (total && (page - 1) * 24 >= total) notFound();
  const href = (p) => !q && p === 1 ? "/classics" : `/classics?${new URLSearchParams({ ...(q ? { q } : {}), page: p })}`;

  return (
    <main className="container-page">
      <div className="page-header-block">
        <span className="page-category-tag">Public Domain Film Archive</span>
        <h1 className="page-title">Free Vintage & Classic Films{page > 1 ? ` – Page ${page}` : ""}</h1>
        <p className="page-subtitle">
          Legendary historical feature films, silent cinema, film noir, and golden age masterpieces hosted by the Internet Archive.
        </p>
      </div>

      <div className="classics-search-bar">
        <form className="search-form" action="/classics" method="GET">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.3-4.3"/>
          </svg>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search classic films (e.g. Chaplin, Horror, Noir)..."
            aria-label="Search classics"
            className="search-input"
          />
        </form>
      </div>

      {docs?.length ? (
        <div className="media-grid">
          {docs.map((d) => (
            <Card
              key={d.id}
              href={`/classics/${d.id}`}
              title={d.title}
              sub={d.year || "Classic"}
              poster={poster(d.id)}
              rating="Archive"
              quality="Classic"
            />
          ))}
        </div>
      ) : (
        <div className="empty-state-box">
          <p>No classic films found. Try a different search keyword.</p>
          <Link prefetch={false} href="/classics" className="btn-primary">View All Classics</Link>
        </div>
      )}

      {total > 24 && (
        <div className="pagination-bar">
          {page > 1 && (
            <Link prefetch={false} className="page-btn ghost" href={href(page - 1)}>
              &larr; Previous Page
            </Link>
          )}
          <span className="page-indicator">Page {page}</span>
          {page * 24 < total && (
            <Link prefetch={false} className="page-btn primary" href={href(page + 1)}>
              Next Page &rarr;
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
