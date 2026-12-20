"use client";

import { useState, useRef } from "react";
import Link from "next/link";

export default function Card({
  href,
  title,
  poster,
  backdrop,
  rating,
  sub,
  quality,
  type = "movie",
  audioBadge,
  isWide = false,
  genres = [],
  runtime,
  seasons,
  number_of_seasons,
  item
}) {
  const cardRef = useRef(null);
  const [imgError, setImgError] = useState(false);

  const handleCardMouseEnter = () => {
    if (href.startsWith("/classics/")) return;
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("movieflix:card-hover", {
        detail: {
          rect,
          item,
          href,
          title,
          poster,
          backdrop,
          rating,
          type,
          genres,
          runtime
        }
      })
    );
  };

  const handleCardMouseLeave = () => {
    window.dispatchEvent(new CustomEvent("movieflix:card-leave"));
  };

  const handleMoreInfoClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("movieflix:open-preview", {
          detail: {
            item,
            type,
            id: item?.id,
            title,
            poster,
            backdrop,
            rating,
            genres,
            href
          }
        })
      );
    }
  };

  const handleCardClick = (e) => {
    if (!href.startsWith("/classics/") && !e.metaKey && !e.ctrlKey && e.button === 0) {
      e.preventDefault();
      handleMoreInfoClick(e);
    }
  };

  // Generate pleasant fallback background colors if image is missing
  const getGradient = (str = "") => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hues = [
      "linear-gradient(145deg, #380d19, #120509)",
      "linear-gradient(145deg, #101d3b, #070e1e)",
      "linear-gradient(145deg, #2a153d, #0d0614)",
      "linear-gradient(145deg, #302008, #140d03)",
      "linear-gradient(145deg, #0d2e24, #04120e)"
    ];
    return hues[Math.abs(hash) % hues.length];
  };

  return (
    <div ref={cardRef} className={`netflix-card-item ${isWide ? "wide-card" : ""}`} onMouseEnter={handleCardMouseEnter} onMouseLeave={handleCardMouseLeave}>
      <Link href={href} prefetch={false} className="netflix-card-link" onClick={handleCardClick}>
        {/* Base Card Poster Display */}
        <div className="netflix-card-media">
          {poster && !imgError ? (
            <img
              src={poster}
              srcSet={poster.startsWith("https://image.tmdb.org/t/p/w500/")
                ? `${poster.replace("/w500/", "/w185/")} 185w, ${poster.replace("/w500/", "/w342/")} 342w, ${poster} 500w`
                : undefined}
              sizes="(max-width: 600px) 38vw, (max-width: 1100px) 22vw, 210px"
              alt={title}
              width={300}
              height={450}
              loading="lazy"
              decoding="async"
              className="netflix-poster-img"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="netflix-fallback-poster" style={{ background: getGradient(title) }}>
              <div className="fallback-inner-content">
                <span className="fallback-media-icon">{type === "tv" ? "📺" : "🎬"}</span>
                <span className="fallback-media-title">{title}</span>
                {sub && <span className="fallback-media-sub">{sub}</span>}
              </div>
            </div>
          )}

          {/* Top Badges */}
          <div className="netflix-card-badge-top">
            {rating && Number(rating) >= 7.8 && (
              <span className="top-rated-tag">TOP RATED</span>
            )}
          </div>

          {/* Base Card Title Overlay & Red Badge for Landscape Cards (NetMirror style) */}
          {isWide && (
            <>
              <div className="netflix-card-base-gradient"></div>
              <div className="netflix-card-base-info">
                <span className="netflix-card-base-title">{title}</span>
                <span className="netflix-card-red-badge">{type === "tv" ? "New Season" : "Recently added"}</span>
              </div>
            </>
          )}
        </div>
      </Link>
    </div>
  );
}

export function TmdbCard({ item, isWide = false }) {
  if (!item) return null;
  const targetHref = `/${item.type || "movie"}/${item.id}`;

  return (
    <Card
      key={(item.type || "m") + item.id}
      href={targetHref}
      title={item.title}
      poster={item.poster}
      backdrop={item.backdrop}
      rating={item.rating}
      quality={item.quality}
      type={item.type}
      audioBadge={item.audioBadge}
      isWide={isWide}
      genres={item.genres}
      runtime={item.runtime}
      seasons={item.seasons}
      number_of_seasons={item.number_of_seasons}
      item={item}
      sub={[
        item.year,
        item.runtime ? `${item.runtime}m` : (item.number_of_seasons ? `${item.number_of_seasons} Season${item.number_of_seasons > 1 ? "s" : ""}` : null)
      ].filter(Boolean).join(" • ")}
    />
  );
}

export const tmdbCard = (x) => <TmdbCard key={(x.type || "m") + x.id} item={x} />;
