"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import AuthModal from "@/components/AuthModal";
import SessionGuard from "@/components/SessionGuard";
import TitlePreviewModal from "@/components/TitlePreviewModal";
import MiniPreviewModal from "@/components/MiniPreviewModal";
import DiscordLink from "@/components/DiscordLink";
import { useAuth } from "@/lib/AuthContext";

export default function AppShell({ children }) {
  const pathname = usePathname();
  const isVerifyRoute = pathname?.startsWith("/verify");
  const isCinemaRoute = pathname === "/play";
  const isPlayerRoute = Boolean(
    pathname &&
      (pathname === "/play" ||
        pathname.startsWith("/movie/") ||
        pathname.startsWith("/tv/") ||
        pathname.startsWith("/classics/"))
  );
  const { user, loading, openAuthModal, isAuthModalOpen } = useAuth();
  const checked = useRef(false);

  useEffect(() => {
    if (loading || checked.current || isVerifyRoute || isPlayerRoute) return;
    checked.current = true;
    // Remember the offer across reloads, including when visitors choose guest mode.
    const key = "movieflix:welcomeSeen";
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // Skip automatic prompts if this browser cannot remember the choice.
      return;
    }
    if (!user && !isAuthModalOpen) openAuthModal("welcome");
  }, [loading, user, isVerifyRoute, isPlayerRoute, isAuthModalOpen, openAuthModal]);

  if (isVerifyRoute) {
    return (
      <div className="verification-isolated-viewport">
        {children}
      </div>
    );
  }

  if (isCinemaRoute) {
    return <>{children}</>;
  }

  return (
    <div className="site-wrapper">
      <Header />
      <div className="content-container">{children}</div>
      <footer className="site-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <div className="footer-logo">
              MOVIE<span className="accent">FLIX</span>
            </div>
            <p className="footer-desc">
              Find movies and TV series by genre, language and year. Check the cast, explore episode guides and compare viewing options.
            </p>
          </div>

          <div className="footer-links-group">
            <div className="footer-col">
              <h4>Discover</h4>
              <a href="/browse/movie">Trending Movies</a>
              <a href="/browse/tv">Web Series</a>
              <a href="/watch/movies-under-90-minutes">Movies Under 90 Minutes</a>
              <a href="/about">About MovieFlix</a>
              <a href="/list">My Watchlist</a>
              <a href="/profile">My Account</a>
            </div>
            <div className="footer-col">
              <h4>Top Genres</h4>
              <a href="/watch/action-movies">Action Movies</a>
              <a href="/watch/horror-movies">Horror Movies</a>
              <a href="/watch/korean-dramas">Korean Dramas</a>
              <a href="/watch/hindi-movies">Hindi Movies</a>
              <a href="/watch/anime-series">Anime Series</a>
              <a href="/watch">All Lists</a>
            </div>
            <div className="footer-col">
              <h4>Apps & Devices</h4>
              <a href="/app">Apple iOS (iPhone/iPad)</a>
              <a href="/app">Android Native (.APK)</a>
              <a href="/home">Web Browser Player</a>
              <a href="/download">All Platforms</a>
            </div>
            <div className="footer-col">
              <h4>Community</h4>
              <DiscordLink className="discord-link--footer" />
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span className="copy-text">&copy; {new Date().getFullYear()} MovieFlix. All rights reserved.</span>
        </div>
      </footer>
      <MobileNav />
      {isAuthModalOpen && <AuthModal />}
      <SessionGuard />
      <TitlePreviewModal />
      <MiniPreviewModal />
    </div>
  );
}
