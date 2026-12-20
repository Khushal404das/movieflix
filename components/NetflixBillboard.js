"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import WatchlistButton from "./WatchlistButton";

import { titlePath } from "@/lib/paths";

export default function NetflixBillboard({ item, items = [] }) {
  const allItems = items.length > 0 ? items : item ? [item] : [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const current = allItems[currentIdx] || null;
  const goTo = useCallback((idx) => {
    if (idx === currentIdx || isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => { setCurrentIdx(idx); setIsTransitioning(false); }, 400);
  }, [currentIdx, isTransitioning]);

  useEffect(() => {
    if (allItems.length <= 1) return;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentIdx((prev) => (prev + 1) % allItems.length);
        setIsTransitioning(false);
      }, 400);
    }, 8000);
    return () => clearInterval(timer);
  }, [allItems.length]);

  if (!current) return null;

  return (
    <div className="netflix-billboard-hero">
      <div key={currentIdx} className={`billboard-backdrop-img ${isTransitioning ? "billboard-fade-out" : "billboard-fade-in"}`}
        style={{ backgroundImage: `url(${current.backdrop || current.poster})` }} />
      <div className="billboard-vignette-left" />
      <div className="billboard-vignette-bottom" />

      <div className={`billboard-content ${isTransitioning ? "content-fade-out" : "content-fade-in"}`}>
        <div className="billboard-badge-row">
          <span className="n-series-badge">
            <span className="badge-text">{current.type === "tv" ? "SERIES" : "FILM"}</span>
          </span>
          {current.original_language && (
            <span className="ott-platform-badge">
              {new Intl.DisplayNames(["en"], { type: "language" }).of(current.original_language)}
            </span>
          )}
        </div>

        <h2 className="billboard-title">
          <Link prefetch={false} href={titlePath(current.type, current.id)}>{current.title}</Link>
        </h2>
        <div className="billboard-meta-row">
          {current.year && <span className="duration-pill">{current.year}</span>}
          {current.rating && <span className="match-score">★ {current.rating}/10 on TMDB</span>}
          {current.type === "tv" && current.number_of_seasons > 0 && (
            <span className="duration-pill">{current.number_of_seasons} {current.number_of_seasons === 1 ? "season" : "seasons"}</span>
          )}
        </div>

        <p className="billboard-overview">
          {current.overview?.slice(0, 220)}{current.overview?.length > 220 ? "..." : ""}
        </p>

        <div className="billboard-actions">
          <button
            type="button"
            className="btn-netflix-play"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("movieflix:open-preview", {
                    detail: {
                      item: current,
                      type: current.type || "movie",
                      id: current.id,
                      title: current.title,
                      backdrop: current.backdrop,
                      poster: current.poster,
                      rating: current.rating,
                      href: `/${current.type || "movie"}/${current.id}`
                    }
                  })
                );
              }
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>
            <span>Play</span>
          </button>
          <button type="button" className="btn-netflix-info" onClick={() => {
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("movieflix:open-preview", {
                detail: { item: current, type: current.type || "movie", id: current.id, title: current.title, backdrop: current.backdrop, poster: current.poster, rating: current.rating, href: `/${current.type || "movie"}/${current.id}` }
              }));
            }
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
            <span>More Info</span>
          </button>
          <WatchlistButton className="btn-netflix-list" item={{ href: `/${current.type || "movie"}/${current.id}`, title: current.title, poster: current.poster, rating: current.rating, sub: current.year, type: current.type || "movie" }} />
        </div>

        {allItems.length > 1 && (
          <div className="billboard-pagination-dots">
            {allItems.map((_, idx) => (
              <button key={idx} type="button" className={`billboard-dot ${idx === currentIdx ? "active" : ""}`}
                onClick={() => goTo(idx)} aria-label={`View item ${idx + 1}`} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
