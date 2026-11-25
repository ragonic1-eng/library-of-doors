"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { pictureBox } from "@/components/Gestures";
import { uiSound } from "@/lib/uiSound";
import { bookOpenFor, developerOn, loadProfile, placeIn } from "@/lib/state/profile";
import Ambience from "@/components/Ambience";

// The entrance (owner, 2026-11-12: "it's not a mystical vibe; what is this lamp; the flow is wrong"). The title page is
// the library itself, Lucienne's reading room with the Doors wall, as it is filmed in the Sandman. It opens dark, lit
// by nothing. Her first touch lights the lantern on the table: the room comes up out of the dark from the lantern,
// the theme rises, the dedication is said once. The doors are the doors in the picture. Touching one walks her into it:
// the camera goes through the door and the book opens on its first frame, with no second title page between
// (production/entrance-research.md). The lighting is filmed: a clip of the lantern's flame rising, made on the same
// plate, plays from her touch and stays on its last frame; the dark mask opens over it.

export interface LibraryBook {
  id: string;
  title: string;
  part: string; // "Book One": the order of the books, said on every door
  state: "open" | "building" | "locked";
  box: { x: number; y: number; w: number; h: number }; // its whole door in the picture, 0..1 of width and height
  order?: string[]; // its scene ids in order, so a saved place can be named by its chapter
  ends?: string[]; // the scenes that close the book: a place there means she has finished it
  before?: { id: string; part: string; ends: string[] }; // the book before it: this door opens once that one is finished
  episodes?: Record<string, string>; // scene id -> chapter title, for the scenes that open a chapter
}

const LANTERN = { x: 0.502, y: 0.76 };
const PARTS = ["Book One", "Book Two", "Book Three", "Book Four", "Book Five"], ROMAN = ["I", "II", "III", "IV", "V"];
// The nameplates stand in one row across the doors, at the same height, each no wider than the space to its neighbours,
// so they can never run into each other (owner, 2026-11-18: "I dont want button to scatter like this").
const PLATE_ROW = 0.55;
const PLATE = { w: 1376, h: 768 }; // the library picture's size
/** Where the picture is on screen. If it could not load (no connection, and not kept on this phone), where it would
 *  be: the doors are laid out all the same, so the room is never left with nothing to touch. */
const room = () => {
  const b = pictureBox();
  if (b) return b;
  const k = Math.max(window.innerWidth / PLATE.w, window.innerHeight / PLATE.h);
  return { left: (window.innerWidth - PLATE.w * k) / 2, top: (window.innerHeight - PLATE.h * k) * 0.4, w: PLATE.w * k, h: PLATE.h * k };
};
const THROUGH_MS = 1400; // the walk through the door, before the book page opens
const STUCK_MS = 12000; // a book that has not opened by now is not going to: the doors come back
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");
const read = (k: string, d: string) => { try { return localStorage.getItem(`lod.${k}`) ?? d; } catch { return d; } };

