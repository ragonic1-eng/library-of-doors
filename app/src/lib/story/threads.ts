// The roads she took this part, and the ones she did not: shown on every end-of-part card, so no decision passes
// unnoticed and every other road is seen (Detroit: Become Human's flowchart is what its players replay for;
// production/immersion-research.md, 2026-11-05). Read from the journal and the scene graph; nothing to author.
import type { Book, Profile } from "./types";

export interface Thread {
  scene: string;
  title: string;
  chose: string; // her choice, in her own words
  others: string[]; // the roads she did not take, in the same words
}

export interface Threads {
  threads: Thread[];
  standing: string[]; // how the people she met this part feel about her now, in words
}

/**
 * Every decision since the last part ended, and who changed toward her. Where the part began is read from the scenes
 * she has been to, in the order she reached them: everything after the last end-of-part card. (It used to be read
 * from the journal, which never holds those cards, so every card listed every road from the start of the book, and
 * a dead end, which the journal does hold, cut the list short: playthrough, 2026-11-15.)
 */
export function threadsOf(book: Book, profile: Profile, endId: string, nameOf: (character: string) => string, visited: string[]): Threads {
  const journal = (profile.journal ?? []).filter((j) => (j.book ?? book.id) === book.id && book.scenes[j.scene] && j.scene !== endId); // this book's own entries (scene ids repeat across books)
  const been = visited.filter((id) => id !== endId); // visitedIn(profile, book.id): in the order she reached them
  const lastEnd = been.map((id) => book.scenes[id]?.type === "end" && !book.scenes[id].retryFrom).lastIndexOf(true);
  const since = new Set(been.slice(lastEnd + 1));
  const part = journal.filter((j) => since.has(j.scene));
  const threads: Thread[] = [];
  const met = new Set<string>();
  for (const j of part) {
    const sc = book.scenes[j.scene];
    if (sc.conversation) met.add(sc.conversation.character);
    if (!j.choice) continue;
    const others = (sc.choices ?? []).map((c) => c.text).filter((t) => t !== j.choice);
    threads.push({ scene: j.scene, title: sc.title, chose: j.choice, others });
  }
  // One line a person: Alex at six, at thirty and at seventy is one Alex (the card said "Alex trusts you" four times).
  const standing = new Map<string, string>();
  for (const who of met) {
    const r = profile.relations?.[who];
    const name = nameOf(who);
    if (!r || standing.has(name)) continue;
    if (r.fear >= 2) standing.set(name, `${name} fears you.`);
    else if (r.trust >= 2) standing.set(name, `${name} trusts you.`);
    else if (r.trust <= -2) standing.set(name, `${name} does not trust you.`);
  }
  return { threads, standing: [...standing.values()] };
}
