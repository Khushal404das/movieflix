import Link from "next/link";
import { COLLECTIONS } from "@/lib/collections.mjs";
import { pageMetadata, collectionSchema, jsonLdString } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";

// Index of every list page, so each one is a click away from a crawlable page.

const name = "Movie & TV Show Lists by Genre, Year and Language";
export const metadata = pageMetadata("/watch", name,
  "Choose from popular movies and shows by genre, release year, language or runtime. Find a short film for tonight, a Korean drama or a new anime series.");

export default function WatchIndex() {
  const groups = [...new Set(COLLECTIONS.map((c) => c.group))];
  return (
    <main className="tp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(
        collectionSchema("/watch", name, COLLECTIONS.map(c => ({ name: c.name, href: `/watch/${c.slug}` })))
      ) }} />
      <Breadcrumbs
        trail={[
          { name: "Home", href: "/home" },
          { name: "Lists", href: "/watch" },
        ]}
      />
      <h1 className="tp-title">Movie &amp; TV show lists</h1>
      <p className="tp-overview">
        Choose a genre, year, language or runtime. For a quick movie night, try{" "}
        <Link prefetch={false} href="/watch/movies-under-90-minutes">movies under 90 minutes</Link>.
        Each list ranks titles by TMDB popularity.
      </p>
      {groups.map((g) => (
        <section key={g} className="col-group">
          <h2 className="tp-h2">{g}</h2>
          <ul className="col-links">
            {COLLECTIONS.filter((c) => c.group === g).map((c) => (
              <li key={c.slug}>
                <Link prefetch={false} href={`/watch/${c.slug}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
