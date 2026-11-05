"use client";

// Moments she does with her hand instead of a tap (owner, 2026-10-28, after the research on Before Your Eyes and
// Florence: the body as the controller is what players remember). A hold: keep a finger down while the dark tries to
// make her let go. A swipe: draw a door open. Both work with the keyboard too, and Skip always passes them.
import { useEffect, useRef, useState } from "react";
import { uiSound } from "@/lib/uiSound";

const RING = 2 * Math.PI * 46;

/** The time she has left: a gold line that thins to nothing and reddens at the end (a timed gesture, 2026-11-05). */
export function TimeBar({ ms }: { ms: number }) {
  return (
    <div className="time-bar" aria-hidden="true">
      <i style={{ animationDuration: `${ms}ms` }} />
    </div>
  );
}

/** A fight she must keep pressing at: each tap fills the ring a step; `count` taps get her through. */
export function TapPad({ prompt, count, within, onTap, onDone }: { prompt: string; count: number; within?: number; onTap?: () => void; onDone: () => void }) {
  const [taps, setTaps] = useState(0);
  const finished = useRef(false);
  const tap = () => {
    if (finished.current) return;
    onTap?.();
    setTaps((n) => {
      const next = n + 1;
      if (next >= count && !finished.current) { finished.current = true; setTimeout(onDone, 250); }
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
    </div>
  );
}

export function HoldPad({ prompt, ms, within, whispers, onDone, onLetGo, onPulse, onProgress, holdingPrompt }: {
  prompt: string;
  ms: number;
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
}) {
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const [whisper, setWhisper] = useState<string | null>(null);
  const start = useRef(0), raf = useRef(0), pulse = useRef<ReturnType<typeof setInterval> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null), talk = useRef<ReturnType<typeof setInterval> | null>(null);
  const finished = useRef(false), holding = useRef(false);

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

  return (
    <div className={`gesture hold ${held ? "held" : ""}`}>
      {within && <TimeBar ms={within} />}
      {whisper && <p key={whisper} className="gesture-whisper">{whisper}</p>}
      <button
        type="button"
        className="hold-pad"
        aria-label={`${prompt} Press and hold.`}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } down(); }}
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
      <p className="gesture-prompt">{held ? (holdingPrompt ?? "Don't let go…") : prompt}</p>
    </div>
  );
}

export function SwipePad({ prompt, onDone, cut, within }: { prompt: string; onDone: () => void; cut?: boolean; within?: number }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0); // 0..1 of the way across
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState(false);
  const from = useRef(0);
  const down = useRef(false); // read at once by each move (state would lag behind a fast flick)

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
      <p className="swipe-hint" aria-hidden="true">Swipe right →</p>
    </div>
  );
}
