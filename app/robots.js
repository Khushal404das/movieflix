const PRIVATE = ["/api/", "/verify", "/verify2"];

export default function robots() {
  return {
    rules: [
      {
        // Google and Bing may fetch /play so they can see its noindex tag.
        // /list and /profile are crawlable so search engines can read their noindex tag.
        userAgent: ["Googlebot", "Bingbot"],
        allow: "/",
        disallow: PRIVATE,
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
    sitemap: "https://movieflix.stream/sitemap.xml",
    host: "https://movieflix.stream",
  };
}
