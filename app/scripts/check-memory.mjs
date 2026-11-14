#!/usr/bin/env node
// Memory check (owner, 2026-11-14, from his wife: "such games usually don't have much memory: what she answers, later
// in the game the game doesn't remember there is a pre-context... make sure each character had their own memory").
// Plays one short road through a book with the real writer and fails when a character who was there has forgotten
// what she said, or a character who was not there knows it.
//
//   node --env-file=.env.local scripts/check-memory.mjs [--book coraline|sandman|neverwhere] [--base http://localhost:3000]
//
// It needs the game running with a real key (the "library-live" server, port 3000). About 6 requests, under 0.1 yuan.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const BASE = (args.includes("--base") ? args[args.indexOf("--base") + 1] : "http://localhost:3000").replace(/\/$/, "");
const BOOK = args.includes("--book") ? args[args.indexOf("--book") + 1] : "coraline";
const book = JSON.parse(readFileSync(join(APP, `src/content/books/${BOOK}/book.json`), "utf8"));
const S = book.scenes;
const short = (s, n) => s.replace(/\*/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const profile = { name: "Aurie", traits: { mercy: 0 }, flags: {}, vars: {}, relations: {}, relics: [], visited: [], memory: [], echoes: [], recall: { [BOOK]: [] } };
const lines = async (res) => (await res.text()).trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return {}; } });
let failed = 0;
const check = (ok, what, said) => { console.log(`${ok ? "✓" : "✗"} ${what}\n    "${said.replace(/\s+/g, " ").slice(0, 220)}"`); if (!ok) failed++; };

/** A beat of a stretch she steers; kept in her record exactly as the game keeps it (Imagine.tsx). */
async function steer(scene, line) {
  const res = await fetch(`${BASE}/api/imagine`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene, turns: [], playerLine: line, profile }) });
  const beat = (await lines(res)).find((l) => l.beat)?.beat;
  if (!beat) { console.error(`no beat came for ${scene} (${res.status}): is the game running with a key?`); process.exit(2); }
  const im = S[scene].imagine, back = beat.paragraphs.find((p) => p.who !== "narrator") ?? beat.paragraphs[0];
  profile.recall[BOOK].push({ id: scene, at: S[scene].where ?? S[scene].title, by: [...im.cast, ...(im.watchers ?? [])], her: short(line, 170), then: short(`${back.who} answered: ${back.text}`, 150) });
  return beat.paragraphs.filter((p) => p.who !== "narrator").map((p) => `${p.who}: ${p.text}`).join(" ");
}
/** One line said in a talk; kept in her record exactly as the game keeps it (Player.tsx). */
async function talk(scene, line) {
  const res = await fetch(`${BASE}/api/dialogue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene, mode: "talk", history: [], playerLine: line, profile }) });
  const got = (await lines(res)).find((l) => l.reply || l.dialogue);
  const r = got?.reply ?? got;
  if (!r?.dialogue) { console.error(`no reply came for ${scene} (${res.status})`); process.exit(2); }
  const cv = S[scene].conversation;
  profile.recall[BOOK].push({ id: scene, at: S[scene].where ?? S[scene].title, by: [cv.character, ...(cv.watchers ?? [])], her: short(line, 170), then: short(`${cv.character} answered: ${r.dialogue}`, 150) });
  return `${r.narration ?? ""} ${r.dialogue}`;
}

// The roads: something said in front of one person, asked for later, of them and of someone who was not there.
// (A question is itself kept, as in the game; only the told things are checked.)
const roads = {
  coraline: async () => {
    await steer("1.1", "Miss Forcible, my grandmother kept bees, and I am not afraid of anything that stings.");
    const tea = await talk("1.5", "Do you remember what I told you in the garden?");
    check(/\bbees?\b|sting/i.test(tea), "the two actresses remember, at tea, what she told them in the garden (bees)", tea);
    await steer("2.2", "*I tell her my real mother burns the toast every single morning and I love her for it.*");
    const cat = await talk("2.4", "Do you know what I said to her at the table about my mother?");
    check(!/toast|burn/i.test(cat), "the cat was not at the table: it does not know what she said there", cat);
    const mother = await talk("2.6", "You remember what I said about my real mother, don't you?");
    check(/toast|burn/i.test(mother), "the other mother remembers it at the china plate (burnt toast)", mother);
    const stage = await steer("2.5", "*I ask the little dog whether anyone here ever goes home.*");
    check(!/\bbees?\b|toast/i.test(stage), "nobody in the theatre speaks of what was said in the garden or at the table", stage);
  },
  sandman: async () => {
    await talk("1.3a", "*I hum the boy a lullaby about a blackbird that sang all night.*");
    const dying = await talk("1.5k", "Do you remember the song I hummed you, the first night you came down the stairs?");
    check(/blackbird|bird/i.test(dying), "Alex, dying at seventy-one, remembers what she gave him at eight (the blackbird song)", dying);
    await talk("5.3b", "Hob, in Florence I learned to love the smell of oranges, and I have never told anyone.");
    const hob = await talk("5.3c", "Do you remember what I told you a hundred years ago, in this tavern?");
    check(/orange|florence/i.test(hob), "Hob, a hundred years on, remembers what she told him in 1889 (oranges)", hob);
    const sister = await talk("7.5", "Sister, do you know what I told Hob about Florence?");
    check(!/orange/i.test(sister), "Death was not at the tavern: she does not know it", sister);
  },
  neverwhere: async () => {
    await talk("9.1", "My grandmother kept a canary called Pocket. I miss her more than I say.");
    await talk("16.3", "*I whisper to Lamia that I am frightened of lifts, and always have been.*");
    const door = await talk("21.3", "Door, do you remember my grandmother's bird? And what did I tell Lamia in the caves?");
    check(/canary|pocket|bird/i.test(door), "Door, who walked beside her under the City, remembers the canary", door);
    check(!/\blifts?\b|elevator/i.test(door), "Door was not there when she told Lamia in the dark: she does not know about the lifts", door);
    const marquis = await talk("21.1", "Do you remember what I told you about my grandmother?");
    check(/canary|pocket|bird/i.test(marquis), "the marquis remembers it at the friars' table (the canary)", marquis);
  },
};
if (!roads[BOOK]) { console.error(`no road for ${BOOK}`); process.exit(2); }
await roads[BOOK]();
console.log(failed ? `\nMemory check failed: ${failed}.` : "\nMemory check passed.");
process.exit(failed ? 1 : 0);
