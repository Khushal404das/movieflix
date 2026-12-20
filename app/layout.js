import "./globals.css";
import { SITE_TITLE, SITE_DESCRIPTION } from "@/lib/site.mjs";
import { AuthProvider } from "@/lib/AuthContext";
import AppShell from "@/components/AppShell";
import { SITE_URL, SITE_OG_IMAGE, jsonLdString } from "@/lib/seo";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0a0a0c",
};

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | MovieFlix",
  },
  description: SITE_DESCRIPTION,
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  authors: [{ name: "MovieFlix Team", url: SITE_URL }],
  creator: "MovieFlix",
  publisher: "MovieFlix",
  applicationName: "MovieFlix",
  category: "entertainment",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: SITE_TITLE, description: SITE_DESCRIPTION, siteName: "MovieFlix",
    locale: "en_US", type: "website", url: "/", images: [SITE_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [SITE_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg?v=3", type: "image/svg+xml" },
      { url: "/favicon.ico?v=3", sizes: "32x32" },
      { url: "/icon-192.png?v=3", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.svg?v=3",
  },
  manifest: "/manifest.json",
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

const jsonLdWebsite = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": SITE_URL + "/#website",
      "url": SITE_URL,
      "name": "MovieFlix",
      "alternateName": "Movie Flix",
      "description": SITE_DESCRIPTION,
      "publisher": {
        "@id": SITE_URL + "/#organization"
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": SITE_URL + "/search?q={search_term_string}"
        },
        "query-input": "required name=search_term_string"
      },
      "inLanguage": "en-US"
    },
    {
      "@type": "Organization",
      "@id": SITE_URL + "/#organization",
      "name": "MovieFlix",
      "url": SITE_URL,
      "logo": {
        "@type": "ImageObject",
        "@id": SITE_URL + "/#logo",
        "url": SITE_URL + "/movieflix-logo.png",
        "contentUrl": SITE_URL + "/movieflix-logo.png",
        "width": 512,
        "height": 512,
        "caption": "MovieFlix"
      },
      "image": {
        "@id": SITE_URL + "/#logo"
      },
      // MovieFlix's official channels: confirms to Google which "MovieFlix" this is.
      "sameAs": [
        "https://t.me/movieflixmovieflix",
        "https://discord.gg/yMpRwYkknz"
      ]
    }
  ]
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLdWebsite) }} />

        {/* Cloudflare Turnstile & CDN Preconnect */}
        <link rel="preconnect" href="https://challenges.cloudflare.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://image.tmdb.org" />
        {/* No crossOrigin: the player iframe loads with a normal (credentialed) request, so only a plain preconnect is reused. */}
        <link rel="preconnect" href="https://vidbolt.pro" />
        
        <link rel="dns-prefetch" href="https://challenges.cloudflare.com" />
        <link rel="dns-prefetch" href="https://vidbolt.pro" />
        <link rel="dns-prefetch" href="https://vidbolt.xyz" />
        <link rel="dns-prefetch" href="https://image.tmdb.org" />

        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Outfit:wght@500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          <AppShell>
            {children}
          </AppShell>
          <script
            dangerouslySetInnerHTML={{
              __html: `
                if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js').catch(function(err) {
                      console.log('ServiceWorker registration error:', err);
                    });
                  });
                }
              `
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
