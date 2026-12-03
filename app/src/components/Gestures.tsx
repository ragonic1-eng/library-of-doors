"use client";

// Moments she does with her hand instead of a tap (owner, 2026-10-28, after the research on Before Your Eyes and
// Florence: the body as the controller is what players remember). A hold: keep a finger down while the dark tries to
// make her let go. A swipe: draw a door open. Both work with the keyboard too, and Skip always passes them.
import { useEffect, useRef, useState } from "react";
import { uiSound } from "@/lib/uiSound";

const RING = 2 * Math.PI * 46;

/** The time she has left: a gold line that thins to nothing and reddens at the end (a timed gesture, 2026-11-05). */
/** A clock that waits while the game is paused or the page is hidden (as the freeze-frame's does): `late` is called once
 *  when `ms` of playing time have gone. Started again whenever `deps` change; `off` holds it stopped. */
export function useClock(ms: number, paused: boolean, late: () => void, deps: unknown[], off = false) {
  const still = useRef(paused), fn = useRef(late);
  still.current = paused;
  fn.current = late;
  useEffect(() => {
    if (off) return;
    let spent = 0, last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = now - last;
      last = now;
      if (still.current || document.visibilityState === "hidden") return;
      spent += dt;
      if (spent >= ms) { clearInterval(t); fn.current(); }
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function TimeBar({ ms, paused }: { ms: number; paused?: boolean }) {
  return (
    <div className="time-bar" aria-hidden="true">
      <i style={{ animationDuration: `${ms}ms`, animationPlayState: paused ? "paused" : undefined }} />
    </div>
  );
}

/** The freeze-frame choice (owner, 2026-11-21: "make player go into tough situation and then pause to give player 2
 *  option"): the moment stands still, one answer under each thumb, while a line drains. When it runs out she has
 *  hesitated, and that is her answer too. The clock stops while the menu is open or the phone is put away. */
export function CrisisPad({ a, b, ms, paused, onPick, onLate, onPulse }: { a: string; b: string; ms: number; paused: boolean; onPick: (side: 0 | 1) => void; onLate: () => void; onPulse?: () => void }) {
  const done = useRef(false);
  const [away, setAway] = useState(false);
  const still = useRef(paused);
  still.current = paused || away;
  useEffect(() => {
    const seen = () => setAway(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", seen);
    let spent = 0, beat = 0, last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = now - last;
      last = now;
      if (done.current || still.current || document.visibilityState === "hidden") return;
      spent += dt;
      beat += dt;
      if (beat >= 1000) { beat -= 1000; onPulse?.(); }
      if (spent >= ms) { done.current = true; onLate(); }
    }, 100);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", seen); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pick = (side: 0 | 1) => {
    if (done.current) return;
    done.current = true;
    onPick(side);
  };
  return (
    <div className="crisis-pad">
      <div className="crisis-sides">
        <button type="button" className="crisis-side" onClick={() => pick(0)}>{a}</button>
        <button type="button" className="crisis-side" onClick={() => pick(1)}>{b}</button>
      </div>
      <TimeBar ms={ms} paused={paused || away} />
    </div>
  );
}

/** A fight she must keep pressing at: each tap fills the ring a step; `count` taps get her through. */
export function TapPad({ prompt, count, within, onTap, onStart, onDone }: { prompt: string; count: number; within?: number; onTap?: () => void; /** Her first tap: a timed fight's clock starts here. */ onStart?: () => void; onDone: () => void }) {
  const [taps, setTaps] = useState(0);
  const finished = useRef(false), begun = useRef(false);
  // The ring jumps to a new place every third tap (owner, 2026-11-25: too easy): she must find it again, fast.
  const [hop, setHop] = useState({ x: 0, y: 0 });
  const tap = () => {
    if (finished.current) return;
    if (!begun.current) { begun.current = true; onStart?.(); }
    onTap?.();
    setTaps((n) => {
      const next = n + 1;
      if (next >= count && !finished.current) { finished.current = true; setTimeout(onDone, 250); }
      else if (next % 3 === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) setHop((h) => ({ x: (h.x >= 0 ? -1 : 1) * (10 + Math.random() * 16), y: -Math.random() * 12 }));
      return next;
    });
  };
  const progress = Math.min(1, taps / count);
  return (
    <div className={`gesture tap ${taps > 0 ? "held" : ""}`}>
      {within && <TimeBar ms={within} />}
      <button
        type="button"
        className={`hold-pad tap-pad ${taps > 0 ? "struck" : ""}`}
        style={{ translate: `${hop.x}vw ${hop.y}dvh` }}
        key={taps} // a fresh element each tap, so the strike animation plays every time
        aria-label={`${prompt} Tap quickly, ${count} times.`}
        onPointerDown={(e) => { e.preventDefault(); tap(); }}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" className="hold-track" />
          <circle cx="50" cy="50" r="46" className="hold-fill" style={{ strokeDasharray: RING, strokeDashoffset: RING * (1 - progress) }} />
        </svg>
        <span className="hold-flame" aria-hidden="true" />
      </button>
      <p className="gesture-prompt">{taps > 0 ? "Again! Keep going…" : prompt}</p>
      {/* What her hand must do, said on the screen: the story's words alone ("Hold on.") did not say tap (2026-11-15). */}
      <p className="swipe-hint" aria-hidden="true">Tap fast: it will not stay still</p>
    </div>
  );
}

export function HoldPad({ prompt, ms, within, calm, whispers, onDone, onLetGo, onPulse, onProgress, onStart, holdingPrompt }: {
  prompt: string;
  ms: number;
  /** A threshold (her eyes opening) or a hold against a clock that ends the story: the ring stays where it is. */
  calm?: boolean;
  /** A timed hold: how long she has to finish it (the line above thins away). */
  within?: number;
  /** Called as the ring fills (0..1), and with 0 when she lets go early. */
  onProgress?: (k: number) => void;
  /** What the prompt says while her finger is down (default "Don't let go…"). */
  holdingPrompt?: string;
  whispers?: string[];
  onDone: () => void;
  /** Letting go before the end: a choice in itself (Night's Bridge). Without it, the hold simply starts again. */
  onLetGo?: () => void;
  /** Called about once a second while she holds (a heartbeat in her hand). */
  onPulse?: () => void;
  /** Her finger first lands: a timed hold's clock starts here. */
  onStart?: () => void;
}) {
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const [whisper, setWhisper] = useState<string | null>(null);
  const start = useRef(0), raf = useRef(0), pulse = useRef<ReturnType<typeof setInterval> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null), talk = useRef<ReturnType<typeof setInterval> | null>(null);
  const finished = useRef(false), holding = useRef(false), begun = useRef(false);
  // Hold steady (owner, 2026-11-25: too easy): on a long hold the ring drifts and her finger must stay on it, or it
  // slips and the hold begins again. Never where letting go is itself a choice, nor against a clock that ends the
  // story, nor on the short holds that open a book, nor with reduced motion.
  const drift = ms >= 3000 && !onLetGo && !within && !calm && typeof matchMedia === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [slipped, setSlipped] = useState(false);
  const padEl = useRef<HTMLButtonElement>(null);

  const stopTimers = () => {
    cancelAnimationFrame(raf.current);
    for (const t of [pulse, talk]) { if (t.current) clearInterval(t.current); t.current = null; }
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stopTimers, []);

  const down = () => {
    if (finished.current || holding.current) return;
    holding.current = true;
    if (!begun.current) { begun.current = true; onStart?.(); }
    setHeld(true);
    start.current = performance.now();
    onPulse?.();
    pulse.current = setInterval(() => onPulse?.(), 1100);
    const k = () => Math.min(1, (performance.now() - start.current) / ms);
    // A real timer decides when the hold is complete; animation frames only draw the ring (phones throttle them
    // in low-power mode, and a hidden page has none at all).
    timer.current = setTimeout(() => {
      finished.current = true;
      holding.current = false;
      stopTimers();
      setProgress(1);
      onProgress?.(1);
      setHeld(false);
      setWhisper(null);
      onDone();
    }, ms);
    if (whispers?.length) talk.current = setInterval(() => setWhisper(k() < 0.08 ? null : whispers[Math.min(whispers.length - 1, Math.floor(k() * whispers.length))]), 250);
    const draw = () => { const v = k(); setProgress(v); onProgress?.(v); if (holding.current) raf.current = requestAnimationFrame(draw); };
    raf.current = requestAnimationFrame(draw);
  };
  const up = () => {
    if (!holding.current || finished.current) return;
    holding.current = false;
    stopTimers();
    setHeld(false);
    setWhisper(null);
    if (onLetGo) { finished.current = true; onLetGo(); return; }
    setProgress(0); // "Hold on" means the whole way through
    onProgress?.(0);
  };
  /** Her finger moved while holding: off the drifting ring, it slips. */
  const stay = (cx: number, cy: number) => {
    if (!drift || !holding.current || finished.current) return;
    const r = padEl.current?.getBoundingClientRect();
    if (!r) return;
    if (Math.hypot(cx - (r.left + r.width / 2), cy - (r.top + r.height / 2)) > r.width * 0.62) { up(); setSlipped(true); setTimeout(() => setSlipped(false), 1400); }
  };

  return (
    <div className={`gesture hold ${held ? "held" : ""} ${drift ? "drift" : ""}`}>
      {within && <TimeBar ms={within} />}
      {whisper && <p key={whisper} className="gesture-whisper">{whisper}</p>}
      <button
        type="button"
        className="hold-pad"
        ref={padEl}
        aria-label={`${prompt} Press and hold${drift ? ", and stay on the ring as it moves" : ""}.`}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } down(); }}
        onPointerMove={(e) => stay(e.clientX, e.clientY)}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } }}
        onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); up(); } }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" className="hold-track" />
          <circle cx="50" cy="50" r="46" className="hold-fill" style={{ strokeDasharray: RING, strokeDashoffset: RING * (1 - progress) }} />
        </svg>
        <span className="hold-flame" aria-hidden="true" />
      </button>
      <p className="gesture-prompt">{held ? (holdingPrompt ?? "Don't let go…") : slipped ? "It slipped. Again." : prompt}</p>
      {!held && <p className="swipe-hint" aria-hidden="true">{drift ? "Press and hold the ring, and stay on it" : "Press and hold the ring"}</p>}
    </div>
  );
}

