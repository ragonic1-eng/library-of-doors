"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uiSound } from "@/lib/uiSound";

// A door on the title page. Tapping it does not jump to the book: the door creaks, swings open and its light spills
// into the library, and only then does the book page open (owner, 2026-11-04: entering felt flat).
const OPEN_MS = 1100;

export default function Door({ href, title }: { href: string; title: string }) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const open = (e: React.MouseEvent) => {
    e.preventDefault();
    if (opening) return;
    setOpening(true);
    uiSound("door");
    router.prefetch(href);
    document.querySelector(".doors")?.classList.add("opening");
    // With no connection the page opens from the phone's saved copy (public/sw.js), which needs a full page load.
    setTimeout(() => (navigator.onLine ? router.push(href) : window.location.assign(href)), OPEN_MS);
  };
  return (
    <a href={href} className={`door open ${opening ? "chosen" : ""}`} onClick={open}>
      <span className="door-leaf" aria-hidden="true" />
      <span className="door-light" aria-hidden="true" />
      <span className="door-title">{title}</span>
      <span className="door-sub">Enter</span>
    </a>
  );
}
