// Recent lines and heard lines, kept on the phone per book (visual-novel engines lessons, 2026-11-25: Ren'Py's history
// and "skip what I've seen"). Recent lines survive a reload and can be heard again; heard lines let a held Skip pass
// only what she has already heard and stop at the first new one.

/** One line in Recent lines. `file`: a recorded narrator line (heard again from its recording); `voice`: a character's
 *  made voice (asked for again). */
export type Said = { who: string; text: string; file?: boolean; voice?: { character: string; speaker?: string } };

export const BACKLOG_MAX = 250;
const said = (bookId: string) => `lod.backlog.${bookId}`;
const heard = (bookId: string) => `lod.heard.${bookId}`;

export function loadBacklog(bookId: string): Said[] {
  try { const l = JSON.parse(localStorage.getItem(said(bookId)) ?? "[]"); return Array.isArray(l) ? l.slice(-BACKLOG_MAX) : []; } catch { return []; }
}

/** Adds a line (not twice in a row) and keeps the newest BACKLOG_MAX. */
export function keepSaid(list: Said[], s: Said): Said[] {
  if (list[list.length - 1]?.text === s.text) return list;
  const out = [...list, s];
  return out.length > BACKLOG_MAX ? out.slice(-BACKLOG_MAX) : out;
}

export function saveBacklog(bookId: string, list: Said[]) {
  try { localStorage.setItem(said(bookId), JSON.stringify(list)); } catch { /* full or private: kept for this visit only */ }
}

/** The narrator lines (by their line id) she has heard in this book, or null when nothing was ever kept. */
export function loadHeard(bookId: string): Set<string> | null {
  try { const s = localStorage.getItem(heard(bookId)); return s === null ? null : new Set(s.split(",").filter(Boolean)); } catch { return null; }
}

export function saveHeard(bookId: string, ids: Set<string>) {
  try { localStorage.setItem(heard(bookId), [...ids].join(",")); } catch { /* kept for this visit only */ }
}

/** "Erase all my progress": every book's recent and heard lines go too. */
export function eraseLines() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("lod.backlog.") || k.startsWith("lod.heard.")) localStorage.removeItem(k);
  } catch { /* nothing kept */ }
}