export function SwipePad({ prompt, onDone, cut, within, onStart }: { prompt: string; onDone: () => void; cut?: boolean; within?: number; /** Her finger first lands: a timed swipe's clock starts here. */ onStart?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0); // 0..1 of the way across
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState(false);
  const from = useRef(0);
  const down = useRef(false); // read at once by each move (state would lag behind a fast flick)
  const begun = useRef(false);
  // One quick stroke (owner, 2026-11-25: too easy): a drag that takes longer than this springs back.
  const QUICK_MS = 650;
  const since = useRef(0);
  const [slow, setSlow] = useState(false);

  const finish = () => {
    if (open) return;
    setOpen(true);
    setX(1);
    if (cut) uiSound("slash");
    setTimeout(onDone, 650); // the panels part (or the blade falls), then the story goes on
  };
  // Measured from wherever her finger lands, so a swipe that starts mid-track or on the right still counts: a little
  // over half the track's width to the right is enough (owner, 2026-11-04: the wing cut ignored her swipe).
  const move = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return;
    const k = Math.max(0, Math.min(1, (clientX - from.current) / ((r.width - 56) * 0.55)));
    if (k > 0.05 && k < 1 && performance.now() - since.current > QUICK_MS) { down.current = false; setDragging(false); setX(0); setSlow(true); return; }
    setX(k);
    if (k >= 1) finish();
  };

  return (
    <div className={`gesture swipe ${cut ? "cut" : ""} ${open ? "open" : ""}`}>
      {within && <TimeBar ms={within} />}
      {open && cut && <div className="cut-slash" aria-hidden="true" />}
      <div className="swipe-door" aria-hidden="true"><i /><i /></div>
      <div
        ref={track}
        className="swipe-track"
        role="button"
        tabIndex={0}
        aria-label={`${prompt} Swipe across, or press Enter.`}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } }}
        onPointerDown={(e) => {
          from.current = e.clientX;
          since.current = performance.now();
          setSlow(false);
          if (!begun.current) { begun.current = true; onStart?.(); }
          down.current = true;
          setDragging(true);
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
        }}
        onPointerMove={(e) => { if (down.current && !open) move(e.clientX); }}
        onPointerUp={() => { down.current = false; setDragging(false); if (!open) setX(0); }}
        onPointerCancel={() => { down.current = false; setDragging(false); if (!open) setX(0); }}
      >
        {cut && <span className="swipe-trail" style={{ width: `calc(${x} * (100% - 56px) + 28px)` }} aria-hidden="true" />}
        <span className="swipe-label">{prompt}</span>
        <span className={`swipe-thumb ${dragging ? "dragging" : ""}`} style={{ left: `calc(${x} * (100% - 56px))` }} aria-hidden="true">{cut ? "⟋" : "›"}</span>
      </div>
      <p className="swipe-hint" aria-hidden="true">{slow ? "Too slow. One quick stroke →" : "Swipe right, in one quick stroke →"}</p>
    </div>
  );
}

