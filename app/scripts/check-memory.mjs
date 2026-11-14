#!/usr/bin/env node
// Memory check (owner, 2026-11-14, from his wife: "such games usually don't have much memory: what she answers, later
// in the game the game doesn't remember there is a pre-context... make sure each character had their own memory").
// Plays one short road through a book with the real writer and fails when a character who was there has forgotten
// what she said, or a character who was not there knows it.
//
//   node --env-file=.env.local scripts/check-memory.mjs [--base http://localhost:3000]
//
// It needs the game running with a real key (the "library-live" server, port 3000). About 6 requests, under 0.1 yuan.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const BASE = (args.includes("--base") ? args[args.indexOf("--base") + 1] : "http://localhost:3000").replace(/\/$/, "");
const book = JSON.parse(readFileSync(join(APP, "src/content/books/coraline/book.json"), "utf8"));
const S = book.scenes;
const short = (s, n) => s.replace(/\*/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const profile = { name: "Aurie", traits: {}, flags: {}, vars: {}, relations: {}, relics: [], visited: [], memory: [], echoes: [], recall: { coraline: [] } };
const lines = async (res) => (await res.text()).trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return {}; } });
let failed = 0;
const check = (ok, what, said) => { console.log(`${ok ? "✓" : "✗"} ${what}\n    "${said.replace(/\s+/g, " ").slice(0, 220)}"`); if (!ok) failed++; };

/** A beat of a stretch she steers; kept in her record exactly as the game keeps it (Imagine.tsx). */
async function steer(scene, line) {
  const res = await fetch(`${BASE}/api/imagine`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene, turns: [], playerLine: line, profile }) });
  const beat = (await lines(res)).find((l) => l.beat)?.beat;
  if (!beat) { console.error(`no beat came for ${scene} (${res.status}): is the game running with a key?`); process.exit(2); }
  const im = S[scene].imagine, back = beat.paragraphs.find((p) => p.who !== "narrator") ?? beat.paragraphs[0];
  profile.recall.coraline.push({ id: scene, at: S[scene].where ?? S[scene].title, by: [...im.cast, ...(im.watchers ?? [])], her: short(line, 170), then: short(`${back.who} answered: ${back.text}`, 150) });
  return beat.paragraphs.filter((p) => p.who !== "narrator").map((p) => `${p.who}: ${p.text}`).join(" ");
}
/** One line said in a talk. */
async function talk(scene, line) {
  const res = await fetch(`${BASE}/api/dialogue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene, mode: "talk", history: [], playerLine: line, profile }) });
  const got = (await lines(res)).find((l) => l.reply || l.dialogue);
  const r = got?.reply ?? got;
  if (!r?.dialogue) { console.error(`no reply came for ${scene} (${res.status})`); process.exit(2); }
  return `${r.narration ?? ""} ${r.dialogue}`;
}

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
console.log(failed ? `\nMemory check failed: ${failed}.` : "\nMemory check passed.");
process.exit(failed ? 1 : 0);
