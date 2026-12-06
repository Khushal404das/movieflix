// The expandable questions-and-answers list used on the landing page, title,
// season and person pages and the /watch lists, and the same questions as
// schema.org FAQPage data, so search engines and AI answer engines can quote
// the answers directly.

// FAQPage data for a JSON-LD @graph (add "@context" when it stands alone).
export function faqPageJsonLd(faqs) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export default function FaqList({ faqs }) {
  return (
    <div className="landing-faq-list">
      {faqs.map(({ q, a }) => (
        <details key={q} className="landing-faq-item">
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