// ===================== The games between the story (owner, 2026-11-07) =====================

/** Where the picture on screen really is: the top film, through however it is fitted (cover, or contain on square
 *  screens), positioned and slowly zoomed right now. Null while no picture has loaded. */
export function pictureBox() {
  const el = document.querySelector<HTMLImageElement | HTMLVideoElement>(".film:not(.prev)");
  if (!el) return null;
  const iw = "naturalWidth" in el ? el.naturalWidth : el.videoWidth, ih = "naturalHeight" in el ? el.naturalHeight : el.videoHeight;
  if (!iw || !ih) return null;
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  const k = cs.objectFit === "contain" ? Math.min(r.width / iw, r.height / ih) : Math.max(r.width / iw, r.height / ih);
  const [px, py] = cs.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  const w = iw * k, h = ih * k;
  return { left: r.left + (r.width - w) * px, top: r.top + (r.height - h) * (py ?? 0.5), w, h };
}

/** Find something in the picture, by her own light (owner, 2026-11-25: "some mini game are too easy for a 38 yr old
 *  lady ... make it more exciting"): the picture goes dark and her finger carries a circle of light across it; the thing
 *  glints only while the light is near, and a tap on it finds it. A wrong tap says whether she is warmer or colder; left
 *  alone for a while, the thing glows so she is never stuck. The spot is always on the screen: the picture is cropped to
 *  fill a long phone, which cut the top and bottom tenth off, and a spot there could not be touched (owner: "some
 *  tapping point is out of screen"): it is drawn in to the nearest place she can reach, clear of the words below. */
