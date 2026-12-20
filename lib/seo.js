// Shared SEO helpers: site address, page metadata, breadcrumb trails and
// structured data (JSON-LD) for title, season and person pages.

import { img, REGION } from "@/lib/tmdb";
import { faqPageJsonLd } from "@/components/FaqList";

import { SITE_URL, SITE_NAME } from "@/lib/site.mjs";
import { titlePath } from "@/lib/paths";
export { SITE_URL, SITE_NAME, titlePath };
export { playPath } from "@/lib/paths";

// The picture shown when a link to the site is shared. A page that sets its
// own openGraph replaces the layout's, picture included, so such pages add
// this one unless they have a better picture of their own.
export const SITE_OG_IMAGE = {
  url: `${SITE_URL}/og-image.jpg`,
  width: 1200,
  height: 630,
  alt: "MovieFlix - Free HD Movies & Web Series Streaming",
  type: "image/jpeg",
};

export const seasonPath = (id, season) => `/tv/${id}/season/${season}`;
export const personPath = (id) => `/person/${id}`;

export function pageMetadata(path, title, description, image = SITE_OG_IMAGE) {
  const social = { title: `${title} | ${SITE_NAME}`, description, images: [image] };
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { ...social, type: "website", siteName: SITE_NAME, url: path },
    twitter: { ...social, card: "summary_large_image" },
  };
}

// The same ordered links must appear on the page.
export function collectionSchema(path, name, links) {
  const url = SITE_URL + path;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": url + "#page",
    url, name, inLanguage: "en",
    isPartOf: { "@id": SITE_URL + "/#website" },
    ...(links.length ? {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: links.length,
        itemListElement: links.map(({ href, name }, i) => ({
          "@type": "ListItem", position: i + 1, name, url: SITE_URL + href,
        })),
      },
    } : {}),
  };
}

// Shortens text to `max` characters at a word break, with "…".
export const clip = (text, max) => {
  const s = (text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  return s.slice(0, s.lastIndexOf(" ", max - 1) > 80 ? s.lastIndexOf(" ", max - 1) : max - 1) + "…";
};

const yearOf = (d) => (d.release_date || d.first_air_date || "").slice(0, 4);
const nameOf = (d) => d.title || d.name || "Untitled";

// "May 17, 2026", or null for a missing or bad date.
export function longDate(s) {
  const t = s && new Date(s);
  return t && !Number.isNaN(t.getTime()) ? t.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }) : null;
}

// "A", "A and B", "A, B and C".
const join = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

// "Season 1", or the season's own name ("Book One: Water").
export const seasonLabel = (season) => season.name || `Season ${season.season_number}`;

// Breadcrumb trails: shown by components/Breadcrumbs.js and sent as
// BreadcrumbList data by breadcrumbJsonLd().
export function titleTrail(type, d) {
  const isTv = type === "tv";
  return [
    { name: "Home", href: "/home" },
    { name: isTv ? "TV Shows" : "Movies", href: `/browse/${isTv ? "tv" : "movie"}` },
    { name: nameOf(d), href: titlePath(type, d.id) },
  ];
}

export const seasonTrail = (show, season) => [
  ...titleTrail("tv", show),
  { name: seasonLabel(season), href: seasonPath(show.id, season.season_number) },
];

export const personTrail = (p) => [
  { name: "Home", href: "/home" },
  { name: p.name, href: personPath(p.id) },
];

export function breadcrumbJsonLd(trail) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE_URL + c.href })),
  };
}

