import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getDiscover, getGenreList } from "@/lib/tmdb";
import { genreCollection, LEGACY_GENRE_PATHS } from "@/lib/collections.mjs";
import InfinitePlatformGrid from "@/components/InfinitePlatformGrid";

export async function generateMetadata({ params, searchParams }) {
  const isTv = params.type === "tv";
  const genre = searchParams?.genre || "";
  const page = Number(searchParams?.page) || 1;
  const genreName = genre
    ? (await getGenreList(isTv ? "tv" : "movie")).find((g) => String(g.id) === String(genre))?.name
    : "";
  const kind = isTv ? "TV & Web Series" : "Movies";
  const qs = new URLSearchParams({ ...(genre ? { genre } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();
  // A genre that has its own /watch list: that list is the page search engines should show.
  const list = genre ? genreCollection(isTv ? "tv" : "movie", genre) : null;
  return {
    title: genreName ? `${genreName} ${kind}` : `Browse ${kind}`,
    description: genreName
      ? `Browse popular ${genreName.toLowerCase()} ${isTv ? "TV shows and web series" : "movies"} on MovieFlix, sorted by popularity.`
      : `Browse the most popular ${isTv ? "TV shows and web series" : "movies"} on MovieFlix, filterable by genre.`,
    alternates: { canonical: list ? `/watch/${list.slug}` : `/browse/${params.type}${qs ? `?${qs}` : ""}` },
  };
}

export default async function Browse({ params, searchParams }) {
  const { type } = params;
  if (!["movie", "tv"].includes(type)) notFound();

  const page = Number(searchParams.page) || 1;
  const genre = searchParams.genre || "";

  // Old links used genre words (?genre=horror), which TMDB doesn't understand.
  if (genre && !/^\d+$/.test(genre)) {
    permanentRedirect(LEGACY_GENRE_PATHS[String(genre).toLowerCase()] || `/browse/${type}`);
  }

  const [genres, discoverData] = await Promise.all([
    getGenreList(type),
    getDiscover(type, genre, page, "popularity.desc")
  ]);

  const items = discoverData.results || [];
  const totalPages = Math.min(discoverData.total_pages || 1, 500);

  const buildUrl = (targetPage = 1, targetGenre = genre) => {
    const sp = new URLSearchParams();
    if (targetGenre && targetGenre !== "all") sp.set("genre", targetGenre);
    if (targetPage > 1) sp.set("page", targetPage);
    const qs = sp.toString();
    return `/browse/${type}${qs ? `?${qs}` : ""}`;
  };

  const activeGenreName = genres.find((g) => String(g.id) === String(genre) || g.name === genre)?.name;
  const pageTitle = activeGenreName
    ? `${activeGenreName} ${type === "tv" ? "Series" : "Movies"}`
    : (type === "tv" ? "TV Shows & Series" : "Movies");

  return (
    <main className="container-page">
      <div className="page-header-block">
        <div className="page-header-text">
          <h1 className="page-title">{pageTitle}</h1>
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
        initialItems={items}
        initialPage={page}
        totalPages={totalPages}
        providerId=""
        mediaType={type}
        genre={genre}
        sort="popularity.desc"
        platformId=""
      />
    </main>
  );
}
