"use client";

// A page that breaks never leaves her on a frozen screen (owner, 2026-11-12: "can you stabilise this game"): her place
// is saved on the phone at every scene, so trying again or going back to the library loses nothing.
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="title">
      <div className="gate">
        {/* A plain link on purpose: after a break the app is loaded whole again. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="gate-back">‹ The Library</a>
        <div className="gate-title">A page slipped</div>
        <span className="gate-sub">Your place is saved</span>
        <button className="gate-cta" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
