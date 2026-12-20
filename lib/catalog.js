import { notFound } from "next/navigation";

// Use the same public URL for metadata, structured data and pagination.
// Omit defaults and tracking parameters. TMDB supports pages 1–500.
export function catalogPage(raw) {
  if (raw == null) return 1;
  if (typeof raw !== "string" || !/^[1-9]\d{0,2}$/.test(raw) || Number(raw) > 500) notFound();
  return Number(raw);
}

export function catalogPath({ type, platform, genre, sort, page }) {
  const qp = new URLSearchParams();
  if (platform && type === "tv") qp.set("media", "tv");
  if (genre && genre !== "all") qp.set("genre", genre);
  if (sort && sort !== "popularity.desc") qp.set("sort", sort);
  if (page > 1) qp.set("page", page);
  const base = platform ? `/platform/${platform}` : `/browse/${type}`;
  return qp.size ? base + "?" + qp.toString() : base;
}
