import { catalogPath } from "@/lib/catalog";
import { collectionSchema, titlePath, jsonLdString } from "@/lib/seo";

// Describe only the batch rendered at this URL, before any client scrolling.
export default function CatalogIndex({ name, items, query }) {
  const links = items.map(item => ({ name: item.title, href: titlePath(query.type, item.id) }));
  const data = collectionSchema(catalogPath(query), name, links);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
