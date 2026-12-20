// Collection pages at /watch/[slug]: genre, year and language lists with
// readable URLs ("/watch/horror-movies", "/watch/movies-2026",
// "/watch/korean-dramas"). Each entry says what to ask TMDB's /discover for.

const MOVIE_GENRES = [
  [28, "Action"], [12, "Adventure"], [16, "Animated", "animated"], [35, "Comedy"],
  [80, "Crime"], [99, "Documentary"], [18, "Drama"], [10751, "Family"],
  [14, "Fantasy"], [36, "History", "historical"], [27, "Horror"], [10402, "Music", "music"],
  [9648, "Mystery"], [10749, "Romance", "romantic"], [878, "Sci-Fi", "sci-fi"],
  [53, "Thriller"], [10752, "War"], [37, "Western"],
];

const TV_GENRES = [
  [10759, "Action & Adventure", "action"], [16, "Animated", "animated"], [35, "Comedy"],
  [80, "Crime"], [99, "Documentary", "documentary"], [18, "Drama"], [10751, "Family"],
  [10762, "Kids", "kids"], [9648, "Mystery"], [10764, "Reality", "reality"],
  [10765, "Sci-Fi & Fantasy", "sci-fi"],
];

const slugOf = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const list = [];

for (const [id, name, slugWord] of MOVIE_GENRES) {
  list.push({
    slug: `${slugOf(slugWord || name)}-movies`,
    group: "Movie genres",
    type: "movie",
    name: `${name} Movies`,
    title: `Popular ${name} Movies – Cast & Streaming Guides`,
    intro: `The most popular ${name.toLowerCase()} movies right now, from new releases to all-time favourites. Pick a title to see its overview, cast and trailer, or press Play to start watching on MovieFlix.`,
    params: { with_genres: id, "vote_count.gte": 50 },
  });
}

for (const [id, name, slugWord] of TV_GENRES) {
  list.push({
    slug: `${slugOf(slugWord || name)}-tv-shows`,
    group: "TV genres",
    type: "tv",
    name: `${name} TV Shows`,
    title: `Popular ${name} TV Shows & Web Series`,
    intro: `Popular ${name.toLowerCase()} TV shows and web series, ranked by TMDB popularity. Open a series for its cast, season guides and episode summaries.`,
    params: { with_genres: id, "vote_count.gte": 20 },
  });
}

const THIS_YEAR = new Date().getFullYear();
for (let y = THIS_YEAR; y >= THIS_YEAR - 8; y--) {
  list.push({
    slug: `movies-${y}`,
    group: "Movies by year",
    type: "movie",
    name: `${y} Movies`,
    title: `Popular Movies of ${y}`,
    intro: `The most popular movies released in ${y}, ranked by TMDB popularity. Each title links to its full page with cast, runtime and trailer.`,
    params: { primary_release_year: y, "vote_count.gte": y >= THIS_YEAR - 1 ? 10 : 100 },
  });
}
for (let y = THIS_YEAR; y >= THIS_YEAR - 4; y--) {
  list.push({
    slug: `tv-shows-${y}`,
    group: "TV shows by year",
    type: "tv",
    name: `${y} TV Shows`,
    title: `Popular TV Shows & Web Series of ${y}`,
    intro: `The most popular TV shows and web series that premiered in ${y}. Each show links to its page with seasons, episodes and cast.`,
    params: { first_air_date_year: y, "vote_count.gte": 10 },
  });
}

