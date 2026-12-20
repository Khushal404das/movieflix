import Link from "next/link";
import { notFound } from "next/navigation";
import { getSeasonForPage, img } from "@/lib/tmdb";
import {
  seasonMetadata,
  seasonFaqs,
  seasonJsonLd,
  seasonTrail,
  seasonLabel,
  seasonPath,
  personPath,
  playPath,
  longDate,
  whereToWatch,
  jsonLdString,
  clip,
} from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList from "@/components/FaqList";

// One season of a TV show: its episodes, cast, where to watch it and short
// answers, for visitors and search engines looking for "<show> season 2".
// Each episode links to the player.

export const dynamic = "force-dynamic";

const isNumber = (v) => /^\d+$/.test(String(v));

async function load(params) {
  if (!isNumber(params.id) || !isNumber(params.season) || Number(params.season) < 1) return null;
  return getSeasonForPage(params.id, Number(params.season));
}

export async function generateMetadata({ params }) {
  const data = await load(params);
  if (!data) return { title: "Season not found", robots: { index: false } };
  return seasonMetadata(data.show, data.season);
}

export default async function SeasonPage({ params }) {
  const data = await load(params);
  if (!data) notFound();
  const { show, season } = data;

  const n = season.season_number;
  const label = seasonLabel(season);
  const heading = `${show.name} ${label}`;
  const year = (season.air_date || "").slice(0, 4);
  const poster = img(season.poster_path || show.poster_path, "w500");
  const backdrop = img(show.backdrop_path, "w1280");
  const episodes = season.episodes || [];
  const cast = (season.credits?.cast || []).slice(0, 12);
  const rating = season.vote_average > 0 ? Number(season.vote_average).toFixed(1) : null;
  const otherSeasons = (show.seasons || []).filter((s) => s.season_number > 0 && s.season_number !== n);
  const network = show.networks?.[0]?.name;
  const lastAired = [...episodes].reverse().find((e) => e.air_date && e.air_date <= new Date().toISOString().slice(0, 10));
  const faqs = seasonFaqs(show, season);

  const facts = [
    [season.air_date > new Date().toISOString().slice(0, 10) ? "Scheduled premiere" : "Premiered", longDate(season.air_date)],
    ["Episodes", episodes.length || null],
    lastAired && episodes.length > 1 && ["Latest episode", longDate(lastAired.air_date)],
    ["Genres", (show.genres || []).map((g) => g.name).join(", ")],
    network && ["Network", network],
    rating && ["Rating", `${rating}/10 (TMDB)`],
    show.status && ["Series status", show.status],
  ].filter((f) => f && f[1]);

  return (
    <main className="tp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(seasonJsonLd(show, season, faqs)) }} />

      {backdrop && <div className="tp-backdrop" style={{ backgroundImage: `url(${backdrop})` }} aria-hidden="true" />}

      <Breadcrumbs trail={seasonTrail(show, season)} />

      <section className="tp-hero">
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="tp-poster" src={poster} alt={`${heading} poster`} width={300} height={450} />
        )}

        <div className="tp-main">
          <h1 className="tp-title">
            {heading} {year && <span className="tp-year">({year})</span>}
          </h1>

          <div className="tp-badges">
            <span>TV Season</span>
            {rating && <span>★ {rating}</span>}
            {episodes.length > 0 && (
              <span>
                {episodes.length} episode{episodes.length > 1 ? "s" : ""}
              </span>
            )}
            {(show.genres || []).slice(0, 2).map((g) => (
              <span key={g.id}>{g.name}</span>
            ))}
          </div>

          <div className="tp-actions">
            <Link prefetch={false} href={playPath("tv", show.id, n, 1)} className="tp-play">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
              Play S{n} E1
            </Link>
          </div>

          <h2 className="tp-h2">Where to watch {heading}</h2>
          <p className="tp-overview">{whereToWatch("tv", show, season)}</p>

          <p className="catalog-source">
            <a href={`https://www.themoviedb.org/tv/${show.id}/season/${n}`}>Season details on TMDB</a>
            {" · "}<a href={`https://www.themoviedb.org/tv/${show.id}/watch`}>JustWatch listings via TMDB</a>
          </p>
          <h2 className="tp-h2">Overview</h2>
          <p className="tp-overview">
            {season.overview ||
              `${label} of ${show.name}${season.air_date ? ` premiered on ${longDate(season.air_date)}` : ""}${
                episodes.length ? ` and has ${episodes.length} episode${episodes.length > 1 ? "s" : ""}` : ""
              }.`}
          </p>

          <dl className="tp-facts">
            {facts.map(([factLabel, value]) => (
              <div key={factLabel} className="tp-fact">
                <dt>{factLabel}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {episodes.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Episodes</h2>
          <ol className="col-top10">
            {episodes.map((e) => (
              <li key={e.id || e.episode_number} value={e.episode_number}>
                <Link prefetch={false} href={playPath("tv", show.id, n, e.episode_number)}>
                  <strong>{e.name || `Episode ${e.episode_number}`}</strong>
                </Link>
                {(e.air_date || e.runtime > 0) && (
                  <span className="col-rating">
                    {" · "}
                    {[longDate(e.air_date), e.runtime > 0 && `${e.runtime} min`].filter(Boolean).join(" · ")}
                  </span>
                )}
                {e.overview && <p>{clip(e.overview, 220)}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {cast.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Cast</h2>
          <ul className="tp-cast">
            {cast.map((c) => (
              <li key={c.credit_id || c.id}>
                <strong>
                  <Link prefetch={false} href={personPath(c.id)}>{c.name}</Link>
                </strong>
                {c.character && <span>{c.character}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {otherSeasons.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Other seasons of {show.name}</h2>
          <ul className="col-links">
            {otherSeasons.map((s) => (
              <li key={s.id || s.season_number}>
                <Link prefetch={false} href={seasonPath(show.id, s.season_number)}>{s.name || `Season ${s.season_number}`}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Questions about {heading}</h2>
          <FaqList faqs={faqs} />
        </section>
      )}
    </main>
  );
}
