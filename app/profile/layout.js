// /profile is each visitor's own account page (a client page), so it stays out of search results.
export const metadata = {
  title: "My Account",
  description: "Your MovieFlix profile and settings.",
  robots: { index: false, follow: true },
};

export default function ProfileLayout({ children }) {
  return children;
}
