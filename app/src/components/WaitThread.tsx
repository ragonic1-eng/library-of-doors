/**
 * The gilded thread: the one loading bar of the game (owner, 2026-11-22: "when ai is thinking or loading anything
 * scene that is loading there should be a nice loading bar then looks in theme to the game"). A gold thread between
 * two small diamonds, like the rule on a bookplate, filled from the left by a candle-flame that flickers at its head and
 * lets off a spark now and then. Used wherever she waits: a character thinking or about to speak, a stretch being
 * written, a picture being drawn, the next page, the chapter coming in, her Reading being written, her code.
 *
 * `pct`: how far, when the game knows (the chapter's pages). Otherwise it fills over `wait` seconds, slowing as it goes
 * (the usual length of that wait), and never reaches the end by itself, so a long wait still looks alive.
 */
export default function WaitThread({ pct, wait = 30, className = "" }: { pct?: number; wait?: number; className?: string }) {
  const known = typeof pct === "number";
  const at = known ? Math.max(2, Math.min(100, pct)) : undefined;
  return (
    <span
      className={`thread${known ? " known" : ""}${className ? ` ${className}` : ""}`}
      style={{ ["--wait" as string]: `${wait}s` }}
      {...(known ? { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(at!) } : { "aria-hidden": true })}
    >
      <span className="thread-track">
        <span className="thread-fill" style={known ? { width: `${at}%` } : undefined}>
          <span className="thread-flame" />
        </span>
      </span>
    </span>
  );
}