export function FindPad({ prompt, spot, done: won, onMiss, onDone }: { prompt: string; spot: { x: number; y: number; r: number }; done?: string; onMiss?: () => void; onDone: () => void }) {
  const [miss, setMiss] = useState<{ x: number; y: number; k: number } | null>(null);
  const [found, setFound] = useState<{ x: number; y: number } | null>(null);
  const [hint, setHint] = useState<{ x: number; y: number } | null>(null);
  const [say, setSay] = useState(prompt);
  const [light, setLight] = useState<{ x: number; y: number } | null>(null); // where her light is (the middle until she touches)
  const done = useRef(false), from = useRef<{ x: number; y: number } | null>(null), last = useRef(Infinity);
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const at = () => {
    const b = pictureBox();
    if (!b) return null;
    const m = 34, floor = window.innerHeight - Math.min(120, window.innerHeight * 0.3); // the words sit along the bottom
    return { x: Math.min(window.innerWidth - m, Math.max(m, b.left + spot.x * b.w)), y: Math.min(floor, Math.max(m, b.top + spot.y * b.h)), b };
  };
  useEffect(() => {
    const t = setTimeout(() => { const p = at(); if (p && !done.current) { setHint({ x: p.x, y: p.y }); setSay("There. Something catches the light."); } }, 20000);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const finish = (x: number, y: number) => {
    done.current = true;
    setFound({ x, y });
    uiSound("open");
    setTimeout(onDone, won ? 2200 : 900); // the find blooms gold (and its result is read), then the story goes on
  };
  const reach = (p: NonNullable<ReturnType<typeof at>>) => Math.max(spot.r * p.b.h, 30); // a fingertip's worth of slack on a small screen
  /** Her finger lifts: on the thing, it is found; a plain tap elsewhere is a miss (a drag was only her looking). */
  const lift = (cx: number, cy: number) => {
    if (done.current) return;
    const p = at();
    if (!p) return;
    const d = Math.hypot(cx - p.x, cy - p.y);
    if (d <= reach(p)) { finish(p.x, p.y); return; }
    const dragged = from.current ? Math.hypot(cx - from.current.x, cy - from.current.y) > 16 : false;
    if (dragged) return;
    onMiss?.();
    setMiss({ x: cx, y: cy, k: Date.now() });
    setSay(last.current === Infinity ? "Not there. Look again." : d < last.current ? "Warmer." : "Colder.");
    last.current = d;
  };
  const p = light && !found ? at() : null;
  const near = !!p && !!light && Math.hypot(light.x - p.x, light.y - p.y) < reach(p) * 2.2; // the light is on it: it glints
  return (
    <>
      <div
        className="find-field"
        role="button"
        tabIndex={0}
        aria-label={`${prompt} Move your finger to search, tap it when you see it, or press Enter.`}
        onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } from.current = { x: e.clientX, y: e.clientY }; setLight({ x: e.clientX, y: e.clientY }); }}
        onPointerMove={(e) => { if (from.current || e.pointerType === "mouse") setLight({ x: e.clientX, y: e.clientY }); }}
        onPointerUp={(e) => { lift(e.clientX, e.clientY); from.current = null; }}
        onPointerCancel={() => { from.current = null; }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const q = at(); if (q) finish(q.x, q.y); } }}
      />
      {!found && !still && <div className="find-dark" style={light ? { ["--fx" as string]: `${light.x}px`, ["--fy" as string]: `${light.y}px` } : undefined} aria-hidden="true" />}
      {near && p && !hint && <span className="find-glint" style={{ left: p.x, top: p.y }} aria-hidden="true" />}
      {miss && <span key={miss.k} className="find-miss" style={{ left: miss.x, top: miss.y }} aria-hidden="true" />}
      {hint && !found && <span className="find-hint" style={{ left: hint.x, top: hint.y }} aria-hidden="true" />}
      {found && <span className="find-found" style={{ left: found.x, top: found.y }} aria-hidden="true" />}
      <div className="gesture find">
        <p className="gesture-prompt">{found ? (won ?? "Found.") : say}</p>
        {!found && <p className="swipe-hint" aria-hidden="true">{still ? "Tap it in the picture" : "Search with your finger, then tap it"}</p>}
      </div>
    </>
  );
}