export default function Library({ books, picture, clip }: { books: LibraryBook[]; picture: string; clip?: string }) {
  const router = useRouter();
  const [lit, setLit] = useState<"dark" | "lighting" | "lit">("dark");
  const [spots, setSpots] = useState<Record<string, { left: number; top: number; width: number; height: number; plateTop: number; plateW: number }>>({});
  const [lantern, setLantern] = useState<{ left: number; top: number } | null>(null);
  const [through, setThrough] = useState<string | null>(null); // the book whose door she is walking through
  const [notYet, setNotYet] = useState<string | null>(null);
  const [where, setWhere] = useState<Record<string, string>>({}); // book id -> the chapter her saved place is in
  const [unsaved, setUnsaved] = useState(false); // sent back by the offline worker: that book is not on this phone yet
  const [sealed, setSealed] = useState<Record<string, string>>({}); // book id -> the book to finish first ("Book One")
  const [here, setHere] = useState<string | null>(null); // the door that is hers now: the book she last played, or Book One
  const [devTick, setDevTick] = useState(0);
  const [peek, setPeek] = useState<string | null>(null); // the book whose row she is touching: its door glows
  const img = useRef<HTMLImageElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const going = useRef(false);

  // The library is kept alive while a book is open (cacheComponents), so coming back found it as it was left: in the
  // middle of the walk through a door, zoomed in, with no doors to touch (owner, 2026-11-12, a frozen blurred door).
  // Every time it is shown again it stands in the lit room, whole.
  const whole = () => {
    going.current = false;
    setThrough(null);
    for (const el of [img.current, vid.current]) if (el) el.style.transformOrigin = "";
  };
  useEffect(() => {
    const t = setTimeout(() => {
      whole();
      if (new URLSearchParams(window.location.search).has("unsaved")) { setUnsaved(true); window.history.replaceState(null, "", "/"); }
    }, 0);
    window.addEventListener("pageshow", whole);
    return () => { clearTimeout(t); window.removeEventListener("pageshow", whole); };
  }, []);

  // Back from a book, the page has already been touched: the room is lit from the start.
  useEffect(() => {
    const t = setTimeout(() => {
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) setLit("lit");
    // Her saved place in each book (each book keeps its own), named by its chapter, so the door itself is "Continue".
    const p = loadProfile();
    const w: Record<string, string> = {};
    for (const b of books) {
      const at = placeIn(p, b.id);
      if (at && b.ends?.includes(at)) { w[b.id] = "Finished"; continue; }
      if (!at || !b.order || !b.episodes) continue;
      const i = b.order.indexOf(at);
      for (let k = i; k >= 0; k--) { const t = b.episodes[b.order[k]]; if (t) { w[b.id] = t.replace(/^Part [^\u00b7]+\u00b7 /, ""); break; } }
    }
    setWhere(w);
    // The books open in order: a door whose book before it is unfinished stays shut (the owner's code opens them all).
    const dev = developerOn();
    const shut: Record<string, string> = {};
    for (const b of books) if (b.state === "open" && !dev && !bookOpenFor(p, b.id, b.before)) shut[b.id] = b.before!.part;
    setSealed(shut);
    // One door is hers now and alone breathes: the book she last played (the one after it, once that is finished),
    // or the first book if she has played none.
    const opens = books.filter((b) => b.state === "open" && !shut[b.id]);
    const last = Math.max(0, opens.findIndex((b) => b.id === p.position?.book));
    setHere((w[opens[last]?.id] === "Finished" && opens[last + 1] ? opens[last + 1] : opens[last])?.id ?? null);
    }, 0);
    return () => clearTimeout(t);
  }, [books, devTick]);
  // Developer mode switched on or off in Settings (TitleSettings.tsx): the doors are reckoned again.
  useEffect(() => {
    const again = () => setDevTick((n) => n + 1);
    document.addEventListener("lod:dev", again);
    return () => document.removeEventListener("lod:dev", again);
  }, []);

  // Where the doors and the lantern are on screen right now (the picture is fitted to the screen and slowly moves).
  useEffect(() => {
    const place = () => {
      const b = room();
      setLantern({ left: b.left + LANTERN.x * b.w, top: b.top + LANTERN.y * b.h });
      const mid = books.map((bk) => (bk.box.x + bk.box.w / 2) * b.w);
      setSpots(Object.fromEntries(books.map((bk, i) => {
        const room = Math.min(...mid.filter((_, j) => j !== i).map((m) => Math.abs(m - mid[i])), b.w);
        const top = b.top + bk.box.y * b.h;
        return [bk.id, { left: b.left + bk.box.x * b.w, top, width: bk.box.w * b.w, height: bk.box.h * b.h, plateTop: b.top + PLATE_ROW * b.h - top, plateW: Math.min(room - 10, 190) }];
      })));
    };
    const first = setTimeout(place, 0), every = setInterval(place, 500);
    window.addEventListener("resize", place);
    return () => { clearTimeout(first); clearInterval(every); window.removeEventListener("resize", place); };
  }, [books]);

  /** Her first touch: the lantern lights, and with it the sound and the full screen (one gesture does all three). */
  const light = () => {
    if (lit !== "dark") return;
    setLit("lighting");
    uiSound("lantern");
    const v = vid.current;
    if (v && !matchMedia("(prefers-reduced-motion: reduce)").matches) { v.currentTime = 0; v.play().then(() => v.classList.add("on")).catch(() => { /* the still underneath is the same frame */ }); }
    document.dispatchEvent(new CustomEvent("lod:lantern")); // TitleControls: music, full screen, landscape
    setTimeout(() => setLit("lit"), 2600);
  };

  const enter = (b: LibraryBook) => {
    if (lit !== "lit" || going.current) return;
    if (b.state !== "open" || sealed[b.id]) {
      uiSound("tap");
      setNotYet(b.id);
      setTimeout(() => setNotYet((n) => (n === b.id ? null : n)), 1800);
      return;
    }
    going.current = true;
    uiSound("door");
    document.dispatchEvent(new CustomEvent("lod:door")); // the theme falls away as she goes through
    const href = `/play/${b.id}`;
    router.prefetch(href);
    // The camera goes through this door: the picture grows from where the door is.
    const box = room();
    for (const el of [img.current, vid.current]) if (el) {
      const r = el.getBoundingClientRect();
      el.style.transformOrigin = `${box.left + (b.box.x + b.box.w / 2) * box.w - r.left}px ${box.top + (b.box.y + b.box.h / 2) * box.h - r.top}px`;
    }
    setThrough(b.id);
    // Entered from the library on one continuous touch: the book opens at once, with no second gate (Player.tsx).
    // With no connection the page must load whole from the phone (public/sw.js), which forgets the touch, so the book
    // keeps its own gate then. The game is asked whether it can be reached, during the walk: a phone that has just lost
    // its connection, or is on wifi with no internet, still says it is online (owner, 2026-11-12: "jam at home menu").
    const reached = navigator.onLine
      ? fetch("/api/version", { cache: "no-store", signal: AbortSignal.timeout(THROUGH_MS - 200) }).then((r) => r.ok, () => false)
      : Promise.resolve(false);
    setTimeout(() => void reached.then((ok) => {
      try { if (ok) sessionStorage.setItem("lod.enter", b.id); else sessionStorage.removeItem("lod.enter"); } catch { /* private mode */ }
      if (ok) router.push(href); else window.location.assign(href);
    }), THROUGH_MS);
    setTimeout(whole, STUCK_MS);
  };

  // The books in reading order (the doors in the picture stand Two, Three, Four, One).
  const shelf = [...books].sort((x, y) => PARTS.indexOf(x.part) - PARTS.indexOf(y.part));
  const src = `${CLIP_BASE}/${picture}`;
  const wants = read("dedication", "") !== "seen"; // the dedication is said once per phone

  return (
    <div className={`library ${lit} ${through ? "through" : ""}`} onClick={lit === "dark" ? light : undefined} role={lit === "dark" ? "button" : undefined} tabIndex={lit === "dark" ? 0 : undefined} aria-label={lit === "dark" ? "Light the lantern" : undefined} onKeyDown={(e) => { if (lit === "dark" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); light(); } }}>
      <div className="sway">
        <img ref={img} className="film" src={src} alt="" />
        {clip && <video ref={vid} className="film lantern-film" src={`${CLIP_BASE}/${clip}`} muted playsInline preload="auto" aria-hidden="true" />}
        <Ambience fx="dust" />
        <div className="library-dark" style={lantern ? { ["--lx" as string]: `${lantern.left}px`, ["--ly" as string]: `${lantern.top}px` } : undefined} />
        <div className="vignette" />
      </div>
      {lantern && lit === "dark" && <span className="lantern-hint" style={{ left: lantern.left, top: lantern.top }} aria-hidden="true" />}
      {lantern && lit === "dark" && <p className="lantern-word" style={{ left: lantern.left, top: lantern.top }} aria-hidden="true">Touch the lantern</p>}
      <div className="library-title" aria-hidden={lit === "dark" ? undefined : true}>
        <h1>The Library of Doors</h1>
        <p className="sub">for Aurie</p>
      </div>
      {lit !== "dark" && wants && <p className="dedication library-dedication" onAnimationEnd={() => { try { localStorage.setItem("lod.dedication", "seen"); } catch { /* private mode */ } }}>Specially prepared and programmed for Charmaine Lim</p>}
      {/* The main menu (owner, 2026-11-25: "throwing buttons around ... untidy"): one panel over the bookshelves at the
          left, where no door is hidden: the title, the four books in reading order with her own as the lit "Continue"
          row, and (from TitleControls) one footer row for settings, music and full screen. The doors carry no labels:
          the door of the row she touches glows instead. */}
      {lit === "lit" && !through && (
        <nav className="library-menu" aria-label="The books">
          <header className="lm-head">
            <p className="lm-kicker">for Aurie</p>
            <h2>The Library<br />of Doors</h2>
            <span className="lm-rule" aria-hidden="true" />
          </header>
          <ol className="lm-books">
            {shelf.map((b, n) => {
              const mine = here === b.id, shut = !!sealed[b.id] || b.state !== "open";
              const state = sealed[b.id] ? `After ${sealed[b.id]}` : b.state !== "open" ? "Not yet written" : !where[b.id] ? "Begin" : where[b.id] === "Finished" ? "Finished · open again" : where[b.id];
              return (
                <li key={b.id}>
                  <button className={`lm-book ${mine ? "mine" : ""} ${shut ? "shut" : ""} ${notYet === b.id ? "nudge" : ""}`} onClick={() => enter(b)} onPointerEnter={() => setPeek(b.id)} onPointerLeave={() => setPeek(null)} onFocus={() => setPeek(b.id)} onBlur={() => setPeek(null)}
                    aria-label={sealed[b.id] ? `${b.part}, ${b.title}: finish ${sealed[b.id]} first` : b.state === "open" ? `${b.part}, ${b.title}: ${!where[b.id] ? "begin" : where[b.id] === "Finished" ? "finished, open again" : `continue, ${where[b.id]}`}` : `${b.part}, ${b.title}: not yet written`}>
                    <span className="lm-num" aria-hidden="true">{ROMAN[n] ?? n + 1}</span>
                    <span className="lm-text">
                      {mine && <span className="lm-do">{!where[b.id] ? "Begin" : where[b.id] === "Finished" ? "Finished" : "Continue"}</span>}
                      <span className="lm-name">{b.title}</span>
                      {!(mine && !where[b.id]) && <span className="lm-state">{mine && where[b.id] === "Finished" ? "Open again" : state}</span>}
                    </span>
                    <span className="lm-mark" aria-hidden="true">
                      {shut
                        ? <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><rect x="5.5" y="10.5" width="13" height="9" rx="1.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
                        : <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {unsaved && <p className="lm-note">Connect once to save that book on this phone.</p>}
        </nav>
      )}
      {lit === "lit" && !through && books.map((b) => {
        const s = spots[b.id];
        if (!s) return null;
        return (
          <button key={b.id} className={`hot ${sealed[b.id] ? "sealed" : b.state} ${here === b.id ? "here" : ""} ${peek === b.id ? "peek" : ""} ${notYet === b.id ? "shut" : ""}`} style={{ left: s.left, top: s.top, width: s.width, height: s.height }} onClick={() => enter(b)} tabIndex={-1} aria-hidden="true">
            <i aria-hidden="true" />
          </button>
        );
      })}
      {through && <div className="library-veil" aria-hidden="true"><span>{books.find((b) => b.id === through)?.title}</span></div>}
    </div>
  );
}
