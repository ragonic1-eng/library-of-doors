// Her play, sent to the game's own store a few lines at a time so it can be read afterwards (api/playlog; owner,
// 2026-11-22: "I want to keep my chat if not I can't trouble shoot the game"). Every line shown or typed goes in with
// its scene and who said it; "(game)" lines say what the game made of a beat. Never in the way of the story: a line
// that cannot be sent waits for the next one, and the oldest are dropped when too many wait.

interface Entry { t: number; scene: string; who: string; text: string }

const KEY = "lod.playlog.id";
const WAIT_MS = 5000, BATCH = 60, MOST = 240;
let book = "", timer: ReturnType<typeof setTimeout> | null = null, listening = false;
const queue: Entry[] = [];

/** A random word this phone makes up once: it tells one phone's play from another's, and names no one. */
function phone(): string {
  try {
    let v = localStorage.getItem(KEY);
    if (!v || !/^[a-z0-9]{8,20}$/.test(v)) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join(""); localStorage.setItem(KEY, v); }
    return v;
  } catch { return "nostorage"; }
}

function send(leaving = false) {
  timer = null;
  if (!queue.length || !book) return;
  const batch = queue.splice(0, BATCH), body = JSON.stringify({ id: phone(), book, entries: batch });
  // As she leaves the page, the browser carries the last lines out by itself.
  if (leaving && navigator.sendBeacon?.("/api/playlog", new Blob([body], { type: "application/json" }))) return;
  fetch("/api/playlog", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true })
    .then((res) => { if (res.status >= 500 && res.status !== 503) throw new Error(String(res.status)); })
    .catch(() => { queue.unshift(...batch); }) // tried again with the next line
    .finally(() => { if (queue.length > BATCH && !timer) timer = setTimeout(send, WAIT_MS); });
}

/** Keep one line of her play. `who`: "You", a character's name, "Narrator", or "(game)" for what the game made of it. */
export function keepLine(bookId: string, scene: string, who: string, text: string) {
  if (typeof window === "undefined" || !text.trim()) return;
  book = bookId;
  queue.push({ t: Date.now(), scene, who, text: text.slice(0, 2000) });
  if (queue.length > MOST) queue.splice(0, queue.length - MOST);
  if (!listening) { listening = true; window.addEventListener("pagehide", () => send(true)); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") send(true); }); }
  timer ??= setTimeout(send, WAIT_MS);
}
