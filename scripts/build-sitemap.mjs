// Writes public/sitemap.xml before each build (npm "prebuild"), so search
// engines get the sitemap as a static file instead of a page the server has to
// build from ~30 live TMDB requests on every visit.
//
// Lists the main pages, every /watch list, the platform pages, a title page
// for each currently trending, popular and top-rated movie and show, the
// season pages of the most popular shows and the most popular people. No
// <lastmod>: these pages have no reliable "last changed" date, and Google
// ignores sitemaps whose dates are all the same.
//
// Reuse previously generated entity URLs when TMDB is unavailable.

import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLLECTIONS } from "../lib/collections.mjs";

import { SITE_URL } from "../lib/site.mjs";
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

// How many season and person pages to list. New pages go to search engines in
// small batches, so their indexing can be watched before adding more.
const SEASON_SHOWS = 25;
const MAX_SEASON_PAGES = 100;
const PEOPLE_PAGES = 5; // 20 people per page

async function get(path, params = "") {
  const u = `https://api.themoviedb.org/3${path}?api_key=${KEY}&language=en-US${params}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(u, { signal: AbortSignal.timeout(10000) });
      if (res.ok) return await res.json();
    } catch {
      // try again
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

const tmdb = async (path, page) => (await get(path, `&page=${page}`))?.results || [];

const pages = [
  "/",
  "/home",
  "/about",
  "/browse/movie",
  "/browse/tv",
  "/classics",
  "/watch",
  ...COLLECTIONS.map((c) => `/watch/${c.slug}`),
  ...PLATFORMS.flatMap((p) => [`/platform/${p}`, `/platform/${p}?media=tv`]),
];

const requests = [];
for (const [type, path, count] of LISTS) {
  for (let page = 1; page <= count; page++) {
    requests.push(tmdb(path, page).then((results) => results.filter((r) => !r.adult).map((r) => [type, r.id])));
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

// Season pages for the most popular shows, a few shows at a time.
const today = new Date().toISOString().slice(0, 10);
const shows = pages.filter((p) => p.startsWith("/tv/")).slice(0, SEASON_SHOWS);
let seasons = 0;
for (let i = 0; i < shows.length && seasons < MAX_SEASON_PAGES; i += 5) {
  const details = await Promise.all(shows.slice(i, i + 5).map((p) => get(p)));
  for (const show of details) {
    for (const s of show?.seasons || []) {
      if (seasons >= MAX_SEASON_PAGES) break;
      if (s.season_number < 1 || !s.episode_count || !s.air_date || s.air_date > today) continue;
      pages.push(`/tv/${show.id}/season/${s.season_number}`);
      seasons++;
    }
  }
}

// The most popular people.
let people = 0;
for (let page = 1; page <= PEOPLE_PAGES; page++) {
  for (const person of await tmdb("/person/popular", page)) {
    if (!person.id || person.adult || seen.has(`/person/${person.id}`)) continue;
    seen.add(`/person/${person.id}`);
    pages.push(`/person/${person.id}`);
    people++;
  }
}

// Retain the last successful batch for a section if a partial API outage
// would otherwise remove most of its links. Static routes always refresh.
const previous = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
const oldPaths = [...previous.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, loc]) => new URL(loc).pathname);
for (const section of [/^\/(movie|tv)\/\d+$/, /^\/tv\/\d+\/season\/\d+$/, /^\/person\/\d+$/]) {
  const old = oldPaths.filter(path => section.test(path));
  const fresh = pages.filter(path => section.test(path));
  if (fresh.length < old.length * 0.75) {
    console.warn("Sitemap data incomplete, retaining previous URLs for", section);
    pages.push(...old);
  }
}

const urls = [...new Set(pages)].map(path => new URL(path, SITE_URL).href.replaceAll("&", "&amp;"));
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(url => `  <url><loc>${url}</loc></url>`),
  "</urlset>", "",
].join("\n");
writeFileSync(OUT + ".tmp", xml);
renameSync(OUT + ".tmp", OUT);
console.log(`Sitemap ready with ${urls.length} URLs. Retrieved ${titles} titles, ${seasons} seasons and ${people} people.`);