// A missing listing is not evidence that a title is unavailable.
const regionName = REGION === "US" ? "the US" : REGION;
export function whereToWatch(type, d, season) {
  const offers = d["watch/providers"]?.results?.[REGION];
  const names = key => [...new Set((offers?.[key] || [])
    .map(p => p.provider_name).filter(Boolean))].slice(0, 3);
  const name = nameOf(d);
  const lines = [];
  const subscription = names("flatrate");
  const free = names("free");
  const ads = names("ads");
  const rent = names("rent");
  const buy = names("buy");
  if (subscription.length) lines.push(`You can stream ${name} with a subscription on ${subscription.join(" or ")}.`);
  if (free.length) lines.push(`You can stream ${name} for free on ${join(free)}.`);
  if (ads.length) lines.push(`You can watch ${name} with ads on ${join(ads)}.`);
  if (rent.length && rent.join("|") === buy.join("|")) {
    lines.push(`You can rent or buy ${name} on ${join(rent)}.`);
  } else {
    if (rent.length) lines.push(`You can rent ${name} on ${join(rent)}.`);
    if (buy.length) lines.push(`You can buy ${name} on ${join(buy)}.`);
  }
  const availability = lines.length
    ? `According to JustWatch in ${regionName}, ${lines[0][0].toLowerCase()}${lines[0].slice(1)}${lines.length > 1 ? " " + lines.slice(1).join(" ") : ""}`
    : `MovieFlix has no confirmed provider listings for ${name} in ${regionName}.`;
  return season && type === "tv"
    ? `${availability} Check the provider for ${seasonLabel(season)} because coverage varies by season.`
    : availability;
}

const scheduled = (date) => Boolean(date && date > new Date().toISOString().slice(0, 10));

// <title>, description, canonical and social cards for a title page.
export function titleMetadata(type, d) {
  const isTv = type === "tv";
  const name = nameOf(d);
  const year = yearOf(d);
  const genres = (d.genres || []).map((g) => g.name).slice(0, 3).join(", ");
  const heading = `${name}${year ? ` (${year})` : ""}`;
  const fallback = `${heading}${genres ? `: ${genres}` : ""} ${isTv ? "series" : "movie"} on MovieFlix.`;
  const description = clip(d.overview || fallback, 158);
  const path = titlePath(type, d.id);
  const image = img(d.backdrop_path, "w1280") || img(d.poster_path, "w780") || SITE_OG_IMAGE.url;

  return {
    title: `${heading} – ${isTv ? "Cast, Seasons & Episodes" : "Cast & Where to Watch"}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: isTv ? "video.tv_show" : "video.movie",
      url: path,
      title: heading,
      description,
      images: [{ url: image, alt: heading }],
    },
    twitter: {
      card: "summary_large_image",
      title: heading,
      description,
      images: [image],
    },
  };
}

// schema.org Movie / TVSeries plus a breadcrumb trail, for search engines
// and AI answer engines.
export function titleJsonLd(type, d) {
  const isTv = type === "tv";
  const url = SITE_URL + titlePath(type, d.id);
  const asPerson = (c) => ({
    "@type": "Person", name: c.name,
    ...(c.id ? { "@id": SITE_URL + personPath(c.id) + "#person", url: SITE_URL + personPath(c.id) } : {}),
  });
  const cast = (d.credits?.cast || []).slice(0, 8).map(asPerson);
  const directors = (d.credits?.crew || [])
    .filter((c) => c.job === "Director")
    .slice(0, 3)
    .map(asPerson);
  const creators = (d.created_by || []).slice(0, 3).map(asPerson);
  const trailer = d.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer");

  const work = {
    "@type": isTv ? "TVSeries" : "Movie",
    "@id": `${url}#title`,
    name: nameOf(d),
    sameAs: `https://www.themoviedb.org/${type}/${d.id}`,
    mainEntityOfPage: url,
    url,
    description: d.overview || undefined,
    image: img(d.poster_path, "w780") || undefined,
    genre: (d.genres || []).map((g) => g.name),
    inLanguage: d.original_language || undefined,
    ...(isTv
      ? {
          startDate: d.first_air_date || undefined,
          numberOfSeasons: d.number_of_seasons || undefined,
          numberOfEpisodes: d.number_of_episodes || undefined,
          ...(creators.length ? { creator: creators } : {}),
        }
      : {
          datePublished: d.release_date || undefined,
          ...(d.runtime ? { duration: `PT${d.runtime}M` } : {}),
          ...(directors.length ? { director: directors } : {}),
        }),
    ...(cast.length ? { actor: cast } : {}),
    ...(trailer?.published_at
      ? {
          trailer: {
            "@type": "VideoObject",
            name: `${nameOf(d)} – Trailer`,
            embedUrl: `https://www.youtube.com/embed/${trailer.key}`,
            thumbnailUrl: `https://i.ytimg.com/vi/${trailer.key}/hqdefault.jpg`,
            uploadDate: trailer.published_at,
            description: `Trailer for ${nameOf(d)}.`,
          },
        }
      : {}),
  };

  const faqs = titleFaqs(type, d);
  return {
    "@context": "https://schema.org",
    "@graph": [work, breadcrumbJsonLd(titleTrail(type, d)), ...(faqs.length ? [faqPageJsonLd(faqs)] : [])],
  };
}

