"use client";

// Shown when a page can't be built right now, for example when the movie
// database doesn't answer. The response is a server error, so search engines
// try again later instead of dropping the page.

export default function PageError() {
  return (
    <main className="container-page">
      <div className="empty-state-box">
        <h1 className="page-title">This page didn&apos;t load</h1>
        <p>The movie information couldn&apos;t be reached just now. Please try again in a moment.</p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </main>
  );
}
