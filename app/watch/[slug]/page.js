import Link from "next/link";
import { notFound } from "next/navigation";
import { tmdb, img } from "@/lib/tmdb";
import { COLLECTIONS, getCollection, relatedCollections } from "@/lib/collections.mjs";
import { SITE_URL, titlePath, jsonLdString } from "@/lib/seo";

// Server-rendered list pages (genre, year, language) for search engines and
// AI answer engines: an intro, a ranked top 10, a poster grid, an FAQ and
// links to related lists.

export const revalidate = 21600; // 6 hours

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

async function loadTitles(c) {
  const pages = await Promise.all(
    [1, 2].map((page) => tmdb(`/discover/${c.type}`, { sort_by: "popularity.desc", page, ...c.params }))
  );
  const seen = new Set();
  return pages
    .flatMap((p) => p?.results || [])
    .filter((x) => x.poster_path && !seen.has(x.id) && seen.add(x.id));
}

export async function generateMetadata({ params }) {
  const c = getCollection(params.slug);
  if (!c) return { title: "Not found", robots: { index: false } };
  const path = `/watch/${c.slug}`;
  return {
    title: c.title,
    description: c.intro.slice(0, 158),
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, title: `${c.name} | MovieFlix`, description: c.intro },
  };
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

  const faqs = [
    top[0] && {
      q: `What are the most popular ${c.label} right now?`,
      a: `Right now the most watched are ${top.slice(0, 5).map(nameOf).join(", ")}. The list on this page updates every few hours.`,
    },
    {
      q: `Can I watch ${c.label} for free?`,
      a: `Yes. Every title on this page can be watched on MovieFlix for free, in the browser or in the Android app, with no subscription.`,
    },
    {
      q: `Do I need an account to watch these ${kind}?`,
      a: `No. You can press Play without signing in. A free account adds My List and saves your Continue Watching progress.`,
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
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: c.type === "tv" ? "TV Shows" : "Movies", item: `${SITE_URL}/browse/${c.type}` },
          { "@type": "ListItem", position: 3, name: c.name, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return (
    <main className="tp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <nav className="tp-breadcrumb" aria-label="Breadcrumb">
        <Link href="/home">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/browse/${c.type}`}>{c.type === "tv" ? "TV Shows" : "Movies"}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{c.name}</span>
      </nav>

      <h1 className="tp-title">{c.name}</h1>
      <p className="tp-overview">{c.intro}</p>

      {top.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Top 10 {c.label} right now</h2>
          <ol className="col-top10">
            {top.map((x) => (
              <li key={x.id}>
                <Link href={titlePath(c.type, x.id)}>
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
                <Link href={titlePath(c.type, x.id)}>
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
        <div className="landing-faq-list">
          {faqs.map(({ q, a }) => (
            <details key={q} className="landing-faq-item">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="tp-section">
        <h2 className="tp-h2">Related lists</h2>
        <ul className="col-links">
          {relatedCollections(c).map((r) => (
            <li key={r.slug}>
              <Link href={`/watch/${r.slug}`}>{r.name}</Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
