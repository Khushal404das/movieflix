import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getDiscover, getGenreList } from "@/lib/tmdb";
import { genreCollection, LEGACY_GENRE_PATHS } from "@/lib/collections.mjs";
import InfinitePlatformGrid from "@/components/InfinitePlatformGrid";

import { catalogPage, catalogPath } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import CatalogIndex from "@/components/CatalogIndex";

function queryFor(type, searchParams) {
  if (!["movie", "tv"].includes(type)) notFound();
  const page = catalogPage(searchParams.page);
  const genre = searchParams.genre || "";
  if (genre && (typeof genre !== "string" || !/^\d+$/.test(genre))) {
    const legacy = String(genre).toLowerCase();
    permanentRedirect(Object.hasOwn(LEGACY_GENRE_PATHS, legacy) ? LEGACY_GENRE_PATHS[legacy] : `/browse/${type}`);
  }
  return { type, genre, page };
}

export async function generateMetadata({ params, searchParams }) {
  const query = queryFor(params.type, searchParams);
  const { type, genre, page } = query;
  const genreName = genre && (await getGenreList(type)).find((g) => String(g.id) === genre)?.name;
  const kind = type === "tv" ? "TV Shows & Web Series" : "Movies";
  const heading = genreName ? `${genreName} ${kind}` : `Popular ${kind}`;
  return pageMetadata(catalogPath(query), heading + (page > 1 ? ` – Page ${page}` : ""),
    `Browse ${heading} on MovieFlix${page > 1 ? `, page ${page}` : ""}. Explore titles by popularity, view cast details and check streaming options.`);
}

export default async function Browse({ params, searchParams }) {
  const query = queryFor(params.type, searchParams);
  const { type, page, genre } = query;
  const list = genre && genreCollection(type, genre);

  const [genres, discoverData] = await Promise.all([
    getGenreList(type),
    getDiscover(type, genre, page, "popularity.desc")
  ]);

  const items = discoverData.results || [];
  const totalPages = Math.min(discoverData.total_pages || 1, 500);

  if (page > totalPages || (genre && genres.length && !genres.some((g) => String(g.id) === genre))) notFound();
  const buildUrl = (page, genre) => catalogPath({ type, page, genre });

  const activeGenreName = genres.find((g) => String(g.id) === String(genre) || g.name === genre)?.name;
  const pageTitle = activeGenreName
    ? `${activeGenreName} ${type === "tv" ? "Series" : "Movies"}`
    : (type === "tv" ? "TV Shows & Series" : "Movies");

  return (
    <main className="container-page">
      <div className="page-header-block">
        <div className="page-header-text">
          <h1 className="page-title">{pageTitle}{page > 1 ? ` – Page ${page}` : ""}</h1>
          <p className="page-subtitle">
            {list ? <Link prefetch={false} href={`/watch/${list.slug}`}>Explore the top 10 {list.label} →</Link>
              : <Link prefetch={false} href="/watch">Explore lists by genre, year and language →</Link>}
          </p>
        </div>
      </div>

      {/* Genre Filter Chips */}
      <div className="browse-filters-section">
        <div className="filter-chips-wrapper">
          <Link prefetch={false}
            className={`filter-chip ${!genre ? "active" : ""}`}
            href={buildUrl(1, "")}
          >
            All Genres
          </Link>
          {genres.map((g) => (
            <Link prefetch={false}
              key={g.id}
              className={`filter-chip ${String(genre) === String(g.id) ? "active" : ""}`}
              href={buildUrl(1, g.id)}
            >
              {g.name}
            </Link>
          ))}
        </div>
      </div>


      {/* Infinite Scroll Media Grid */}
      <InfinitePlatformGrid
        key={catalogPath(query)}
        initialItems={items}
        initialPage={page}
        totalPages={totalPages}
        providerId=""
        mediaType={type}
        genre={genre}
        sort="popularity.desc"
        platformId=""
      />
      <CatalogIndex name={pageTitle} items={items} query={query} />
    </main>
  );
}