// JSON for a <script type="application/ld+json">, safe to put in HTML.
export const jsonLdString = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

// Short questions and answers built from the title's own data, shown on the
// title page and sent as FAQPage data (answer engines quote these directly).
export function titleFaqs(type, d) {
  const isTv = type === "tv";
  const name = nameOf(d);
  const cast = (d.credits?.cast || []).slice(0, 4).map((c) => c.name);
  const directors = (d.credits?.crew || []).filter((c) => c.job === "Director").slice(0, 2).map((c) => c.name);
  const creators = (d.created_by || []).slice(0, 2).map((c) => c.name);
  const genres = (d.genres || []).map((g) => g.name);
  const faqs = [];

  faqs.push({ q: `Where can I watch ${name} online?`, a: whereToWatch(type, d) });

  const rawDate = isTv ? d.first_air_date : d.release_date;
  const date = longDate(rawDate);
  if (date) {
    const upcoming = scheduled(rawDate);
    faqs.push({
      q: upcoming ? `When is ${name} coming out?` : `When was ${name} released?`,
      a: `${name} ${upcoming ? "is scheduled for release" : isTv ? "first aired" : "was released"} on ${date}.`,
    });
  }
  if (genres.length) faqs.push({ q: `What genre is ${name}?`, a: `TMDB lists ${name} under ${join(genres)}.` });
  if (!isTv && d.runtime > 0) {
    const h = Math.floor(d.runtime / 60), m = d.runtime % 60;
    const time = [h && `${h} hour${h === 1 ? "" : "s"}`, m && `${m} minute${m === 1 ? "" : "s"}`].filter(Boolean);
    faqs.push({ q: `How long is ${name}?`, a: `${name} runs for ${join(time)}.` });
  }
  if (isTv && d.number_of_seasons > 0) {
    faqs.push({
      q: `How many seasons does ${name} have?`,
      a: `${name} has ${d.number_of_seasons} season${d.number_of_seasons > 1 ? "s" : ""}${d.number_of_episodes ? ` and ${d.number_of_episodes} episode${d.number_of_episodes === 1 ? "" : "s"}` : ""}.`,
    });
  }
  if (cast.length) faqs.push({ q: `Who stars in ${name}?`, a: `The main cast of ${name} includes ${cast.join(", ")}.` });
  if (directors.length) faqs.push({ q: `Who directed ${name}?`, a: `${name} was directed by ${directors.join(" and ")}.` });
  if (creators.length) faqs.push({ q: `Who created ${name}?`, a: `${name} was created by ${creators.join(" and ")}.` });
  if (d.vote_count >= 20 && d.vote_average > 0) {
    faqs.push({
      q: `What is the TMDB rating for ${name}?`,
      a: `${name} is rated ${Number(d.vote_average).toFixed(1)}/10 on TMDB from ${d.vote_count.toLocaleString("en-US")} votes.`,
    });
  }
  return faqs;
}

// ---- Season pages (/tv/[id]/season/[n]) ----

export function seasonMetadata(show, season) {
  const heading = `${show.name} ${seasonLabel(season)}`;
  const year = (season.air_date || "").slice(0, 4);
  const count = season.episodes?.length || 0;
  const description = clip(
    season.overview ||
      `${heading}${year ? ` (${year})` : ""}: ${count ? `all ${count} episodes` : "every episode"} with air dates and summaries, plus the cast and where to watch.`,
    158
  );
  const path = seasonPath(show.id, season.season_number);
  const image = img(show.backdrop_path, "w1280") || img(season.poster_path || show.poster_path, "w780") || SITE_OG_IMAGE.url;
  return {
    title: `${heading} – Episodes, Air Dates & Cast`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "video.tv_show",
      url: path,
      title: heading,
      description,
      images: [{ url: image, alt: heading }],
    },
    twitter: { card: "summary_large_image", title: heading, description, images: [image] },
  };
}

