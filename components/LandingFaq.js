// Frequently asked questions on the landing page, plus the same questions as
// schema.org FAQPage data, so search engines and AI answer engines can quote
// them directly.

import FaqList, { faqPageJsonLd } from "@/components/FaqList";

const FAQS = [
  {
    q: "What is MovieFlix?",
    a: "MovieFlix is a movie and TV catalog with a browser player. Browse by genre, year or original language, then check the cast, episode guide and regional streaming options for a title.",
  },
  {
    q: "Is MovieFlix free to use?",
    a: "Yes. You can browse MovieFlix and open the player for free. Other services listed on title pages set their own prices.",
  },
  {
    q: "Do I need an account to watch?",
    a: "No. Choose Continue as guest or close the welcome window. MovieFlix remembers that choice in this browser until you clear site data. You can still sign in from the menu.",
  },
  {
    q: "Which devices does MovieFlix work on?",
    a: "Any modern browser on a computer, phone or tablet: Chrome, Edge, Firefox, Safari or Brave. There is also an Android app for phones, tablets and Android TV, and iPhone users can add MovieFlix to the Home Screen from Safari.",
  },
  {
    q: "How do I install the Android app?",
    a: "Open movieflix.stream/app on your Android device, download MovieFlix.apk and tap Install. If Android asks, allow installs from your browser in Settings.",
  },
  {
    q: "What should I do if a video doesn't play?",
    a: "The player switches to a backup server by itself if the first one doesn't start. You can also pick a different server from the menu at the top of the player, or press the reload button.",
  },
  {
    q: "Can I watch in Hindi or other languages?",
    a: "The Hindi movie list shows films originally made in Hindi. To check for a Hindi dub or subtitles on another film, open the player’s audio and subtitle controls. Options vary by title.",
  },
  {
    q: "How can I request a movie or report a problem?",
    a: "Join the MovieFlix Telegram channel or Discord server, linked in the site menu and footer, and post your request or report there.",
  },
];

export const faqJsonLd = { "@context": "https://schema.org", ...faqPageJsonLd(FAQS) };

export default function LandingFaq() {
  return (
    <section className="landing-faq" aria-labelledby="landing-faq-title">
      <div className="section-label-tag">FAQ</div>
      <h2 id="landing-faq-title" className="section-title">
        Frequently asked questions
      </h2>
      <FaqList faqs={FAQS} />
    </section>
  );
}
