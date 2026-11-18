// No black screens on a slow connection, in two layers:
// - The whole book is saved on the phone (Cache Storage) in story order from the moment she opens it, so it
//   survives closing the app and later visits need no network for pictures (saveBook).
// - The next few scenes are held in memory, ready to play at once, read from the phone's copy when it has
//   one and from the network otherwise (warm). Older files leave memory above a budget, never those ahead.
import type { Book, Scene } from "./types";

const CAP_BYTES = 160e6; // a phone's comfortable share of memory for pictures
const STORE = "lod-media-v1"; // the phone's saved copy of the book's media
const cache = new Map<string, { blob: string; bytes: number }>(); // remote URL -> object URL, oldest first
const inflight = new Map<string, Promise<void>>();
let total = 0;

/** The in-memory copy of a media file when it has arrived, otherwise the file's own address. */
export const cachedUrl = (url: string) => cache.get(url)?.blob ?? url;
/** Whether a file is already in memory (so it can show at once, with no network wait). */
export const inMemory = (url: string) => cache.has(url);

const store = () => (typeof caches !== "undefined" ? caches.open(STORE).catch(() => null) : Promise.resolve(null));

/** The file from the phone's saved copy, or from the network (saving it on the way). */
async function getFile(url: string): Promise<Blob> {
  const s = await store();
  const hit = await s?.match(url).catch(() => undefined);
  if (hit) return hit.blob();
  const r = await fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  if (s) await s.put(url, r.clone()).catch(() => undefined); // storage full or private mode: just play it
  return r.blob();
}

/** A sound file (a narrator line, music, ambience) as a fresh object URL, from the phone's saved copy when it has
 *  one. Audio is not kept in memory: the caller revokes the URL when the sound is over. Rejects when it cannot be had. */
export async function audioUrl(url: string): Promise<string> {
  return URL.createObjectURL(await getFile(url));
}

function fetchOne(url: string): Promise<void> {
  if (cache.has(url)) return Promise.resolve();
  let p = inflight.get(url);
  if (!p) {
    p = getFile(url)
      .then((b) => {
        cache.set(url, { blob: URL.createObjectURL(b), bytes: b.size });
        total += b.size;
      })
      .catch(() => undefined) // a file that fails here is simply streamed when its beat comes
      .finally(() => inflight.delete(url));
    inflight.set(url, p);
  }
  return p;
}

/** Progress as each file lands: how many are in, how many there are, and which file it was (so a loading page can
 *  count pictures and voices apart). */
export type Progress = (done: number, all: number, url: string) => void;

/** Downloads these files into memory (nearest first, a few at a time); calls onProgress as each one lands. */
export async function warm(urls: string[], onProgress?: Progress, parallel = 3): Promise<void> {
  const list = [...new Set(urls)];
  let next = 0, done = 0;
  const worker = async () => {
    while (next < list.length) {
      const u = list[next++];
      await fetchOne(u);
      onProgress?.(++done, list.length, u);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, list.length) }, worker));
  // Over budget: let go of the oldest files that are not in this window.
  const keep = new Set(list);
  for (const [url, c] of cache) {
    if (total <= CAP_BYTES) break;
    if (keep.has(url)) continue;
    URL.revokeObjectURL(c.blob);
    cache.delete(url);
    total -= c.bytes;
  }
}

/** Saves these files on the phone, in order, a few at a time, skipping what is saved already (or being fetched).
 *  Without Cache Storage (private mode) each file is still fetched once, which primes the browser's own cache.
 *  Never throws: a file that fails streams when its moment comes. Returns the addresses that were already saved. */
export async function saveFiles(urls: string[], onProgress?: Progress, parallel = 2): Promise<Set<string>> {
  const s = await store();
  const list = [...new Set(urls)];
  const saved = new Set(s ? (await s.keys().catch(() => [])).map((r) => r.url) : []);
  const abs = (u: string) => new URL(u, location.href).href;
  let next = 0, done = 0;
  const worker = async () => {
    while (next < list.length) {
      const u = list[next++];
      if (inflight.has(u)) await inflight.get(u); // the scene loader is fetching it: it saves it too
      else if (!saved.has(abs(u)) && !cache.has(u)) {
        try {
          const r = await fetch(u);
          if (r.ok && s) await s.put(u, r);
        } catch { /* offline or storage full: it streams when its beat comes */ }
      }
      onProgress?.(++done, list.length, u);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, list.length) }, worker));
  return saved;
}