export function seasonFaqs(show, season) {
  const heading = `${show.name} ${seasonLabel(season)}`;
  const episodes = season.episodes || [];
  const today = new Date().toISOString().slice(0, 10);
  const aired = episodes.filter((e) => e.air_date && e.air_date <= today);
  const first = longDate(season.air_date || episodes[0]?.air_date);
  const last = aired.length > 1 ? longDate(aired[aired.length - 1].air_date) : null;
  const cast = (season.credits?.cast || []).slice(0, 4).map((c) => c.name);
  const faqs = [];

  if (episodes.length) {
    const runtimes = episodes.map((e) => e.runtime).filter((r) => r > 0);
    const avg = runtimes.length ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length) : 0;
    faqs.push({
      q: `How many episodes are in ${heading}?`,
      a: `${heading} has ${episodes.length} episode${episodes.length > 1 ? "s" : ""}${avg ? `, about ${avg} minutes each` : ""}.`,
    });
  }
  if (first && scheduled(season.air_date || episodes[0]?.air_date)) {
    faqs.push({ q: `When does ${heading} premiere?`, a: `${heading} is scheduled to premiere on ${first}.` });
  } else if (first) {
    faqs.push({
      q: `When did ${heading} come out?`,
      a: `${heading} premiered on ${first}${last && last !== first ? `, and its latest episode aired on ${last}` : ""}.`,
    });
  }
  faqs.push({ q: `Where can I watch ${heading}?`, a: whereToWatch("tv", show, season) });
  if (cast.length) faqs.push({ q: `Who stars in ${heading}?`, a: `The cast of ${heading} includes ${join(cast)}.` });
  return faqs;
}

export function seasonJsonLd(show, season, faqs) {
  const url = SITE_URL + seasonPath(show.id, season.season_number);
  const cast = (season.credits?.cast || []).slice(0, 8).map((c) => ({ "@type": "Person", name: c.name, url: SITE_URL + personPath(c.id) }));
  const tvSeason = {
    "@type": "TVSeason",
    "@id": `${url}#season`,
    name: `${show.name} ${seasonLabel(season)}`,
    url,
    seasonNumber: season.season_number,
    numberOfEpisodes: season.episodes?.length || undefined,
    datePublished: season.air_date || undefined,
    description: season.overview || undefined,
    image: img(season.poster_path || show.poster_path, "w780") || undefined,
    partOfSeries: { "@type": "TVSeries", "@id": SITE_URL + titlePath("tv", show.id) + "#title", name: show.name, url: SITE_URL + titlePath("tv", show.id) },
    ...(cast.length ? { actor: cast } : {}),
    episode: (season.episodes || []).map((e) => ({
      "@type": "TVEpisode",
      episodeNumber: e.episode_number,
      name: e.name,
      datePublished: e.air_date || undefined,
    })),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [tvSeason, breadcrumbJsonLd(seasonTrail(show, season)), ...(faqs.length ? [faqPageJsonLd(faqs)] : [])],
  };
}

// ---- Person pages (/person/[id]) ----

const SKIP_GENRES = new Set([10763, 10764, 10767]); // news, reality, talk shows

