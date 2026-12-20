// Usage: npm run check:seo -- http://localhost:3100
// Read the HTTP response without running page scripts. Never call the player.
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { SITE_URL } from "../lib/site.mjs";
import { COLLECTIONS } from "../lib/collections.mjs";

const base = new URL(process.argv[2] || "http://localhost:3000");
const absolute = path => new URL(path, SITE_URL).href;
async function get(path, status = 200) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual",
    headers: { referer: new URL("/home", base).href },
    signal: AbortSignal.timeout(90000),
  });
  assert.equal(response.status, status, path + " HTTP " + response.status);
  return response.text();
}
const sitemap = new JSDOM(await get("/sitemap.xml"), { contentType: "application/xml" }).window.document;
const urls = [...sitemap.querySelectorAll("loc")].map(el => el.textContent);
assert.equal(urls.length, new Set(urls).size, "Duplicate sitemap URL");
for (const url of urls) {
  const u = new URL(url);
  assert.equal(u.origin, SITE_URL);
  assert(!/^\/(api|verify2?|play|profile|list|search|download|app)(\/|$)/.test(u.pathname), url);
  assert(!u.search || /^\/platform\/[^/]+\?media=tv$/.test(u.pathname + u.search), url);
}
for (const path of ["/", "/about", "/home", "/watch", ...COLLECTIONS.map(c => "/watch/" + c.slug)]) {
  assert(urls.includes(absolute(path)), "Missing " + path);
}
assert((await get("/robots.txt")).includes("Sitemap: " + SITE_URL + "/sitemap.xml"));
assert((await get("/llms.txt")).includes(absolute("/about")));
console.log("Sitemap, robots and guide OK,", urls.length, "unique URLs");

const checks = [
  ["/", "FAQPage"], ["/about", "AboutPage"], ["/home", "CollectionPage"],
  ["/watch", "CollectionPage"], ["/watch/movies-under-90-minutes", "CollectionPage"],
  ["/watch/horror-movies", "FAQPage"],
  ["/browse/movie", "CollectionPage"], ["/browse/movie?genre=28&page=2", "CollectionPage"],
  ["/browse/tv?page=2", "CollectionPage"], ["/platform/8?media=tv", "CollectionPage", "/platform/netflix?media=tv"],
  ["/platform/netflix?page=2", "CollectionPage"],
  ["/movie/550", "Movie"], ["/tv/1396", "TVSeries"], ["/tv/1396/season/1", "TVSeason"], ["/person/287", "Person"],
  ["/classics", "WebSite"], ["/classics/TheStranger_0", "Movie"], ["/classics?page=2", "WebSite"],
  ...["/profile", "/list", "/verify", "/verify2", "/search?q=test", "/play?id=550&type=movie&title=test&poster=test",
      "/classics?q=test", "/platform/netflix?sort=vote_average.desc"].map(path => [path, "noindex"]),
];

async function check([path, expected, canonical = path]) {
  const dom = new JSDOM(await get(path));
  try {
    const doc = dom.window.document;
    const meta = selector => doc.querySelector("meta[" + selector + "]")?.content || "";
    const robots = meta('name="robots"');
    if (expected === "noindex") return assert.match(robots, /noindex/);
    assert.doesNotMatch(robots, /noindex/);
    assert.equal(doc.querySelectorAll("h1").length, 1, "H1 count");
    assert.equal(doc.querySelectorAll('link[rel="canonical"]').length, 1);
    assert.equal(doc.querySelector('link[rel="canonical"]').href, absolute(canonical));
    assert.equal(new URL(meta('property="og:url"')).href, absolute(canonical));
    assert(meta('property="og:image"').startsWith("https://"), "OG image");
    assert(meta('name="twitter:image"').startsWith("https://"), "Twitter image");
    assert(meta('name="description"').length > 0 && doc.title.includes("MovieFlix"), "Page metadata");
    const nodes = [...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(el => {
      const graph = JSON.parse(el.textContent);
      return graph["@graph"] || [graph];
    });
    assert(nodes.some(node => node["@type"] === expected), "Missing " + expected);
    const links = new Set([...doc.querySelectorAll('a[href]')].map(a => absolute(a.getAttribute("href"))));
    for (const node of nodes) {
      if (node["@type"] === "FAQPage") {
        const pairs = [...doc.querySelectorAll("details")].map(d => [d.querySelector("summary")?.textContent, d.querySelector("p")?.textContent]);
        for (const q of node.mainEntity) assert(pairs.some(([name, text]) => name === q.name && text === q.acceptedAnswer.text), q.name);
      }
      if (node["@type"] === "CollectionPage") {
        assert(node.mainEntity?.numberOfItems > 0, "Empty collection");
        for (const item of node.mainEntity.itemListElement) assert(links.has(item.url), "Missing link " + item.url);
      }
    }
    if (path.includes("page=2")) assert(doc.querySelector("a[rel=prev], .pagination-bar a"), "Missing previous page");
    if (path === "/browse/movie") assert(links.has(absolute("/browse/movie?page=2")), "Missing next page");
    if (path.startsWith("/movie/") || expected === "TVSeries") assert(doc.querySelector('a[href^="/play?"]'), "Missing Play link");
  } finally {
    dom.window.close();
  }
}

let failed = 0;
for (const test of checks) {
  try { await check(test); console.log("OK", test[0]); }
  catch (error) { console.error("FAIL", test[0], error.message); failed++; }
}
for (const path of ["/browse/movie?page=501", "/movie/invalid", "/watch/nonexistent-list"]) {
  try { await get(path, 404); console.log("OK 404", path); }
  catch (error) { console.error(error.message); failed++; }
}
if (failed) process.exitCode = 1;
