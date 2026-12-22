// Saves finished pages in Cloudflare's cache and answers repeat visits from
// there, so Next.js (the CPU-heavy part) only runs when a page is new or old.
//
// A saved page is "fresh" for a while. After that it is still served at once,
// and a new copy is built after the visitor has their answer.

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const KEEP = 7 * DAY; // how long an old copy may still be served
const NOT_FOUND_FRESH = HOUR;

// Only these paths are saved. Anything about a visitor (/api/session,
// /api/verify-turnstile, /verify) and /api/download is left out on purpose.
const RULES = [
  [/^\/home$/, 30 * MINUTE],
  [/^\/(browse|platform)\/[^/]+$/, HOUR],
  [/^\/(search|api\/search|api\/platform)$/, HOUR],
  [/^\/watch(\/[^/]+)?$/, 6 * HOUR],
  [/^\/api\/(title|episodes)$/, 6 * HOUR],
  [/^\/(movie|person)\/[^/]+$/, DAY],
  [/^\/tv\/[^/]+(\/season\/[^/]+)?$/, DAY],
  [/^\/classics(\/[^/]+)?$/, DAY],
  [/^\/play$/, DAY],
  [/^\/(|app|download|list|profile|robots\.txt)$/, DAY],
];

// Pages whose answer depends on whether the visitor clicked a link inside the
// site (see lib/fromSite.js).
const TITLE_PAGE = /^\/(movie|tv)\/[^/]+$/;

// Request headers that change what Next.js sends back.
const NEXT_HEADERS = ["rsc", "next-router-state-tree", "next-router-prefetch", "next-url"];

// Ad and share tags that never change the page.
const TRACKING = /^(utm_.*|fbclid|gclid|gbraid|wbraid|msclkid|ttclid|igshid|igsh|_rsc)$/i;

export function freshSeconds(pathname) {
  const rule = RULES.find(([pattern]) => pattern.test(pathname));
  return rule ? rule[1] : 0;
}

export function cleanUrl(requestUrl) {
  const url = new URL(requestUrl);
  for (const name of [...url.searchParams.keys()]) {
    if (TRACKING.test(name)) url.searchParams.delete(name);
  }
  url.searchParams.sort();
  url.hash = "";
  return url;
}

export function cameFromInside(request, url) {
  if (!TITLE_PAGE.test(url.pathname)) return false;
  try {
    return new URL(request.headers.get("referer")).host === url.host;
  } catch {
    return false;
  }
}

async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

// One key per page, per kind of answer, per deployment. The deployment is
// included because a page links to script files that only that deployment has.
export async function cacheKey(request, url, version) {
  const next = NEXT_HEADERS.map((name) => request.headers.get(name) || "");
  const kind = next.some(Boolean) ? await sha256(next.join("\n")) : "html";
  const key = new URL(url);
  key.searchParams.set("__mf", `${version}.${cameFromInside(request, url) ? "in" : "out"}.${kind}`);
  return new Request(key);
}

const SAVED_AT = "x-mf-saved-at";
const FRESH_FOR = "x-mf-fresh-for";
const BROWSER_CACHE = "x-mf-cache-control";
const VARY = "x-mf-vary";

function canSave(response) {
  return [200, 307, 308, 404].includes(response.status) && !response.headers.has("set-cookie");
}

// lib/tmdb.js and lib/archive.js count failed lookups here. If the count moved
// while a page was being built, the page may be missing content: don't save it.
const failures = () => globalThis.__mfDataFailures || 0;

async function save(cache, key, response, fresh, failuresBefore) {
  const body = await response.arrayBuffer();
  if (failures() !== failuresBefore) return;
  const headers = new Headers(response.headers);
  headers.set(BROWSER_CACHE, headers.get("cache-control") || "");
  headers.set("cache-control", `public, max-age=${KEEP}`);
  headers.set(SAVED_AT, String(Date.now()));
  headers.set(FRESH_FOR, String(response.status === 404 ? Math.min(fresh, NOT_FOUND_FRESH) : fresh));
  headers.set(VARY, headers.get("vary") || "");
  headers.delete("vary"); // the key already covers it; visitors get it back
  await cache.put(key, new Response(body, { status: response.status, headers }));
}

function fromCache(saved, state, isHead) {
  const headers = new Headers(saved.headers);
  const original = headers.get(BROWSER_CACHE);
  if (original) headers.set("cache-control", original);
  else headers.delete("cache-control");
  if (headers.get(VARY)) headers.set("vary", headers.get(VARY));
  for (const name of [SAVED_AT, FRESH_FOR, BROWSER_CACHE, VARY, "age", "cf-cache-status"]) headers.delete(name);
  headers.set("x-page-cache", state);
  return new Response(isHead ? null : saved.body, { status: saved.status, headers });
}

const refreshing = new Set();

// render(request) builds the page with Next.js.
export async function withPageCache(request, ctx, version, render, cache = caches.default) {
  const isHead = request.method === "HEAD";
  const url = cleanUrl(request.url);
  const fresh = freshSeconds(url.pathname);
  if (!fresh || !version || (request.method !== "GET" && !isHead)) return render(request);

  let key;
  let saved;
  try {
    key = await cacheKey(request, url, version);
    saved = await cache.match(key);
  } catch (err) {
    console.error("Page cache read failed:", err?.message || err);
    return render(request);
  }

  // Build from the cleaned address and without cookies, so nothing about this
  // visitor can end up in a copy other people get.
  const build = () => {
    const headers = new Headers(request.headers);
    headers.delete("cookie");
    return render(new Request(url, { method: "GET", headers }));
  };

  if (saved) {
    const age = (Date.now() - Number(saved.headers.get(SAVED_AT))) / 1000;
    if (age < Number(saved.headers.get(FRESH_FOR))) return fromCache(saved, "hit", isHead);
    if (!refreshing.has(key.url)) {
      refreshing.add(key.url);
      const before = failures();
      ctx.waitUntil(
        // A short wait lets the visitor's answer go out first.
        new Promise((done) => setTimeout(done, 50))
          .then(build)
          .then((response) => (canSave(response) ? save(cache, key, response, fresh, before) : response.body?.cancel()))
          .catch((err) => console.error("Page refresh failed:", err?.message || err))
          .finally(() => refreshing.delete(key.url))
      );
    }
    return fromCache(saved, "stale", isHead);
  }

  if (isHead) return render(request);

  const before = failures();
  const response = await build();
  if (!canSave(response)) return response;
  ctx.waitUntil(
    save(cache, key, response.clone(), fresh, before).catch((err) =>
      console.error("Page cache write failed:", err?.message || err)
    )
  );
  const headers = new Headers(response.headers);
  headers.set("x-page-cache", "miss");
  return new Response(response.body, { status: response.status, headers });
}