// A person's movies and shows, best known first: their acting roles, or for a
// director, writer etc. their work in that department. Talk, news and reality
// appearances, adult titles and titles without a poster are left out.
export function personCredits(p) {
  const all = p.combined_credits || {};
  const dept = p.known_for_department;
  const raw = dept && dept !== "Acting" ? (all.crew || []).filter((c) => c.department === dept) : all.cast || [];
  const seen = new Set();
  const out = [];
  for (const c of raw) {
    const type = c.media_type === "tv" || c.media_type === "movie" ? c.media_type : null;
    if (!type || !c.poster_path || c.adult) continue;
    if ((c.genre_ids || []).some((g) => SKIP_GENRES.has(g))) continue;
    if (/^(self|himself|herself|themselves)\b/i.test(c.character || "")) continue;
    const key = `${type}:${c.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...c, media_type: type });
  }
  return out.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
}

export function personMetadata(p, credits) {
  const known = credits.slice(0, 3).map(nameOf);
  const description = clip(
    p.biography ||
      `${p.name}${known.length ? `, known for ${join(known)}` : ""}: biography, birthday and filmography on MovieFlix.`,
    158
  );
  const path = personPath(p.id);
  const image = img(p.profile_path, "w500") || SITE_OG_IMAGE.url;
  return {
    title: `${p.name} Movies and TV Shows`,
    description,
    alternates: { canonical: path },
    openGraph: { type: "profile", url: path, title: p.name, description, images: [{ url: image, alt: p.name }] },
    twitter: { card: "summary", title: p.name, description, images: [image] },
  };
}

// Whole years between a birthday and today (or the day the person died).
export function ageOf(birthday, until) {
  const b = new Date(birthday);
  const e = until ? new Date(until) : new Date();
  if (Number.isNaN(b.getTime()) || Number.isNaN(e.getTime())) return null;
  let age = e.getUTCFullYear() - b.getUTCFullYear();
  if (e.getUTCMonth() < b.getUTCMonth() || (e.getUTCMonth() === b.getUTCMonth() && e.getUTCDate() < b.getUTCDate())) age--;
  return age >= 0 ? age : null;
}

export function personFaqs(p, credits) {
  const name = p.name;
  const today = new Date().toISOString().slice(0, 10);
  const withYear = (c) => `${nameOf(c)}${yearOf(c) ? ` (${yearOf(c)})` : ""}`;
  const movies = credits.filter((c) => c.media_type === "movie");
  const latest = movies
    .filter((c) => c.release_date && c.release_date <= today)
    .sort((a, b) => b.release_date.localeCompare(a.release_date))[0];
  const born = longDate(p.birthday);
  const died = longDate(p.deathday);
  const age = p.birthday && !p.deathday ? ageOf(p.birthday) : null;
  const faqs = [];

  if (credits.length) faqs.push({ q: `What is ${name} known for?`, a: `${name} is best known for ${join(credits.slice(0, 5).map(withYear))}.` });
  if (born) {
    faqs.push({
      q: age !== null ? `How old is ${name}?` : `When was ${name} born?`,
      a: `${name} was born on ${born}${p.place_of_birth ? ` in ${p.place_of_birth}` : ""}${age !== null ? ` and is ${age} years old` : ""}${died ? `, and died on ${died}` : ""}.`,
    });
  }
  if (latest) faqs.push({ q: `What is the most recent film listed for ${name}?`, a: `The most recent released film in this selection is ${withYear(latest)}.` });
  if (credits.length) {
    faqs.push({
      q: `How can I check where to watch a title featuring ${name}?`,
      a: `Select a title in the filmography, such as ${withYear(credits[0])}, and check the regional provider listings under “Where to watch”.`,
    });
  }
  return faqs;
}

const SAME_AS = {
  imdb_id: (v) => `https://www.imdb.com/name/${v}/`,
  wikidata_id: (v) => `https://www.wikidata.org/wiki/${v}`,
  instagram_id: (v) => `https://www.instagram.com/${v}/`,
  twitter_id: (v) => `https://x.com/${v}`,
  facebook_id: (v) => `https://www.facebook.com/${v}`,
  tiktok_id: (v) => `https://www.tiktok.com/@${v}`,
  youtube_id: (v) => `https://www.youtube.com/@${v}`,
};

export function personJsonLd(p, faqs) {
  const url = SITE_URL + personPath(p.id);
  const ids = p.external_ids || {};
  const sameAs = Object.entries(SAME_AS).filter(([k]) => ids[k]).map(([k, toUrl]) => toUrl(ids[k]));
  sameAs.unshift(`https://www.themoviedb.org/person/${p.id}`);
  const person = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: p.name,
    url,
    image: img(p.profile_path, "w500") || undefined,
    description: p.biography ? clip(p.biography, 300) : undefined,
    birthDate: p.birthday || undefined,
    deathDate: p.deathday || undefined,
    ...(p.place_of_birth ? { birthPlace: { "@type": "Place", name: p.place_of_birth } } : {}),
    ...(p.also_known_as?.length ? { alternateName: p.also_known_as.slice(0, 5) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [person, breadcrumbJsonLd(personTrail(p)), ...(faqs.length ? [faqPageJsonLd(faqs)] : [])],
  };
}