/** The sigils, drawn in one stroke on a unit square, in the order her finger should follow. */
function sigil(shape: "circle" | "star" | "triangle" | "spiral" | "door"): [number, number][] {
  const pts: [number, number][] = [];
  if (shape === "circle") for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + (i / 64) * 2 * Math.PI; pts.push([0.5 + 0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a)]); }
  if (shape === "spiral") for (let i = 0; i <= 90; i++) { const t = i / 90, a = -Math.PI / 2 + t * 4 * Math.PI, r = 0.06 + 0.36 * t; pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]); }
  if (shape === "star" || shape === "triangle") {
    const n = shape === "star" ? 5 : 3, step = shape === "star" ? 2 : 1;
    const corner = (i: number): [number, number] => { const a = -Math.PI / 2 + ((i * step) % n) * (2 * Math.PI / n); return [0.5 + 0.42 * Math.cos(a), 0.54 + 0.42 * Math.sin(a)]; };
    for (let i = 0; i < n; i++) { const [x0, y0] = corner(i), [x1, y1] = corner(i + 1); for (let j = 0; j < 16; j++) pts.push([x0 + ((x1 - x0) * j) / 16, y0 + ((y1 - y0) * j) / 16]); }
    pts.push(corner(0));
  }
  if (shape === "door") { // Door's way through a wall: up one side, over the arch, down the other
    for (let i = 0; i <= 20; i++) pts.push([0.3, 0.9 - (0.45 * i) / 20]);
    for (let i = 1; i <= 32; i++) { const a = Math.PI + (i / 32) * Math.PI; pts.push([0.5 + 0.2 * Math.cos(a), 0.45 + 0.2 * Math.sin(a)]); }
    for (let i = 1; i <= 20; i++) pts.push([0.7, 0.45 + (0.45 * i) / 20]);
  }
  return pts;
}

