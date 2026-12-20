import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDiscover, getGenreList, REGION } from "@/lib/tmdb";
import PlatformPageClient from "./PlatformPageClient";
import InfinitePlatformGrid from "@/components/InfinitePlatformGrid";

import { catalogPage, catalogPath } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import CatalogIndex from "@/components/CatalogIndex";

// TMDB watch provider IDs & brand info
const PLATFORM_MAP = {
  netflix:    { id: 8,    name: "Netflix",       logo: "/platform/Logonetflix.svg",           bg: "rgb(184,29,36)",   logoFilter: "" },
  prime:      { id: 9,    name: "Amazon Prime Video", logo: "/platform/Amazon_Prime_Video_logo.svg", bg: "rgb(15,61,92)",  logoFilter: "" },
  amc:        { id: 526,  name: "AMC+",           logo: "/platform/amc.svg",                  bg: "rgb(58,44,22)",    logoFilter: "" },
  appletv:    { id: 350,  name: "Apple TV+",      logo: "/platform/Apple_TV_logo.svg",         bg: "rgb(28,28,30)",    logoFilter: "brightness(0) invert(1)" },
  crunchyroll:{ id: 283,  name: "Crunchyroll",    logo: "/platform/crunchyroll.svg",           bg: "rgb(122,52,16)",   logoFilter: "" },
  disney:     { id: 337,  name: "Disney+",        logo: "/platform/Disney_logo.svg",           bg: "rgb(26,77,184)",   logoFilter: "" },
  hulu:       { id: 15,   name: "Hulu",           logo: "/platform/Hulu_logo_(2018).svg",      bg: "rgb(12,61,44)",    logoFilter: "" },
  hbo:        { id: 1899, name: "HBO Max",        logo: "/platform/hbo-logo.svg",              bg: "rgb(74,26,120)",   logoFilter: "" },
  mgm:        { id: 34,   name: "MGM+",           logo: "/platform/mgm-logo.svg",              bg: "rgb(61,50,20)",    logoFilter: "" },
  paramount:  { id: 2303, name: "Paramount+",     logo: "/platform/Paramount-_logo.svg",       bg: "rgb(10,58,122)",   logoFilter: "" },
  peacock:    { id: 387,  name: "Peacock",        logo: "/platform/peacock.svg",               bg: "rgb(18,38,28)",    logoFilter: "" },
  shudder:    { id: 99,   name: "Shudder",        logo: "/platform/shudder.svg",               bg: "rgb(92,16,20)",    logoFilter: "" },
};

// Also allow numeric IDs directly
const ID_TO_KEY = Object.fromEntries(
  Object.entries(PLATFORM_MAP).map(([k, v]) => [String(v.id), k])
);

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most popular" },
  { value: "vote_average.desc", label: "Highest rated" },
  { value: "primary_release_date.desc", label: "Newest first" },
  { value: "primary_release_date.asc", label: "Oldest first" },
];

function queryFor(id, searchParams) {
  const platform = Object.hasOwn(ID_TO_KEY, id) ? ID_TO_KEY[id] : id;
  if (!Object.hasOwn(PLATFORM_MAP, platform)) notFound();
  const genre = searchParams.genre || "";
  if (genre && (typeof genre !== "string" || !/^\d+$/.test(genre))) notFound();
  const sort = SORT_OPTIONS.find((s) => s.value === searchParams.sort)?.value || "popularity.desc";
  const type = searchParams.media === "tv" ? "tv" : "movie";
  return { platform, type, genre, sort, page: catalogPage(searchParams.page) };
}

export function generateMetadata({ params, searchParams }) {
  const query = queryFor(params.id, searchParams);
  const { platform, type, page, genre, sort } = query;
  const label = `${type === "tv" ? "TV Shows" : "Movies"} on ${PLATFORM_MAP[platform].name} (${REGION})`;
  const suffix = page > 1 ? ` – Page ${page}` : "";
  return {
    ...pageMetadata(catalogPath(query), label + suffix,
      `Explore ${label}${suffix}. Browse titles by genre, check cast and release dates, and compare viewing options.`),
    ...(genre || sort !== "popularity.desc" ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PlatformPage({ params, searchParams }) {
  const query = queryFor(params.id, searchParams);
  const { type: mediaType, genre, sort, page } = query;
  const platform = PLATFORM_MAP[query.platform];

  const [genres, discoverData] = await Promise.all([
    getGenreList(mediaType),
    getDiscover(mediaType, genre, page, sort, "", String(platform.id)),
  ]);

  const items      = discoverData.results || [];
  const totalPages = Math.min(discoverData.total_pages || 1, 500);

  if (page > totalPages || (genre && genres.length && !genres.some((g) => String(g.id) === genre))) notFound();
  const heading = `${platform.name} — ${mediaType === "tv" ? "TV Shows" : "Movies"}${page > 1 ? ` – Page ${page}` : ""}`;

  return (
    <main className="platform-page">
      {/* ── Header ── */}
      <div className="platform-page-header">
        <div
          className="platform-logo-badge"
          style={{
            background: `linear-gradient(145deg, ${platform.bg} 0%, color-mix(in srgb, ${platform.bg} 60%, #050505 40%) 100%)`,
          }}
        >
          <Image
            src={platform.logo}
            alt={platform.name}
            width={80}
            height={40}
            className="platform-badge-img"
            style={{ filter: platform.logoFilter || undefined }}
            unoptimized
          />
        </div>
        <div className="platform-page-header-text">
          <p className="platform-page-eyebrow">
            {mediaType === "tv" ? "TV CATALOG" : "MOVIE CATALOG"}
          </p>
          <h1 className="platform-page-title">
            {heading}
          </h1>
          <p className="platform-page-subtitle">
            Provider listings for {REGION} from JustWatch via TMDB. Availability may change.{" "}
            <Link prefetch={false} href={catalogPath({ platform: query.platform, type: mediaType === "tv" ? "movie" : "tv" })}>
              Browse {mediaType === "tv" ? "movies" : "TV shows"} →
            </Link>
          </p>
        </div>
      </div>

      {/* ── Filter Bar (client) ── */}
      <PlatformPageClient
        platformId={query.platform}
        currentMedia={mediaType}
        currentSort={sort}
        currentGenre={genre}
        genres={genres}
        sortOptions={SORT_OPTIONS}
        platformName={platform.name}
      />

      {/* ── Infinite Scroll Grid ── */}
      <InfinitePlatformGrid
        key={catalogPath(query)}
        initialItems={items}
        initialPage={page}
        totalPages={totalPages}
        providerId={platform.id}
        mediaType={mediaType}
        genre={genre}
        sort={sort}
        platformId={query.platform}
      />
      <CatalogIndex name={heading} items={items} query={query} />
    </main>
  );
}
