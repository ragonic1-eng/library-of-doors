import type { Consequence, Effect, Profile, Requires } from "@/lib/story/types";

const KEY = "library-of-doors.profile.v1";

export function newProfile(name = "Aurie"): Profile {
  return {
    name,
    traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 },
    relics: [],
    completed: [],
    flags: {},
    vars: {},
    memory: [],
    relations: {},
    echoes: [],
    playerModel: {},
    position: null,
  };
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return newProfile();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...newProfile(), ...(JSON.parse(raw) as Profile) };
  } catch {
    /* storage unavailable: play from a fresh profile */
  }
  return newProfile();
}

export function saveProfile(p: Profile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

/** Everything she has done, in every book, gone from this phone (owner, 2026-11-12: "there is no full reset or delete
 *  save data... I wanted to test but I can't delete my progress"). Her settings (sound, text size) and the books saved
 *  for offline play are kept; the dedication is said again, as on a first visit. */
export function eraseProfile() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem("lod.dedication");
    window.sessionStorage.removeItem("lod.enter");
  } catch {
    /* storage unavailable: there was nothing kept */
  }
}

export function applyEffect(p: Profile, bookId: string, e: Effect | undefined): Profile {
  if (!e) return p;
  const next: Profile = structuredClone(p);
  for (const [t, d] of Object.entries(e.traits ?? {})) {
    const k = t as keyof Profile["traits"];
    next.traits[k] = clamp(next.traits[k] + (d ?? 0), -10, 10);
  }
  if (e.flags) next.flags[bookId] = { ...(next.flags[bookId] ?? {}), ...e.flags };
  if (e.vars) {
    const v = { ...(next.vars[bookId] ?? {}) };
    for (const [k, d] of Object.entries(e.vars)) v[k] = (v[k] ?? 0) + d;
    next.vars[bookId] = v;
  }
  if (e.relic && !next.relics.includes(e.relic)) next.relics.push(e.relic);
  return next;
}

export function remember(p: Profile, note: string | null | undefined): Profile {
  if (!note) return p;
  const memory = [...p.memory, note].slice(-60);
  return { ...p, memory };
}

