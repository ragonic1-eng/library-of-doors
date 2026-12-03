import type { Book, Consequence, Effect, Imagine, Profile, Requires, Scene, StoryBeat } from "@/lib/story/types";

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
export function witness(p: Profile, bookId: string, sc: { id: string; title: string; where?: string; conversation?: { where?: string } }, by: string[], her: string, then?: string | null): Profile {
  if (!short(her, 10)) return p;
  const item = { id: sc.id, at: sc.conversation?.where ?? sc.where ?? sc.title, by: [...new Set(by)], her: short(her, 170), ...(then && short(then, 10) ? { then: short(then, 150) } : {}) };
  return { ...p, recall: { ...(p.recall ?? {}), [bookId]: [...(p.recall?.[bookId] ?? []), item].slice(-80) } };
}

/** A save from before talks had their own place: memories of a talk filed under its scene's room move to the talk's. */
export function refile(p: Profile, book: Pick<Book, "id" | "scenes">): Profile {
  const all = p.recall?.[book.id];
  const talkAt = (r: { id?: string; at: string }) => { const sc = r.id ? book.scenes[r.id] : undefined; return sc?.conversation?.where && r.at === sc.where ? sc.conversation.where : null; };
  if (!all?.some(talkAt)) return p;
  return { ...p, recall: { ...p.recall, [book.id]: all.map((r) => ({ ...r, at: talkAt(r) ?? r.at })) } };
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

/** Apply one fired consequence: its effects, the feelings of whoever it was done to, its echo, and its one-time flag. */
export function applyConsequence(p: Profile, bookId: string, who: string | string[], tag: string, c: Consequence): Profile {
  if (p.flags[bookId]?.[consequenceFlag(tag)]) return p;
  let next = applyEffect(p, bookId, { ...(c.effects ?? {}), flags: { ...(c.effects?.flags ?? {}), [consequenceFlag(tag)]: true } });
  for (const w of [who].flat()) next = adjustRelation(next, w, c.trust ?? 0, c.fear ?? 0);
  if (c.echo) next = { ...next, echoes: [...(next.echoes ?? []), c.echo] };
  return next;
}

/** Free play: who is with her where she is now, as the writer is told it (api/imagine). The people of her place, less
 *  anyone away this time; where the stretch began, also its own people who belong to no place (the actresses in the
 *  garden stay in the garden: the long walk of 2026-11-20 found them following her to the meadow). With no places,
 *  the stretch's cast. */
export function presentAt(book: Pick<Book, "places">, im: Imagine, at: string | null): string[] {
  const roam = (im.roam ?? []).filter((k) => book.places?.[k]);
  if (!roam.length) return [...im.cast];
  const away = im.away ?? [], here = at && roam.includes(at) ? at : roam[0];
  const placed = new Set(roam.flatMap((k) => book.places![k].people));
  const stay = here === roam[0] ? im.cast.filter((w) => !placed.has(w) && !away.includes(w)) : [];
  return [...new Set([...book.places![here].people.filter((w) => !away.includes(w)), ...stay])];
}

/** Who is undressed, kept as a lasting mark ("Miss Forcible is naked") from the moment a picture finds it until the story
 *  dresses them again (owner's play, 2026-11-27: she was naked in the garden, and the next picture drew her in her gown,
 *  because the marks said only "sits spread open on the wet lawn"). Names come from the picture's answer. */
export function wearState(p: Profile, bookId: string, undressed: string[], dressed: string[]): Profile {
  const naked = (n: string) => `${n} is naked`;
  let marks = (p.marks?.[bookId] ?? []).filter((m) => !dressed.some((n) => m.what === naked(n)));
  for (const n of undressed) if (!marks.some((m) => m.what === naked(n))) marks = [...marks, { what: naked(n), later: "" }];
  return marks === p.marks?.[bookId] ? p : { ...p, marks: { ...(p.marks ?? {}), [bookId]: marks.slice(-12) } };
}
/** The names a picture's answer gives (X-Undressed / X-Dressed: names joined by "|", URI-encoded). */
export const namesIn = (h: string | null) => (h ? decodeURIComponent(h).split("|").map((s) => s.trim()).filter(Boolean) : []);

/** What a written beat of free play changes in her story: the moves her act earned, the mark it leaves, and the memory
 *  of it for whoever was there. A move's trust and fear go to whoever was with her, or to those of them it names
 *  (`who`): until 2026-11-20 they went to the first of the stretch's cast wherever she was. The game and the reply
 *  check's long walk both keep her story with this, so what is checked is what she plays. */
export function applyBeat(p: Profile, book: Pick<Book, "id" | "places">, scene: Scene, im: Imagine, b: StoryBeat, line: string, at: string | null, nameOf: (who: string) => string): Profile {
  const present = presentAt(book, im, at);
  for (const tag of b.moves) {
    const c = im.moves?.[tag];
    if (c) p = applyConsequence(p, book.id, c.who ? present.filter((w) => c.who!.includes(w)) : present, tag, c);
  }
  if (b.mark) p = { ...p, marks: { ...(p.marks ?? {}), [book.id]: [...(p.marks?.[book.id] ?? []), b.mark].slice(-12) }, echoes: [...(p.echoes ?? []), { text: b.mark.what, knownBy: im.cast }] };
  // What came of it, for the memory: the first thing someone said back, else what the room did.
  const back = b.paragraphs.find((pg) => pg.who !== "narrator") ?? b.paragraphs[0];
  const place = at && at !== im.roam?.[0] ? book.places?.[at] : undefined;
  p = witness(p, book.id, place ? { ...scene, where: place.name } : scene, [...present, ...(im.watchers ?? [])], line, back ? `${back.who === "narrator" ? "" : `${nameOf(back.who)} answered: `}${back.text}` : null);
  return remember(p, `At ${scene.title}: ${line}`);
}

/** What a stretch sends its writer: the last four exchanges whole, each one before them as a short line (what she did,
 *  then the start of what came of it), and how many beats it has told. Sent whole, the turns were cut to the last 24
 *  and the count with them (research, 2026-11-20). */
export function stretchSent(turns: { role: "player" | "story"; text: string }[], told: number) {
  const old = turns.slice(0, -8), before: string[] = [];
  for (let i = 0; i < old.length; i++) {
    if (old[i].role !== "player") continue;
    const then = old[i + 1]?.role === "story" ? old[i + 1].text.split("\n")[0] : "";
    before.push(`${short(old[i].text, 140)}${then ? ` → ${short(then, 170)}` : ""}`);
  }
  return { turns: turns.slice(-8), before, told };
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

/** Where she picks up in a book, even after an update (visual-novel engines lessons, 2026-11-25: her save survives
 *  every update): her place; a scene renamed since goes to its new name (Book.renamed); a scene gone takes her to the
 *  latest scene she reached that is still there; only with none of those does the book open at its start. */
export function resumeAt(p: Profile, book: Pick<Book, "id" | "start" | "scenes" | "renamed">): string {
  const live = (id: string | null | undefined) => {
    for (let n = 0; id && n < 5; n++, id = book.renamed?.[id]) if (book.scenes[id]) return id;
    return null;
  };
  return live(placeIn(p, book.id)) ?? [...visitedIn(p, book.id)].reverse().map(live).find(Boolean) ?? book.start;
}

/** She is at this scene of this book now. */
export function withPlace(p: Profile, bookId: string, scene: string): Profile {
  return { ...p, position: { book: bookId, scene }, places: { ...(p.places ?? {}), [bookId]: scene } };
}

/** Her journal for one book. Scene ids repeat across the books (19 are shared by the Sandman and Neverwhere), so an
 *  entry names its book since 2026-11-25; an older entry without one counts wherever its scene exists, as before
 *  (audit: another book's choices were read into a book's ending page under its own scene titles). */
export function journalOf(p: Pick<Profile, "journal">, book: { id: string; scenes: Record<string, unknown> }): NonNullable<Profile["journal"]> {
  return (p.journal ?? []).filter((j) => (j.book ?? book.id) === book.id && Object.hasOwn(book.scenes, j.scene));
}
/** The save as the writers need it: without the checkpoints, which are copies of her state at every chapter opening
 *  and made each request tens of kilobytes heavier (audit, 2026-11-25). The save itself keeps them. */
export const lean = (p: Profile): Profile => ({ ...p, checkpoints: undefined });

/** One book starts again; the other books keep their place, their flags and what was reached in them ("Start over" in
 *  one book used to wipe every book). What she is (traits, relics, what the world remembers) goes back to how it stood
 *  when she first opened this book, when that was kept; a save from before that starts those afresh, as it always did.
 *  But never when another book was begun after this one (owner, 2026-11-26: replaying an old book leaves her newer
 *  books' progress untouched): going back would also undo what the newer book earned her, so what she is stays as it
 *  is and only this book's own pages are forgotten. Checkpoints are kept in the order they were first taken, so a
 *  key of another book after this book's first page means that book came later. */
export function restartBook(p: Profile, bookId: string, start: string): Profile {
  const keys = Object.keys(p.checkpoints ?? {}), at = keys.indexOf(`${bookId}:${start}`);
  const newer = at < 0 ? Object.keys({ ...p.places, ...p.visitedBy }).some((k) => k !== bookId) : keys.slice(at + 1).some((k) => !k.startsWith(`${bookId}:`));
  const cp = newer ? undefined : p.checkpoints?.[`${bookId}:${start}`];
  const others = <T,>(r: Record<string, T> | undefined): Record<string, T> => Object.fromEntries(Object.entries(r ?? {}).filter(([k]) => k !== bookId));
  return {
    ...newProfile(p.name),
    ...(newer ? { traits: p.traits, relics: p.relics, relations: p.relations, echoes: p.echoes, memory: p.memory, journal: (p.journal ?? []).filter((j) => j.book !== bookId) } : {}),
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
