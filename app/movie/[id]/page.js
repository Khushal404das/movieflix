import { notFound } from "next/navigation";
import { getTitleForPage } from "@/lib/tmdb";
import { titleMetadata } from "@/lib/seo";
import TitlePage from "@/components/TitlePage";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const d = await getTitleForPage("movie", params.id);
  if (!d) return { title: "Movie not found", robots: { index: false } };
  return titleMetadata("movie", d);
}

// Every link to the canonical title has the same destination. Play is explicit.
export default async function Title({ params }) {
  const d = await getTitleForPage("movie", params.id);
  if (!d) notFound();
  return <TitlePage type="movie" d={d} />;
}