const short = (s: string, n: number) => { const t = s.replace(/\*/g, "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/** She said or did something in front of these people: it is kept, for them and for the storyteller (80 a book). */
export function witness(p: Profile, bookId: string, sc: { id: string; title: string; where?: string }, by: string[], her: string, then?: string | null): Profile {
  if (!short(her, 10)) return p;
  const item = { id: sc.id, at: sc.where ?? sc.title, by: [...new Set(by)], her: short(her, 170), ...(then && short(then, 10) ? { then: short(then, 150) } : {}) };
  return { ...p, recall: { ...(p.recall ?? {}), [bookId]: [...(p.recall?.[bookId] ?? []), item].slice(-80) } };
}

/** What is remembered of her in a book: all of it (the storyteller), or only what `who` was there for. */
export function recallOf(p: Profile, bookId: string, who?: string) {
  const all = p.recall?.[bookId] ?? [];
  return who ? all.filter((r) => r.by.includes(who)) : all;
}

/** A memory as one line for a prompt: where, what she did, what came of it. */
export const recallLine = (r: { at: string; her: string; then?: string }) => `- In ${r.at}, she said or did: "${r.her}"${r.then ? ` (${r.then})` : ""}`;

export function relationOf(p: Profile, who: string) {
  return p.relations?.[who] ?? { trust: 0, fear: 0 };
}

export function adjustRelation(p: Profile, who: string, trust = 0, fear = 0): Profile {
  if (!trust && !fear) return p;
  const r = relationOf(p, who);
  return {
    ...p,
    relations: { ...(p.relations ?? {}), [who]: { trust: clamp(r.trust + trust, -5, 5), fear: clamp(r.fear + fear, -5, 5) } },
  };
}

/** Flag name recording that a consequence already fired (each fires at most once per playthrough). */
export const consequenceFlag = (tag: string) => `C_${tag}`;

/** Apply one fired consequence: its effects, the speaker's feelings, its echo, and its one-time flag. */
export function applyConsequence(p: Profile, bookId: string, who: string, tag: string, c: Consequence): Profile {
  if (p.flags[bookId]?.[consequenceFlag(tag)]) return p;
  let next = applyEffect(p, bookId, { ...(c.effects ?? {}), flags: { ...(c.effects?.flags ?? {}), [consequenceFlag(tag)]: true } });
  next = adjustRelation(next, who, c.trust ?? 0, c.fear ?? 0);
  if (c.echo) next = { ...next, echoes: [...(next.echoes ?? []), c.echo] };
  return next;
}

/** Does the profile meet a gate? */
/** Where to go next: the first alternate route her earlier deeds qualify for, else the usual next. */
export function route(p: Profile | null, bookId: string, x: { next?: string; branch?: { requires: Requires; next: string }[] }): string | undefined {
  const alt = p ? x.branch?.find((b) => meets(p, bookId, b.requires)) : undefined;
  return alt?.next ?? x.next;
}

/** Scenes reached in a book, in order of the latest visit (a revisit moves a scene to the end). The Sandman keeps
 *  its original `visited` list so existing saves carry on; later books keep their own list under `visitedBy`. */
export function visitedIn(p: Profile, bookId: string): string[] {
  return bookId === "sandman" ? p.visited ?? [] : p.visitedBy?.[bookId] ?? [];
}

export function markVisited(p: Profile, bookId: string, id: string): Profile {
  const list = [...visitedIn(p, bookId).filter((x) => x !== id), id];
  return bookId === "sandman" ? { ...p, visited: list } : { ...p, visitedBy: { ...(p.visitedBy ?? {}), [bookId]: list } };
}

/** Her place in one book. Each book keeps its own (owner, 2026-11-12: "confusing... messy": the save had one place for
 *  all books, so going into a second book lost her place in the first). A save from before that is read too: the book
 *  she was last in by `position`, and a book she had left behind by the last scene she reached in it. */
export function placeIn(p: Profile, bookId: string): string | null {
  return p.places?.[bookId] ?? (p.position?.book === bookId ? p.position.scene : visitedIn(p, bookId).at(-1) ?? null);
}

/** She is at this scene of this book now. */
export function withPlace(p: Profile, bookId: string, scene: string): Profile {
  return { ...p, position: { book: bookId, scene }, places: { ...(p.places ?? {}), [bookId]: scene } };
}

/** One book starts again; the other books keep their place, their flags and what was reached in them ("Start over" in
 *  one book used to wipe every book). What she is (traits, relics, what the world remembers) goes back to how it stood
 *  when she first opened this book, when that was kept; a save from before that starts those afresh, as it always did. */
export function restartBook(p: Profile, bookId: string, start: string): Profile {
  const cp = p.checkpoints?.[`${bookId}:${start}`];
  const others = <T,>(r: Record<string, T> | undefined): Record<string, T> => Object.fromEntries(Object.entries(r ?? {}).filter(([k]) => k !== bookId));
  return {
    ...newProfile(p.name),
    ...(cp ? { traits: { ...cp.traits }, relics: [...cp.relics], relations: structuredClone(cp.relations), echoes: [...cp.echoes], journal: [...cp.journal], memory: [...(cp.memory ?? [])] } : {}),
    recall: others(p.recall),
    playerModel: p.playerModel ?? {}, syncCode: p.syncCode, readings: p.readings, feathers: p.feathers,
    flags: others(p.flags), vars: others(p.vars),
    visited: bookId === "sandman" ? [] : p.visited, visitedBy: others(p.visitedBy),
    places: others(p.places), marks: others(p.marks),
    checkpoints: Object.fromEntries(Object.entries(p.checkpoints ?? {}).filter(([k]) => !k.startsWith(`${bookId}:`))),
  };
}

/** She has finished this book: she reached one of its last scenes (`ends`), or it wrote her Reading. */
export function finishedBook(p: Profile, bookId: string, ends: string[]): boolean {
  if (p.readings?.[bookId]) return true;
  const seen = visitedIn(p, bookId), at = placeIn(p, bookId);
  return ends.some((e) => e === at || seen.includes(e));
}

/** The books open in order (owner, 2026-11-13: "lock the book in order": after a reset two stories stood open). A book
 *  opens once the book before it is finished. A book she has already started stays open, so no save is locked out
 *  mid-story. `before` is the previous book on the shelf, with its last scenes. */
export function bookOpenFor(p: Profile, bookId: string, before?: { id: string; ends: string[] }): boolean {
  if (!before) return true;
  if (placeIn(p, bookId) || visitedIn(p, bookId).length) return true;
  return finishedBook(p, before.id, before.ends);
}

/** The owner's Developer menu is unlocked in this browser session: every door opens for testing. */
export function developerOn(): boolean {
  try { return window.sessionStorage.getItem("lod.devUnlocked") === "1"; } catch { return false; }
}

/** One condition, which may look into another book (how one book remembers another):
 *  "FLAG" this book's flag · "sandman:FLAG" another book's flag · "sandman:@end-A" that scene was reached ·
 *  "sandman:last=end-B|end-A|end-C|end-R" of those scenes, the first listed is the one reached most recently. */
export function flagOn(p: Profile, bookId: string, f: string): boolean {
  const i = f.indexOf(":");
  if (i < 0) return !!p.flags[bookId]?.[f];
  const other = f.slice(0, i), rest = f.slice(i + 1);
  if (rest.startsWith("@")) return visitedIn(p, other).includes(rest.slice(1));
  if (rest.startsWith("last=")) {
    const [want, ...rivals] = rest.slice(5).split("|");
    const seen = visitedIn(p, other);
    const at = seen.lastIndexOf(want);
    return at >= 0 && rivals.every((r) => seen.lastIndexOf(r) < at);
  }
  return !!p.flags[other]?.[rest];
}

export function meets(p: Profile, bookId: string, r?: Requires): boolean {
  if (!r) return true;
  if (r.traits && Object.entries(r.traits).some(([t, v]) => (p.traits[t as keyof Profile["traits"]] ?? 0) < (v ?? 0))) return false;
  if (r.flags?.some((f) => !flagOn(p, bookId, f))) return false;
  if (r.notFlags?.some((f) => flagOn(p, bookId, f))) return false;
  if (r.vars && Object.entries(r.vars).some(([k, min]) => (p.vars[bookId]?.[k] ?? 0) < min)) return false;
  if (r.relation && Object.entries(r.relation).some(([who, m]) => {
    const rel = relationOf(p, who);
    return (m.trust != null && rel.trust < m.trust) || (m.fear != null && rel.fear < m.fear);
  })) return false;
  return true;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
