import { SITE_URL } from "@/lib/site.mjs";

const PRIVATE = ["/api/", "/verify"];

export default function robots() {
  return {
    rules: [
      {
        // Google and Bing may fetch /play and verification pages so they can see their noindex tags.
        // /list and /profile are crawlable so search engines can read their noindex tag.
        userAgent: ["Googlebot", "Bingbot"],
        allow: "/",
        disallow: ["/api/"],
      },
      {
        // Amazonbot made 43k requests in a week (mostly /play) and sends no visitors.
        userAgent: "Amazonbot",
        disallow: "/",
      },
      {
        // Every other bot: skip the player, which runs the server on each hit.
        userAgent: "*",
        allow: "/",
        disallow: [...PRIVATE, "/play"],
      },
    ],
    sitemap: SITE_URL + "/sitemap.xml",
  };
}
