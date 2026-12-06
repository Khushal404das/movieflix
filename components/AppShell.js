"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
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
  const router = useRouter();
  const isVerifyRoute = pathname?.startsWith("/verify");
  const isCinemaRoute = pathname === "/play";
  const isPlayerRoute = Boolean(
    pathname &&
      (pathname === "/play" ||
        pathname.startsWith("/movie/") ||
        pathname.startsWith("/tv/") ||
        pathname.startsWith("/classics/"))
  );
  // Pages anyone can browse without signing in (also what search engines crawl).
  const isBrowseRoute = Boolean(
    pathname &&
      (pathname === "/home" ||
        pathname === "/search" ||
        pathname === "/classics" ||
        pathname.startsWith("/browse/") ||
        pathname === "/watch" ||
        pathname.startsWith("/watch/") ||
        pathname.startsWith("/person/") ||
        pathname.startsWith("/platform/"))
  );
  const isLandingRoute = pathname === "/" || pathname === "/app" || pathname === "/download";
  const { user, loading, openAuthModal } = useAuth();
  const hasPromptedInitialRef = useRef(false);

  const isPublicRoute =
    pathname === "/" ||
    pathname === "/app" ||
    pathname === "/download" ||
    pathname === "/play" ||
    isPlayerRoute ||
    isBrowseRoute ||
    isVerifyRoute;

  // 1. Route Protection: Disallow unauthenticated visitors on /home and other content pages
  useEffect(() => {
    if (loading) return;
    if (isPublicRoute) return;

    if (!user) {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("movieflix_user_session") : null;
        if (!stored) {
          router.replace("/");
          openAuthModal("signin");
        }
      } catch (_) {}
    }
  }, [user, loading, pathname, isPublicRoute, router, openAuthModal]);

  // 2. First-time visit auto-prompt, on the landing page only (a pop-up over
  // browsing pages would block visitors and search engines from the content)
  useEffect(() => {
    if (loading || !isLandingRoute) return;

    if (!user) {
      try {
        const stored = typeof window !== "undefined" ? localStorage.getItem("movieflix_user_session") : null;
        if (!stored && !hasPromptedInitialRef.current) {
          hasPromptedInitialRef.current = true;
          const timer = setTimeout(() => {
            openAuthModal("signin");
          }, 600);
          return () => clearTimeout(timer);
        }
      } catch (_) {}
    }
  }, [user, loading, isLandingRoute, openAuthModal]);

  // 3. Global Click Interception: Never intercept or ask users to login on the player page where movie is playing
  useEffect(() => {
    if (loading || user || isPlayerRoute || isBrowseRoute) return;

    // Check if session is already saved in localStorage
    try {
      const stored = localStorage.getItem("movieflix_user_session");
      if (stored) return;
    } catch (_) {}

    const handleGlobalClick = (e) => {
      // Never ask to login on the player page
      if (isPlayerRoute) return;

      // Allow interactions within player and movie detail components
      if (
        e.target.closest(".title-detail-view") ||
        e.target.closest(".player-wrapper") ||
        e.target.closest(".cinema-player-root") ||
        e.target.closest(".player-screen-container") ||
        e.target.closest(".streaming-player-container")
      ) {
        return;
      }

      // Allow interactions within the authentication modal itself
      if (e.target.closest(".auth-backdrop") || e.target.closest(".auth-modal-card")) {
        return;
      }

      // Allow opening/closing the mobile menu (its links are still guarded)
      if (e.target.closest(".mobile-hamburger") || e.target.closest(".mobile-nav-backdrop")) {
        return;
      }

      // Allow the Join Discord / Telegram links (open in a new tab, no account needed)
      if (e.target.closest(".discord-link") || e.target.closest(".community-link")) {
        return;
      }

      // Allow opening the settings (gear) menu; its Watchlist / Profile links are still guarded
      if (e.target.closest(".settings-menu-trigger")) {
        return;
      }

      // Allow direct APK download links
      if (e.target.closest("a[download]") || e.target.closest('a[href*="/api/download"]')) {
        return;
      }

      // Allow clicking direct movie/tv/classics links to watch without forcing login
      const link = e.target.closest("a");
      if (link && link.href) {
        try {
          const url = new URL(link.href, window.location.origin);
          if (
            url.pathname === "/play" ||
            url.pathname === "/home" ||
            url.pathname === "/search" ||
            url.pathname === "/classics" ||
            url.pathname.startsWith("/browse/") ||
            url.pathname === "/watch" ||
            url.pathname.startsWith("/watch/") ||
            url.pathname.startsWith("/person/") ||
            url.pathname.startsWith("/platform/") ||
            url.pathname.startsWith("/movie/") ||
            url.pathname.startsWith("/tv/") ||
            url.pathname.startsWith("/classics/")
          ) {
            return;
          }
        } catch (_) {}
      }

      // Intercept any click and show login popup directly
      e.preventDefault();
      e.stopPropagation();
      openAuthModal("signin");
    };

    // Use capture phase to intercept before React router or link navigations
    document.addEventListener("click", handleGlobalClick, true);
    return () => {
      document.removeEventListener("click", handleGlobalClick, true);
    };
  }, [user, loading, isPlayerRoute, isBrowseRoute, openAuthModal]);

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
              Your premium cinema & web series streaming hub. Watch the latest blockbuster movies, trending TV shows, and web series in high definition.
            </p>
          </div>

          <div className="footer-links-group">
            <div className="footer-col">
              <h4>Discover</h4>
              <a href="/browse/movie">Trending Movies</a>
              <a href="/browse/tv">Web Series</a>
              <a href="/watch/movies-2026">New Movies 2026</a>
              <a href="/">About MovieFlix</a>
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
      <AuthModal />
      <SessionGuard />
      <TitlePreviewModal />
      <MiniPreviewModal />
    </div>
  );
}
