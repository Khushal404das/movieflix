// Writes public/sitemap.xml before each build (npm "prebuild"), so search
// engines get the sitemap as a static file instead of a page the server has to
// build from ~30 live TMDB requests on every visit.
//
// Lists the main pages, every /watch list, the platform pages and a title page
// for each currently trending, popular and top-rated movie and show. No
// <lastmod>: these pages have no reliable "last changed" date, and Google
// ignores sitemaps whose dates are all the same.
//
// Never fails the build: if TMDB can't be reached, the existing file is kept.

import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLLECTIONS } from "../lib/collections.mjs";

const SITE_URL = "https://movieflix.stream";
// Same default key as lib/tmdb.js.
const KEY = process.env.TMDB_API_KEY || "844dba0bfd8f3a4f3799f6130ef9e335";
const OUT = fileURLToPath(new URL("../public/sitemap.xml", import.meta.url));

const PLATFORMS = ["netflix", "prime", "disney", "hbo", "hulu", "appletv", "paramount", "peacock", "crunchyroll", "amc", "mgm", "shudder"];

const LISTS = [
  ["movie", "/trending/movie/week", 3],
  ["tv", "/trending/tv/week", 3],
  ["movie", "/movie/popular", 5],
  ["tv", "/tv/popular", 5],
  ["movie", "/movie/top_rated", 3],
  ["tv", "/tv/top_rated", 3],
  ["movie", "/movie/now_playing", 2],
  ["tv", "/tv/on_the_air", 2],
];

async function tmdb(path, page) {
  const u = `https://api.themoviedb.org/3${path}?api_key=${KEY}&language=en-US&page=${page}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(10000) });
      if (res.ok) return (await res.json()).results || [];
    } catch {
      // try again
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return [];
}

const pages = [
  "/",
  "/home",
  "/browse/movie",
  "/browse/tv",
  "/classics",
  "/watch",
  ...COLLECTIONS.map((c) => `/watch/${c.slug}`),
  ...PLATFORMS.map((p) => `/platform/${p}`),
];

const requests = [];
for (const [type, path, count] of LISTS) {
  for (let page = 1; page <= count; page++) {
    requests.push(tmdb(path, page).then((results) => results.map((r) => [type, r.id])));
  }
}
const seen = new Set();
let titles = 0;
for (const batch of await Promise.all(requests)) {
  for (const [type, id] of batch) {
    const path = `/${type}/${id}`;
    if (!id || seen.has(path)) continue;
    seen.add(path);
    pages.push(path);
    titles++;
  }
}

if (titles === 0 && existsSync(OUT)) {
  console.warn("build-sitemap: TMDB returned no titles; keeping the existing public/sitemap.xml");
} else {
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    pages.map((p) => `  <url><loc>${SITE_URL}${p === "/" ? "" : p}</loc></url>`).join("\n") +
    "\n</urlset>\n";
  writeFileSync(OUT, xml);
  console.log(`build-sitemap: wrote ${pages.length} URLs (${titles} title pages) to public/sitemap.xml`);
}
