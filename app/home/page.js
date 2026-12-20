import {
  getTrending,
  getPopular,
  getByGenre,
  getTopRated,
  getAnimeDubbed,
  getKDramas,
  getByLanguage,
  getSouthIndianDubbed,
  getNowPlaying
} from "@/lib/tmdb";

import { preload } from "react-dom";
import { collectionSchema, jsonLdString, pageMetadata, titlePath } from "@/lib/seo";
import NetflixBillboard from "@/components/NetflixBillboard";
import NetflixRow from "@/components/NetflixRow";
import ContinueWatching from "@/components/ContinueWatching";
import StudiosPlatformsRow from "@/components/StudiosPlatformsRow";
import HomeAnnouncement from "@/components/HomeAnnouncement";

export const revalidate = 1800; // 30 minutes dynamic caching

export const metadata = pageMetadata(
  "/home", "Trending Movies, TV Shows & Anime",
  "See this week’s trending films and TV shows. Explore new releases, anime and Korean dramas, then open a title for its cast, synopsis and viewing options."
);

export default async function StreamingHome() {
  // Fetch real dynamic categories concurrently from TMDB
  const [
    trendingAll,
    trendingMovies,
    trendingSeries,
    popularMovies,
    topRatedMovies,
    actionMovies,
    sciFiMovies,
    animeTitles,
    kDramaTitles,
    newReleases,
    hindiMovies,
    hindiSeries,
    southIndianMovies,
    comedyMovies,
    romanceMovies,
    documentaryMovies,
    realityShows,
  ] = await Promise.all([
    getTrending("all", "day"),
    getTrending("movie", "week"),
    getTrending("tv", "week"),
    getPopular("movie"),
    getTopRated("movie"),
    getByGenre("movie", 28),
    getByGenre("movie", 878),
    getAnimeDubbed(1),
    getKDramas(1),
    getNowPlaying(),
    getByLanguage("movie", "hi"),
    getByLanguage("tv", "hi"),
    getSouthIndianDubbed(1),
    getByGenre("movie", 35),
    getByGenre("movie", 10749),
    getByGenre("movie", 99),
    getByGenre("tv", 10764),
  ]);

  // High-res backdrop candidate list for auto-rotating Billboard spotlight (NetMirror style)
  const billboardCandidates = (trendingAll || [])
    .filter((x) => x && x.backdrop && x.title && x.overview)
    .slice(0, 6);

  const billboardItem =
    billboardCandidates[0] ||
    trendingMovies.find((x) => x.backdrop && x.overview && x.overview.length > 30) ||
    trendingAll[0];

  // The hero picture is a CSS background, which the browser finds late; it is
  // the largest thing on the page, so ask for it first.
  const heroImage = billboardItem?.backdrop || billboardItem?.poster;
  if (heroImage) preload(heroImage, { as: "image", fetchPriority: "high" });

  const weekly = [...trendingMovies.slice(0, 10), ...trendingSeries.slice(0, 10)];
  const schema = collectionSchema("/home", "Trending movies and TV shows", weekly.map(item => ({
    name: item.title, href: titlePath(item.type, item.id),
  })));

  return (
    <main className="netflix-home-view">
      <h1 className="catalog-heading">Trending movies and TV shows</h1>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      {billboardItem && (
        <NetflixBillboard
          item={billboardItem}
          items={billboardCandidates.length > 0 ? billboardCandidates : [billboardItem]}
        />
      )}

      {/* 2. Main Streaming Slider Rows */}
      <div className="netflix-rows-stack">
        {/* Telegram / Discord / app notice (the viewer can close it) */}
        <HomeAnnouncement />

        {/* Continue Watching (Local storage client state) */}
        <ContinueWatching />

        {/* Studios & Platforms */}
        <StudiosPlatformsRow />

        {/* Top 10 Movies This Week (Iconic Netflix Giant Numbers) */}
        <NetflixRow
          title="Top 10 Movies This Week"
          items={trendingMovies.slice(0, 10)}
          isTop10={true}
          seeAllHref="/browse/movie"
        />

        {/* Top 10 Series This Week */}
        {trendingSeries?.length > 0 && (
          <NetflixRow
            title="Top 10 Series This Week"
            items={trendingSeries.slice(0, 10)}
            isTop10={true}
            seeAllHref="/browse/tv"
          />
        )}

        {/* Trending Now */}
        <NetflixRow
          title="Trending Now"
          items={trendingAll.slice(0, 15)}
          seeAllHref="/browse/movie"
        />

        {/* Binge-worthy TV & Web Series */}
        <NetflixRow
          title="Binge-worthy TV & Web Series"
          items={trendingSeries.slice(0, 15)}
          seeAllHref="/browse/tv"
        />

        {/* New Releases */}
        {newReleases?.length > 0 && (
          <NetflixRow
            title="New Releases"
            items={newReleases.slice(0, 15)}
            seeAllHref="/browse/movie"
          />
        )}

        {/* Hindi Movies */}
        {hindiMovies?.length > 0 && (
          <NetflixRow
            title="Hindi Movies"
            items={hindiMovies.slice(0, 15)}
            seeAllHref="/watch/hindi-movies"
          />
        )}

        {/* Hindi TV & Web Series */}
        {hindiSeries?.length > 0 && (
          <NetflixRow
            title="Hindi TV & Web Series"
            items={hindiSeries.slice(0, 15)}
            seeAllHref="/watch/hindi-web-series"
          />
        )}

        {/* South Indian Hits */}
        {southIndianMovies?.length > 0 && (
          <NetflixRow
            title="South Indian Hits"
            items={southIndianMovies.slice(0, 15)}
            seeAllHref="/browse/movie"
          />
        )}


        {/* Popular Anime Series */}
        {animeTitles?.length > 0 && (
          <NetflixRow
            title="⚡ Popular Anime Series"
            items={animeTitles.slice(0, 15)}
            seeAllHref="/watch/anime-series"
          />
        )}

        {/* K-Drama & Asian Series */}
        {kDramaTitles?.length > 0 && (
          <NetflixRow
            title="🌟 K-Drama & Asian Series"
            items={kDramaTitles.slice(0, 15)}
            seeAllHref="/watch/korean-dramas"
          />
        )}

        {/* Popular on Prime & Netflix */}
        <NetflixRow
          title="Blockbuster Movies"
          items={popularMovies.slice(0, 15)}
          seeAllHref="/browse/movie"
        />

        {/* Action & Adventure Thrillers */}
        <NetflixRow
          title="Action & Adrenaline"
          items={actionMovies.slice(0, 15)}
          seeAllHref="/watch/action-movies"
        />

        {/* Sci-Fi & Cyberpunk Hits */}
        <NetflixRow
          title="Sci-Fi & Futuristic Worlds"
          items={sciFiMovies.slice(0, 15)}
          seeAllHref="/watch/sci-fi-movies"
        />

        {/* Feel-Good Comedies */}
        {comedyMovies?.length > 0 && (
          <NetflixRow
            title="Feel-Good Comedies"
            items={comedyMovies.slice(0, 15)}
            seeAllHref="/watch/comedy-movies"
          />
        )}

        {/* Romantic Movies */}
        {romanceMovies?.length > 0 && (
          <NetflixRow
            title="Romantic Movies"
            items={romanceMovies.slice(0, 15)}
            seeAllHref="/watch/romantic-movies"
          />
        )}

        {/* Reality TV */}
        {realityShows?.length > 0 && (
          <NetflixRow
            title="Reality TV"
            items={realityShows.slice(0, 15)}
            seeAllHref="/watch/reality-tv-shows"
          />
        )}

        {/* Documentaries */}
        {documentaryMovies?.length > 0 && (
          <NetflixRow
            title="Documentaries"
            items={documentaryMovies.slice(0, 15)}
            seeAllHref="/watch/documentary-movies"
          />
        )}

        {/* Top Rated Masterpieces */}
        <NetflixRow
          title="Top Rated on TMDB"
          items={topRatedMovies.slice(0, 15)}
          seeAllHref="/browse/movie"
        />


      </div>
    </main>
  );
}