/** Trace a sigil: one stroke over its faint guide. It holds when she covers nearly all of it without wandering far;
 *  otherwise the line breaks and she draws it again. */
export function TracePad({ prompt, shape, done, onBreak, onDone }: { prompt: string; shape: "circle" | "star" | "triangle" | "spiral" | "door"; done?: string; onBreak?: () => void; onDone: () => void }) {
  const [guide] = useState(() => sigil(shape));
  const pad = useRef<SVGSVGElement>(null);
  const [stroke, setStroke] = useState<[number, number][]>([]);
  const [state, setState] = useState<"ready" | "drawing" | "broken" | "sealed">("ready");
  const drawing = useRef(false);
  // From memory (owner, 2026-11-25: too easy): the guide fades as she begins to draw; after two broken lines it stays.
  const [breaks, setBreaks] = useState(0);
  const point = (e: React.PointerEvent): [number, number] | null => {
    const r = pad.current?.getBoundingClientRect();
    return r ? [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] : null;
  };
  const judge = (s: [number, number][]) => {
    const near = (p: [number, number], set: [number, number][]) => Math.min(...set.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
    const covered = guide.filter((g) => near(g, s) < 0.085).length / guide.length;
    const wandered = s.filter((p) => near(p, guide) > 0.13).length / Math.max(1, s.length);
    return s.length > 12 && covered >= 0.85 && wandered <= 0.2;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (judge(stroke)) { setState("sealed"); uiSound("door"); setTimeout(onDone, done ? 2200 : 900); return; }
    onBreak?.();
    setBreaks((n) => n + 1);
    setState("broken");
    setTimeout(() => { setStroke([]); setState("ready"); }, 900);
  };
  const d = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`).join(" ");
  return (
    <div className={`gesture trace ${state} ${breaks < 2 ? "memory" : ""}`}>
      <svg
        ref={pad}
        className="trace-pad"
        viewBox="0 0 100 100"
        role="button"
        tabIndex={0}
        aria-label={`${prompt} Draw the shape in one stroke, or press Enter.`}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setState("sealed"); setTimeout(onDone, 600); } }}
        onPointerDown={(e) => {
          if (state === "sealed") return;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ }
          const p = point(e);
          drawing.current = true;
          setState("drawing");
          setStroke(p ? [p] : []);
        }}
        onPointerMove={(e) => { if (!drawing.current) return; const p = point(e); if (p) setStroke((s) => [...s, p]); }}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <path className="trace-guide" d={d(guide)} />
        <circle className="trace-start" cx={guide[0][0] * 100} cy={guide[0][1] * 100} r="3.2" />
        {stroke.length > 1 && <path className="trace-ink" d={d(stroke)} />}
      </svg>
      <p className="gesture-prompt">{state === "sealed" ? (done ?? "It holds.") : state === "broken" ? (breaks >= 2 ? "The line breaks. It stays lit this time." : "The line breaks. Again.") : prompt}</p>
      {state === "ready" && breaks < 2 && <p className="swipe-hint" aria-hidden="true">Look well: it fades as you draw</p>}
    </div>
  );
}

const shuffled = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** A battle of wits: each round the foe speaks and she picks the answer that beats it before the line thins away.
 *  A wrong or late answer calls onFail (a dead end) when given; otherwise the foe laughs and it starts again. */
export function DuelPad({ prompt, foe, rounds, within, done, paused, onWrong, onFail, onDone }: {
  paused?: boolean; // the menu is open or the game is on hold: the round's clock waits (audit, 2026-11-25: a phone call lost her the duel)
  prompt: string;
  done?: string;
  foe: string;
  rounds: { line: string; options: string[]; answer: number; also?: number[] }[];
  within: number;
  onWrong?: () => void;
  onFail?: () => void;
  onDone: () => void;
}) {
  const [round, setRound] = useState(0);
  const [tries, setTries] = useState(0); // a fresh shuffle and a fresh timer for every round of every attempt
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [won, setWon] = useState(false);
  const [held, setHeld] = useState<number | null>(null); // the answer that won this round
  const over = useRef(false);
  const r = rounds[round];
  const [order, setOrder] = useState(() => shuffled(rounds[0].options.map((_, i) => i)));
  const goTo = (n: number) => { setOrder(shuffled(rounds[n].options.map((_, i) => i))); setRound(n); setVerdict(null); };
  const wrong = () => {
    if (over.current || verdict) return;
    onWrong?.();
    setVerdict("wrong");
    if (onFail) { over.current = true; setTimeout(onFail, 900); return; }
    setTimeout(() => { goTo(0); setTries((n) => n + 1); }, 1400);
  };
  // Each round is quicker than the last (owner, 2026-11-25: too easy): the whole time, then three quarters, then six tenths.
  const pace = Math.round(within * ([1, 0.75, 0.6][round] ?? 0.6));
  useClock(pace, !!paused, wrong, [round, tries, verdict], !!verdict);
  const pick = (i: number) => {
    if (over.current || verdict) return;
    if (i !== r.answer && !(r.also ?? []).includes(i)) { wrong(); return; }
    setHeld(i);
    setVerdict("right");
    uiSound("tap");
    setTimeout(() => {
      if (round + 1 >= rounds.length) { over.current = true; if (!done) { onDone(); return; } setWon(true); setTimeout(onDone, 2000); return; }
      goTo(round + 1);
    }, 800);
  };
  return (
    <div className={`gesture duel ${verdict ?? ""}`}>
      <p className="duel-prompt">{prompt}</p>
      {!verdict && <TimeBar key={`${round}-${tries}`} ms={pace} />}
      <p className="duel-round" aria-hidden="true">{rounds.map((_, i) => <i key={i} className={i < round || (i === round && verdict === "right") ? "won" : i === round ? "now" : ""} />)}</p>
      <p className="duel-foe"><span className="duel-name">{foe}</span>{won ? done : verdict === "wrong" ? (onFail ? "That is not an answer." : "Ha. Not good enough. Again, from the top.") : r.line}</p>
      <ul className="duel-options">
        {order.map((i) => (
          <li key={`${round}-${tries}-${i}`}>
            <button type="button" className={verdict === "right" && i === held ? "won" : ""} onClick={() => pick(i)} disabled={!!verdict}>{r.options[i]}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
