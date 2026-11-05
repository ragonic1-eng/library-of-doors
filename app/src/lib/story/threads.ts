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

/** Every decision since the last part ended (the journal is in story order), and who changed toward her. */
export function threadsOf(book: Book, profile: Profile, endId: string, nameOf: (character: string) => string): Threads {
  const journal = (profile.journal ?? []).filter((j) => book.scenes[j.scene] && j.scene !== endId);
  const lastEnd = journal.map((j) => book.scenes[j.scene].type === "end").lastIndexOf(true);
  const part = journal.slice(lastEnd + 1);
  const threads: Thread[] = [];
  const met = new Set<string>();
  for (const j of part) {
    const sc = book.scenes[j.scene];
    if (sc.conversation) met.add(sc.conversation.character);
    if (!j.choice) continue;
    const others = (sc.choices ?? []).map((c) => c.text).filter((t) => t !== j.choice);
    threads.push({ scene: j.scene, title: sc.title, chose: j.choice, others });
  }
  const standing: string[] = [];
  for (const who of met) {
    const r = profile.relations?.[who];
    if (!r) continue;
    const name = nameOf(who);
    if (r.fear >= 2) standing.push(`${name} fears you.`);
    else if (r.trust >= 2) standing.push(`${name} trusts you.`);
    else if (r.trust <= -2) standing.push(`${name} does not trust you.`);
  }
  return { threads, standing };
}
