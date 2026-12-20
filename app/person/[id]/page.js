import Link from "next/link";
import { notFound } from "next/navigation";
import { getPersonForPage, img } from "@/lib/tmdb";
import {
  personMetadata,
  personCredits,
  personFaqs,
  personJsonLd,
  personTrail,
  titlePath,
  longDate,
  ageOf,
  jsonLdString,
} from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import FaqList from "@/components/FaqList";

// An actor, director or other film person: biography, facts and their movies
// and shows, for visitors and search engines looking for "<name> movies".
// Each title links to its own page.

export const dynamic = "force-dynamic";

async function load(params) {
  if (!/^\d+$/.test(String(params.id))) return null;
  const p = await getPersonForPage(params.id);
  return p && !p.adult ? p : null;
}

export async function generateMetadata({ params }) {
  const p = await load(params);
  if (!p) return { title: "Person not found", robots: { index: false } };
  return personMetadata(p, personCredits(p));
}

const nameOf = (c) => c.title || c.name;
const dateOf = (c) => c.release_date || c.first_air_date || "";

export default async function PersonPage({ params }) {
  const p = await load(params);
  if (!p) notFound();

  const credits = personCredits(p);
  const knownFor = credits.slice(0, 12);
  const shown = new Set(knownFor.map((c) => `${c.media_type}-${c.id}`));
  const rest = credits.filter((c) => !shown.has(`${c.media_type}-${c.id}`));
  const movies = rest
    .filter((c) => c.media_type === "movie")
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)))
    .slice(0, 24);
  const shows = rest.filter((c) => c.media_type === "tv").slice(0, 12);
  const movieCount = credits.filter((c) => c.media_type === "movie").length;
  const showCount = credits.length - movieCount;

  const photo = img(p.profile_path, "w500");
  const age = p.birthday ? ageOf(p.birthday, p.deathday) : null;
  const bio = (p.biography || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
  const faqs = personFaqs(p, credits);
  const grids = [
    ["Known for", knownFor],
    [`More ${p.name} movies`, movies],
    [`More ${p.name} TV shows`, shows],
  ].filter(([, items]) => items.length > 0);

  const facts = [
    ["Known for", p.known_for_department],
    ["Born", longDate(p.birthday) && `${longDate(p.birthday)}${age !== null && !p.deathday ? ` (age ${age})` : ""}`],
    ["Place of birth", p.place_of_birth],
    ["Died", longDate(p.deathday) && `${longDate(p.deathday)}${age !== null ? ` (aged ${age})` : ""}`],
    ["Also known as", (p.also_known_as || []).slice(0, 3).join(", ")],
  ].filter((f) => f[1]);

  return (
    <main className="tp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(personJsonLd(p, faqs)) }} />

      <Breadcrumbs trail={personTrail(p)} />

      <section className="tp-hero">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="tp-poster" src={photo} alt={p.name} width={300} height={450} />
        )}

        <div className="tp-main">
          <h1 className="tp-title">{p.name}</h1>

          <div className="tp-badges">
            {p.known_for_department && <span>{p.known_for_department}</span>}
            {movieCount > 0 && (
              <span>
                {movieCount} movie{movieCount > 1 ? "s" : ""}
              </span>
            )}
            {showCount > 0 && (
              <span>
                {showCount} TV show{showCount > 1 ? "s" : ""}
              </span>
            )}
          </div>

          <h2 className="tp-h2">Biography</h2>
          {bio.length > 0 ? (
            bio.map((para) => (
              <p key={para.slice(0, 40)} className="tp-overview">
                {para}
              </p>
            ))
          ) : (
            <p className="tp-overview">
              {knownFor.length
                ? `${p.name} is known for ${knownFor
                    .slice(0, 3)
                    .map(nameOf)
                    .join(", ")}. No biography is available yet.`
                : "No biography is available yet."}
            </p>
          )}

          {facts.length > 0 && (
            <dl className="tp-facts">
              {facts.map(([label, value]) => (
                <div key={label} className="tp-fact">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {grids.map(([title, items]) => (
        <section key={title} className="tp-section">
          <h2 className="tp-h2">{title}</h2>
          <ul className="tp-related">
            {items.map((c) => (
              <li key={`${c.media_type}-${c.id}`}>
                <Link prefetch={false} href={titlePath(c.media_type, c.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(c.poster_path, "w342")} alt={`${nameOf(c)} poster`} width={171} height={256} loading="lazy" />
                  <span>{nameOf(c)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {faqs.length > 0 && (
        <section className="tp-section">
          <h2 className="tp-h2">Questions about {p.name}</h2>
          <FaqList faqs={faqs} />
        </section>
      )}
      <p className="catalog-source"><a href={`https://www.themoviedb.org/person/${p.id}`}>Biography and credits on TMDB</a></p>
    </main>
  );
}
