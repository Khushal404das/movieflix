# MovieFlix search launch

The project uses https://movieflix.stream as the public origin and US provider listings by default. Confirm these settings before deploying. The source archive alone does not publish the changes, verify site ownership or submit pages to search engines.

## Before release

1. Set your own TMDB API key and confirm the two-letter `TMDB_REGION` in the deployment environment. Check the applicable TMDB and JustWatch attribution, logo and commercial-use terms. Confirm rights for content and artwork before promoting it.
2. If the domain changes, update `lib/site.mjs`, the public links in `public/llms.txt`, and brand links in the site. Redirect any alternate domains to the preferred HTTPS origin, preserving paths and queries.
3. For verification with HTML tags, set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` to the content values from the respective tools before building. Skip these if ownership is already verified or you use DNS. Keep API credentials out of public client variables.
4. Install with `npm ci`. Run `npm run build` and `npm start`. In a second terminal run `npm run check:seo`. This checks server responses, requires working data sources and uses the local server at port 3000 by default. It does not test video playback or search rankings.
5. Use the existing release pipeline. The npm prebuild step refreshes the static sitemap. If your host bypasses npm prebuild, run `node scripts/build-sitemap.mjs` before packaging. Regenerate and publish it when the catalog changes substantially. A partial upstream outage can preserve older URLs. Review any retained pages returning permanent errors.

## After deployment

- Confirm the public robots file, [sitemap](https://movieflix.stream/sitemap.xml) and [site guide](https://movieflix.stream/llms.txt) return HTTP 200. Check that the CDN allows verified search and answer crawlers to read public HTML and images without an interstitial. Keep access controls on private resources.
- Verify ownership in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters/). Submit the sitemap once to each. Use URL Inspection on the homepage, a collection, a movie and a series. Compare rendered content and the selected canonical with the preferred page.
- Test example title and collection URLs in the [Schema Markup Validator](https://validator.schema.org/) and [Rich Results Test](https://search.google.com/test/rich-results). Schema communicates meaning. It does not guarantee enhanced results or citations. Google generally limits FAQ rich results to authoritative health and government sites.
- Check mobile and desktop field data in [PageSpeed Insights](https://pagespeed.web.dev/). Aim for LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile. Check that the optional first-visit prompt remains easy to dismiss.

## First month

Record the deployment date. Compare the next 28 days to the previous 28 days, then review by device, country and page type. Separate brand searches from discovery searches. For new sites, use the first period as a baseline.

| Signal | What to do |
| --- | --- |
| Submitted pages excluded | Inspect status, canonical URL, robots settings, thin content and CDN challenges before expanding the sitemap. |
| Many impressions but few clicks | Match titles and opening answers to actual queries. Test the change on a small set of pages. |
| Popular questions without a useful answer | Add original, sourced guidance, such as release order, cuts and runtimes, or regional differences. Link it from relevant titles. |
| Growing search or AI referrals | Review which pages are cited and whether visitors continue to a useful action. Use aggregated referral reporting where available. |

The questions and answers are visible in HTML and share their data with JSON-LD. The optional llms.txt directory is supplementary. Indexing, rankings, answer selection and traffic remain decisions of external services and users.
