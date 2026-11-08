"use client";

import { useEffect } from "react";

// Registers the offline worker (public/sw.js) once per deployment, so the game opens and plays with no connection
// (owner, 2026-11-09: a flight with little or no internet). Not in development, where pages are rebuilt on the fly.
export default function Offline() {
  useEffect(() => {
    const id = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(id)}`, { scope: "/", updateViaCache: "none" }).catch(() => undefined);
  }, []);
  return null;
}
