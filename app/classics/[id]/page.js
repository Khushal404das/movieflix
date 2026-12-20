import { notFound } from "next/navigation";
import Link from "next/link";
import { film, poster } from "@/lib/archive";
import WatchlistButton from "@/components/WatchlistButton";
import CinemaPlayer from "@/components/CinemaPlayer";

import { pageMetadata, clip, jsonLdString, SITE_URL } from "@/lib/seo";

const filmPath = (id) => `/classics/${encodeURIComponent(id)}`;
export async function generateMetadata({ params }) {
  const f = await film(params.id);
  if (!f) return { title: "Film not found", robots: { index: false } };
  return pageMetadata(filmPath(f.id), `${f.title}${f.year ? ` (${f.year})` : ""} – Classic Film`,
    clip(f.description || `Explore ${f.title} from the Internet Archive film collection.`, 158),
    { url: poster(f.id), alt: f.title });
}

export default async function Player({ params }) {
  const f = await film(params.id);
  if (!f) notFound();

  return (
    <div className="title-detail-view">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString({
        "@context": "https://schema.org", "@type": "Movie", name: f.title,
        url: SITE_URL + filmPath(f.id), description: f.description || undefined,
        image: poster(f.id), sameAs: `https://archive.org/details/${encodeURIComponent(f.id)}`,
      }) }} />
      <div className="detail-container">
        <div className="player-wrapper">
          <div className="player-topbar">
            <div className="player-badge">
              <span className="live-dot" />
              <b>{f.title}</b>
              <span className="res-badge">Public Domain</span>
            </div>
          </div>

          <div className="player-screen-container">
            {f.src ? (
              <CinemaPlayer
                src={f.src}
                title={f.title}
                poster={poster(f.id)}
                mimeType="mp4"
              />
            ) : (
              <div className="player-buffering-overlay">
                <div className="stream-spinner" />
                <span className="buffering-text">No playable file found for this title.</span>
                <span className="buffering-subtext">Try another public-domain classic.</span>
              </div>
            )}
          </div>
        </div>

        <section className="detail-info-card">
          <div className="detail-main-column">
            <div className="detail-meta-pills">
              <span className="type-pill">Public Domain Classic</span>
              {f.year && <span className="meta-pill">{f.year}</span>}
              <span className="meta-pill">Free Archive</span>
            </div>

            <h1 className="detail-title">{f.title}</h1>
            <p className="detail-overview">{f.description || "No description available for this historic film."}</p>

            <div className="detail-actions-bar">
              <WatchlistButton
                item={{
                  href: `/classics/${f.id}`,
                  title: f.title,
                  sub: f.year,
                  type: "movie"
                }}
              />
              <a
                href={`https://archive.org/details/${f.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-trailer"
              >
                <span>View on Internet Archive ↗</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
