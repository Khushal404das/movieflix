import Link from "next/link";
import { COLLECTIONS } from "@/lib/collections.mjs";

// Index of every list page, so each one is a click away from a crawlable page.

export const metadata = {
  title: "Movie & TV Show Lists – By Genre, Year and Language",
  description:
    "Browse MovieFlix lists of the most popular movies and TV shows by genre, release year and language, from horror movies to K-dramas and Hindi web series.",
  alternates: { canonical: "/watch" },
};

export default function WatchIndex() {
  const groups = [...new Set(COLLECTIONS.map((c) => c.group))];
  return (
    <main className="tp-page">
      <nav className="tp-breadcrumb" aria-label="Breadcrumb">
        <Link href="/home">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Lists</span>
      </nav>
      <h1 className="tp-title">Movie &amp; TV show lists</h1>
      <p className="tp-overview">
        The most popular movies and TV shows on MovieFlix, grouped by genre, release year and language. Every list updates
        several times a day.
      </p>
      {groups.map((g) => (
        <section key={g} className="col-group">
          <h2 className="tp-h2">{g}</h2>
          <ul className="col-links">
            {COLLECTIONS.filter((c) => c.group === g).map((c) => (
              <li key={c.slug}>
                <Link href={`/watch/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
