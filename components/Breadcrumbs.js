import { Fragment } from "react";
import Link from "next/link";

// The trail of links at the top of title, list, season and person pages
// (Home / TV Shows / Show / Season 1). `trail` is [{ name, href }], ending with
// the page itself, which is shown as text rather than a link. lib/seo.js turns
// the same trail into BreadcrumbList data.
export default function Breadcrumbs({ trail }) {
  return (
    <nav className="tp-breadcrumb" aria-label="Breadcrumb">
      {trail.map((crumb, i) => (
        <Fragment key={crumb.href}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {i === trail.length - 1 ? (
            <span aria-current="page">{crumb.name}</span>
          ) : (
            <Link prefetch={false} href={crumb.href}>{crumb.name}</Link>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
