"use client";

import { useEffect, useRef } from "react";

/**
 * Cloudflare Turnstile human check for the sign-in dialog.
 *
 * With a real site key (NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY) it shows
 * Cloudflare's own widget, compact on narrow phone screens. Without one it
 * shows nothing, and TURNSTILE_ENABLED tells the sign-in dialog not to wait
 * for it: a box that only looks like Cloudflare's checks nothing, blocks the
 * buttons on phones, and an imitation of Cloudflare is what gets a site
 * flagged as "Deceptive" by Google.
 */
const SITE_KEY = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY;
const TEST_KEYS = ["1x00000000000000000000AA", "0x4AAAAAAFU_uk23MEADXt2t"];
export const TURNSTILE_ENABLED = Boolean(SITE_KEY) && !TEST_KEYS.includes(SITE_KEY);

// Cloudflare's normal widget needs 300px; narrower screens get the compact one.
const NORMAL_WIDGET_WIDTH = 300;

export default function TurnstileWidget({ onVerify, onError, onExpire, resetTrigger = 0 }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  useEffect(() => {
    if (!TURNSTILE_ENABLED) return;
    let isMounted = true;

    const renderWidget = () => {
      if (!window.turnstile || !containerRef.current || !isMounted) return;
      if (widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (_) {}
      }
      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme: "dark",
          size: containerRef.current.offsetWidth < NORMAL_WIDGET_WIDTH ? "compact" : "flexible",
          callback: (token) => {
            if (isMounted && onVerify) onVerify(token);
          },
          "error-callback": () => {
            if (isMounted && onError) onError();
          },
          "expired-callback": () => {
            if (isMounted && onExpire) onExpire();
          },
        });
      } catch (err) {
        console.warn("Turnstile render note:", err);
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (isMounted) renderWidget();
      };
      document.head.appendChild(script);
    }

    return () => {
      isMounted = false;
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (_) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetTrigger]);

  if (!TURNSTILE_ENABLED) return null;
  return <div ref={containerRef} className="turnstile-box" />;
}