/** Saves every listed file on the phone (what lies ahead of her first), then drops saved files under `scope` (the
 *  book's own folder) that the book no longer uses (an older version of a picture). Other books' files are kept, so
 *  both books stay playable offline (they were wiped when the other book was opened, 2026-11-09). Returns how many
 *  files are still not on the phone (a failed or offline fetch), so "saved" is only said when it is true. */
export async function saveBook(urls: string[], scope: string, onProgress?: (done: number, all: number) => void, parallel = 2): Promise<number> {
  const s = await store();
  if (!s) return urls.length;
  const list = [...new Set(urls)];
  const saved = await saveFiles(list, onProgress, parallel);
  const abs = (u: string) => new URL(u, location.href).href;
  const wanted = new Set(list.map(abs));
  const mine = abs(scope);
  for (const k of saved) if (k.startsWith(mine) && !wanted.has(k)) await s.delete(k).catch(() => undefined);
  const have = new Set((await s.keys().catch(() => [])).map((r) => r.url));
  return [...wanted].filter((u) => !have.has(u)).length;
}

// Characters' voices for lines known ahead (each conversation's opening), saved so they play with no connection
// (owner, 2026-11-09: a flight with no internet). Kept apart from the media, which saveBook prunes.
const VOICES = "lod-voice-v1";
// "2" (2026-11-18): takes saved while the main voice model was failing could be the backup provider's voice (another
// person); they are dropped and made again in the character's own voice.
const VOICE_VERSION = "2"; // raise when a character's voice changes, so old saved takes are not replayed
export type Spoken = { bookId: string; character: string; speaker?: string; text: string };
const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16); };
/** The made-up address a saved voice is filed under (never fetched). */
const voiceKey = (v: Spoken) => `/__voice/${VOICE_VERSION}/${v.bookId}/${fnv(`${v.character}|${v.speaker ?? ""}|${v.text}`)}-${v.text.length}`;
const voices = () => (typeof caches !== "undefined" ? caches.open(VOICES).catch(() => null) : Promise.resolve(null));

/** A line's saved voice, or null. */
export async function savedVoice(v: Spoken): Promise<Blob | null> {
  const hit = await (await voices())?.match(voiceKey(v)).catch(() => undefined);
  return hit ? hit.blob() : null;
}

/** Saves the voices of these lines, one at a time, skipping those saved already. `make` voices a line (null when it
 *  cannot); a line that fails is simply shown as text when she is offline. Returns how many are still not saved. */
export async function saveVoices(lines: Spoken[], make: (v: Spoken) => Promise<Blob | null>, onProgress?: (done: number, all: number) => void): Promise<number> {
  const s = await voices();
  let done = 0, missing = 0, failing = 0;
  for (const v of lines) {
    if (!s || failing >= 2) missing++; // two failures in a row: no connection worth waiting on; the next visit tries again
    else if (!(await s.match(voiceKey(v)).catch(() => undefined))) {
      const b = await make(v).catch(() => null);
      const ok = b ? await s.put(voiceKey(v), new Response(b, { headers: { "Content-Type": b.type || "audio/mpeg" } })).then(() => true, () => false) : false;
      if (!ok) missing++;
      failing = ok ? 0 : failing + 1;
    }
    onProgress?.(++done, lines.length);
  }
  return missing;
}

/** Asks the phone not to clear the saved book when space runs low (Android keeps it for an installed app). */
export function keepStorage(): void {
  try { void navigator.storage?.persist?.().catch(() => undefined); } catch { /* not offered */ }
}

/** Every scene she can reach from here within `depth` steps, nearest first (any choice, any branch). */
export function scenesAhead(book: Book, from: string, depth: number): Scene[] {
  const seen = new Set([from]);
  let ring = [from];
  const out: Scene[] = book.scenes[from] ? [book.scenes[from]] : [];
  for (let d = 0; d < depth; d++) {
    const nextRing: string[] = [];
    for (const id of ring) {
      const sc = book.scenes[id];
      if (!sc) continue;
      const nexts = [sc.next, ...(sc.branch ?? []).map((b) => b.next), ...(sc.choices ?? []).flatMap((c) => [c.next, ...(c.branch ?? []).map((b) => b.next)])];
      for (const n of nexts) if (n && !seen.has(n) && book.scenes[n]) { seen.add(n); nextRing.push(n); out.push(book.scenes[n]); }
    }
    ring = nextRing;
  }
  return out;
}
