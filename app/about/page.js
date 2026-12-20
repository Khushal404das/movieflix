import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { DISCORD_INVITE_URL, TELEGRAM_URL } from "@/components/DiscordLink";
import { SITE_URL, jsonLdString, pageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { REGION } from "@/lib/tmdb";

const description = "Learn how MovieFlix ranks movies and series, where streaming listings come from, how guest access works and how to report a missing or incorrect title.";
export const metadata = pageMetadata("/about", "About MovieFlix and Its Catalog", description);
const trail = [{ name: "Home", href: "/home" }, { name: "About MovieFlix", href: "/about" }];
const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage", name: "About MovieFlix", url: SITE_URL + "/about",
      description, isPartOf: { "@id": SITE_URL + "/#website" },
      about: { "@id": SITE_URL + "/#organization" },
    },
    breadcrumbJsonLd(trail),
  ],
};

export default function AboutPage() {
  return (
    <main className="tp-page catalog-guide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />
      <Breadcrumbs trail={trail} />
      <h1 className="tp-title">About MovieFlix</h1>
      <p className="tp-overview">
        MovieFlix is a movie and TV catalog with a browser player. You can look up a cast member,
        compare viewing options or find an episode by season and air date.
      </p>
      <h2 className="tp-h2">How do I browse without an account?</h2>
      <p className="tp-overview">
        Choose Continue as guest or close the welcome window. You can browse the{" "}
        <Link href="/home" prefetch={false}>catalog</Link> and use Play without signing in.
        My List uses this browser’s storage. Clearing site data can remove saved titles and reset the welcome prompt.
      </p>
      <h2 id="rankings" className="tp-h2">How do the lists work?</h2>
      <p className="tp-overview">
        The weekly movie and series rows follow The Movie Database (TMDB) trending charts.
        The <Link href="/watch" prefetch={false}>genre, year and language lists</Link> use TMDB popularity
        and a minimum number of votes. These rankings measure interest. A title’s score out of ten
        is the average rating of TMDB voters. Neither figure counts plays on MovieFlix.
      </p>
      <p className="tp-overview">
        For a shorter film, try <Link href="/watch/movies-under-90-minutes" prefetch={false}>movies under 90 minutes</Link>.
        For <Link href="/watch/hindi-movies" prefetch={false}>Hindi movies</Link>, the filter uses the original language.
        Dubbed soundtracks and subtitles depend on the provider and edition.
      </p>
      <h2 className="tp-h2">Where can I check streaming availability?</h2>
      <p className="tp-overview">
        Open a title and look under “Where to watch”. JustWatch supplies provider listings through TMDB
        for the catalog region ({REGION}). A series may have different providers for different seasons.
        Check the provider before paying for a subscription or rental. A missing listing means we
        cannot confirm availability.
      </p>
      <h2 className="tp-h2">Sources and corrections</h2>
      <p className="tp-overview">
        This product uses the <a href="https://www.themoviedb.org/">TMDB</a> API but is not endorsed or
        certified by TMDB. The <Link href="/classics" prefetch={false}>classics collection</Link> comes
        from the <a href="https://archive.org/details/feature_films">Internet Archive</a>.
        To flag a mistake, send the title, year, page link and correction to the MovieFlix{" "}
        <a href={DISCORD_INVITE_URL}>Discord</a> or <a href={TELEGRAM_URL}>Telegram</a> community.
      </p>
    </main>
  );
}
