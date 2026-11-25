// Offline play (owner, 2026-11-09: she may play on a plane with little or no internet).
// - The game's own pages and code are kept on the phone (one copy per deployment, `?v=` on this script), so the
//   Library and every book open with no connection. Pages try the network first, briefly, so an update still arrives.
// - Media the player saved on the phone (lod-media-v1, see src/lib/story/preload.ts) is answered from there, including
//   the byte ranges a video or sound asks for, so clips, effects and reaction loops play with no connection.
// Everything else (the AI routes) goes to the network as usual; the player falls back when it fails.
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const SHELL = `lod-shell-${VERSION}`;
const MEDIA = "lod-media-v1";
const PAGE_WAIT_MS = 3500; // airline wifi with no paid access answers nothing: the saved page opens after this

const staticRefs = (text) => [...new Set((text.match(/\/_next\/static\/[^"'()\s\\]+/g) || []))];

/** The Library page, every book page it links to, and the code, styles and fonts they name. */
async function keepShell() {
  const cache = await caches.open(SHELL);
  const home = await fetch("/", { cache: "no-store" });
  if (!home.ok) return;
  const html = await home.clone().text();
  await cache.put("/", home);
  // The book pages are named on the home page (data-books). They used to be read from its links, and when the doors
  // replaced the links (2026-11-12) no book was kept any more: with no connection a door led back to the home page.
  const named = (html.match(/data-books="([^"]*)"/) || [])[1] || "";
  const pages = [...new Set(named.split(" ").filter((p) => /^\/play\/[a-z0-9-]+$/.test(p)))];
  const files = new Set([...staticRefs(html), "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"]);
  for (const p of pages) {
    const r = await fetch(p, { cache: "no-store" }).catch(() => null);
    if (!r || !r.ok) continue;
    staticRefs(await r.clone().text()).forEach((f) => files.add(f));
    await cache.put(p, r);
  }
  // The library's own picture and lantern clip, named in the home page. They were not kept, so with no connection the
  // room came back black with no doors to touch (owner, 2026-11-12: "the game just jam at home menu").
  const media = [...new Set((html.match(/src="[^"]+\.(?:jpg|jpeg|png|webp|mp4)(?:\?[^"]*)?"/g) || []).map((m) => new URL(m.slice(5, -1), self.location.origin).href))];
  for (const m of media) {
    if (await cache.match(m)) continue; // this shell, not any cache: the old shell is deleted on activate, and the library picture went with it (audit, 2026-11-25)
    const r = await fetch(m).catch(() => null);
    if (r && r.ok) await cache.put(m, r);
  }
  for (const f of files) {
    if (await cache.match(f)) continue;
    const r = await fetch(f).catch(() => null);
    if (!r || !r.ok) continue;
    if (f.endsWith(".css")) staticRefs(await r.clone().text()).forEach((x) => files.add(x)); // fonts named in the styles
    await cache.put(f, r);
  }
}

self.addEventListener("install", (e) => {
  e.waitUntil(keepShell().catch(() => undefined).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("lod-shell-") && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

/** A saved file, cut to the byte range the element asked for (videos and sounds read in pieces). */
async function ranged(req, hit) {
  const range = req.headers.get("Range");
  if (!range) return hit;
  const blob = await hit.blob();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1;
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": hit.headers.get("Content-Type") || blob.type,
      "Content-Range": `bytes ${start}-${end}/${blob.size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

/** A page: the network if it answers in time (kept for next time), else the saved copy. */
async function page(req) {
  const cache = await caches.open(SHELL);
  const path = new URL(req.url).pathname;
  const net = fetch(req).then((r) => {
    if (r.ok) void cache.put(path, r.clone());
    return r;
  });
  const late = new Promise((r) => setTimeout(r, PAGE_WAIT_MS, null));
  const first = await Promise.race([net.catch(() => null), late]);
  if (first) return first;
  const saved = await cache.match(path);
  if (saved) return saved;
  try {
    return await net;
  } catch (err) {
    // A page that was never kept on this phone: back to the library, which says so. Never the library under the book's
    // address: its doors then led back to itself, and the game sat on the home page (owner, 2026-11-12).
    if (path !== "/" && (await cache.match("/"))) return Response.redirect("/?unsaved=1", 302);
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.origin === self.location.origin) return e.respondWith(page(req));
  // The game's code and styles never change under one name: the saved copy, else the network (then kept).
  if (url.origin === self.location.origin && url.pathname.startsWith("/_next/static/")) {
    return e.respondWith(caches.open(SHELL).then(async (c) => (await c.match(req)) || fetch(req).then((r) => {
      if (r.ok) void c.put(req, r.clone());
      return r;
    })));
  }
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
  // Media and icons: the phone's saved copy when it has one (the address includes its version), else the network.
  if (/\.(mp4|mp3|jpg|jpeg|png|webp|wav)$/i.test(url.pathname)) {
    e.respondWith((async () => {
      const hit = (await (await caches.open(MEDIA)).match(req.url)) || (await caches.match(req.url));
      return hit ? ranged(req, hit) : fetch(req);
    })());
  }
});