const LANGUAGES = [
  ["hindi-movies", "movie", "hi", "Hindi Movies", "Bollywood and Hindi-language movies"],
  ["tamil-movies", "movie", "ta", "Tamil Movies", "Tamil-language movies from Kollywood"],
  ["telugu-movies", "movie", "te", "Telugu Movies", "Telugu-language movies from Tollywood"],
  ["malayalam-movies", "movie", "ml", "Malayalam Movies", "Malayalam-language movies"],
  ["korean-movies", "movie", "ko", "Korean Movies", "Korean films"],
  ["japanese-movies", "movie", "ja", "Japanese Movies", "Japanese films, live action and animated"],
  ["spanish-movies", "movie", "es", "Spanish Movies", "Spanish-language movies"],
  ["korean-dramas", "tv", "ko", "Korean Dramas (K-Dramas)", "Korean dramas and series"],
  ["hindi-web-series", "tv", "hi", "Hindi Web Series", "Hindi-language web series and TV shows"],
  ["turkish-dramas", "tv", "tr", "Turkish Dramas", "Turkish TV dramas and series"],
  ["spanish-series", "tv", "es", "Spanish Series", "Spanish-language TV series"],
  ["chinese-dramas", "tv", "zh", "Chinese Dramas (C-Dramas)", "Chinese dramas and series"],
];
for (const [slug, type, lang, name, what] of LANGUAGES) {
  list.push({
    slug,
    group: "By language",
    type,
    name,
    title: `Popular ${name} – Cast & Streaming Guides`,
    intro: `Explore ${what} by original language. Open a title to check its cast and regional streaming options. Dubbed audio and subtitles vary by provider.`,
    params: {
      with_original_language: lang,
      "vote_count.gte": type === "tv" ? 10 : 20,
      // Series lists: leave out reality, talk and news shows; "dramas" lists are dramas only.
      ...(type === "tv" ? { without_genres: "10764|10767|10763" } : {}),
      ...(slug.endsWith("-dramas") ? { with_genres: 18 } : {}),
    },
  });
}

list.push({
  slug: "anime-series",
  group: "By language",
  type: "tv",
  name: "Anime Series",
  title: "Popular Anime Series – Seasons & Episode Guides",
  intro: "The most popular Japanese anime series, from long-running classics to this season's new shows. Pick a series to see its seasons and episodes.",
  params: { with_original_language: "ja", with_genres: 16, "vote_count.gte": 20 },
});

list.push({
  slug: "movies-under-90-minutes",
  group: "By runtime",
  type: "movie",
  name: "Movies Under 90 Minutes",
  title: "Movies Under 90 Minutes for a Short Movie Night",
  intro: "Have an hour and a half? These films run from 60 to 89 minutes. Check the runtime before choosing a film, especially if your provider offers an extended cut.",
  params: { "with_runtime.gte": 60, "with_runtime.lte": 89, "vote_count.gte": 100 },
});

// The name for use inside a sentence: "korean dramas", not "korean dramas (k-dramas)".
for (const c of list) c.label = c.name.replace(/\s*\(.*\)$/, "").toLowerCase();

export const COLLECTIONS = list;

// Old genre links used words instead of TMDB ids (/browse/movie?genre=horror).
// Where each one now lives.
export const LEGACY_GENRE_PATHS = {
  action: "/watch/action-movies",
  adventure: "/watch/adventure-movies",
  anime: "/watch/anime-series",
  biography: "/watch/historical-movies",
  classics: "/classics",
  comedy: "/watch/comedy-movies",
  crime: "/watch/crime-movies",
  documentary: "/watch/documentary-movies",
  drama: "/watch/drama-movies",
  fantasy: "/watch/fantasy-movies",
  "film-noir": "/watch/crime-movies",
  "game-show": "/watch/reality-tv-shows",
  horror: "/watch/horror-movies",
  musical: "/watch/music-movies",
  "reality-tv": "/watch/reality-tv-shows",
  romance: "/watch/romantic-movies",
  "sci-fi": "/watch/sci-fi-movies",
  thriller: "/watch/thriller-movies",
  war: "/watch/war-movies",
  western: "/watch/western-movies",
};

// The /watch list that covers one genre on its own, if there is one
// (for pointing /browse/{type}?genre={id} at it).
export function genreCollection(type, genreId) {
  return list.find(
    (c) =>
      c.type === type &&
      String(c.params.with_genres) === String(genreId) &&
      Object.keys(c.params).every((k) => k === "with_genres" || k === "vote_count.gte")
  );
}
export const getCollection = (slug) => list.find((c) => c.slug === slug);

// A few other collections to link to from a page: same group first, then others.
export function relatedCollections(c, n = 12) {
  const same = list.filter((x) => x.group === c.group && x.slug !== c.slug);
  const other = list.filter((x) => x.group !== c.group && x.type === c.type);
  return [...same, ...other].slice(0, n);
}
