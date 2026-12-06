// /list is each visitor's own watchlist (a client page), so it stays out of search results.
export const metadata = {
  title: "My List",
  description: "The movies and shows you saved on MovieFlix.",
  robots: { index: false, follow: true },
};

export default function ListLayout({ children }) {
  return children;
}
