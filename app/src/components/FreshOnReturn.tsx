"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

// A page is kept alive while another is open (cacheComponents), so a book she left through its menu was still sitting
// on that "Paused" menu when she walked back in through its door (owner, 2026-11-12: "bugged... messy"). Her place is
// saved on the phone at every scene, so nothing needs keeping: when the page is put away its contents are thrown out,
// and coming back opens the book fresh at her saved place, exactly like a first visit.
export default function FreshOnReturn({ children }: { children: ReactNode }) {
  const [n, setN] = useState(0);
  useEffect(() => () => setN((x) => x + 1), []); // the cleanup runs when the page is put away
  return <Fragment key={n}>{children}</Fragment>;
}
