import Link from "next/link";
import { notFound } from "next/navigation";
import { tmdb, img } from "@/lib/tmdb";
import { getCollection, relatedCollections } from "@/lib/collections.mjs";
import { SITE_URL, SITE_OG_IMAGE, titlePath, jsonLdString, breadcrumbJsonLd, pageMetadata, clip } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList, { faqPageJsonLd } from "@/components/FaqList";

// Server-rendered list pages (genre, year, language) for search engines and
// AI answer engines: an intro, a ranked top 10, a poster grid, an FAQ and
// links to related lists.

export const revalidate = 21600; // 6 hours

export function generateStaticParams() {
  // Build on the first visit, then cache. A provider outage cannot break the site build.
  return [];
}

async function loadTitles(c) {
  const pages = await Promise.all(
    [1, 2].map((page) => tmdb(`/discover/${c.type}`, { sort_by: "popularity.desc", page, ...c.params }))
  );
  if (!pages[0]?.results) throw new Error("Unable to load collection " + c.slug);
  const seen = new Set();
  return pages
    .flatMap((p) => p?.results || [])
    .filter((x) => x.poster_path && !seen.has(x.id) && seen.add(x.id));
}

export async function generateMetadata({ params }) {
  const c = getCollection(params.slug);
  if (!c) return { title: "Not found", robots: { index: false } };
  const path = `/watch/${c.slug}`;
  // The same TMDB requests as the page, so they are made once.
  const top = (await loadTitles(c)).find((x) => x.backdrop_path);
  const image = top ? { url: img(top.backdrop_path, "w1280"), width: 1280, height: 720, alt: c.name } : SITE_OG_IMAGE;
  return pageMetadata(path, c.title, clip(c.intro, 158), image);
}

const yearOf = (x) => (x.release_date || x.first_air_date || "").slice(0, 4);
const nameOf = (x) => x.title || x.name;

export default async function CollectionPage({ params }) {
  const c = getCollection(params.slug);
  if (!c) notFound();

  const titles = await loadTitles(c);
  const top = titles.slice(0, 10);
  const kind = c.type === "tv" ? "shows" : "movies";
  const url = `${SITE_URL}/watch/${c.slug}`;
  const trail = [
    { name: "Home", href: "/home" },
    { name: c.type === "tv" ? "TV Shows" : "Movies", href: `/browse/${c.type}` },
    { name: c.name, href: `/watch/${c.slug}` },
  ];

  const faqs = [
    top[0] && {
      q: `What are the most popular ${c.label} right now?`,
      a: `The leading titles by TMDB popularity are ${top.slice(0, 5).map(nameOf).join(", ")}.`,
    },
    {
      q: `How are these ${kind} ranked?`,
      a: `MovieFlix sorts matching titles by TMDB popularity. Each entry has a poster and at least ${c.params["vote_count.gte"]} votes on TMDB. The order can change as interest in each title changes.`,
    },
    {
      q: `Do I need an account to watch these ${kind}?`,
      a: `No. Choose Continue as guest to browse MovieFlix and open a title. A listed streaming provider may require a subscription, rental or purchase.`,
    },
  ].filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: c.name,
        description: c.intro,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: top.length,
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          itemListElement: top.map((x, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: SITE_URL + titlePath(c.type, x.id),
            name: nameOf(x),
          })),
        },
      },
      breadcrumbJsonLd(trail),
      faqPageJsonLd(faqs),
    ],
  };

  return (
    <main className="tp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <Breadcrumbs trail={trail} />

      <h1 className="tp-title">{c.name}</h1>
      <p className="tp-overview">{c.intro}</p>
      <p className="catalog-source">
        Ranked using <a href="https://developer.themoviedb.org/docs/popularity-and-trending">TMDB popularity</a>
        {" · "}<Link prefetch={false} href="/about#rankings">How these lists work</Link>
      </p>

      {top.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Top {top.length} {c.label} right now</h2>
          <ol className="col-top10">
            {top.map((x) => (
              <li key={x.id}>
                <Link prefetch={false} href={titlePath(c.type, x.id)}>
                  <strong>{nameOf(x)}</strong>
                  {yearOf(x) && <span> ({yearOf(x)})</span>}
                </Link>
                {x.vote_average > 0 && <span className="col-rating"> · {Number(x.vote_average).toFixed(1)}/10</span>}
                {x.overview && <p>{x.overview.length > 160 ? x.overview.slice(0, x.overview.lastIndexOf(" ", 157)) + "…" : x.overview}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {titles.length > 10 && (
        <section className="tp-section">
          <h2 className="tp-h2">More {c.label}</h2>
          <ul className="tp-related">
            {titles.slice(10).map((x) => (
              <li key={x.id}>
                <Link prefetch={false} href={titlePath(c.type, x.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(x.poster_path, "w342")} alt={`${nameOf(x)} poster`} width={171} height={256} loading="lazy" />
                  <span>{nameOf(x)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="tp-section">
        <h2 className="tp-h2">Questions about {c.label}</h2>
        <FaqList faqs={faqs} />
      </section>

      <section className="tp-section">
        <h2 className="tp-h2">Related lists</h2>
        <ul className="col-links">
          {relatedCollections(c).map((r) => (
            <li key={r.slug}>
              <Link prefetch={false} href={`/watch/${r.slug}`}>{r.name}</Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
