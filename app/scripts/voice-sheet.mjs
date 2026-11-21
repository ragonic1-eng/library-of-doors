#!/usr/bin/env node
// The voice sheet (owner, 2026-11-18: "voice projected accurately base on the character... every single char has its
// character sheet, character, emotion, looks, voice, habit, ways of speaking"). One Gemini voice and one acting
// direction for every character of every book, drafted from the character cards by a writer and checked here:
// the voice's sex matches the character's, the same person keeps one voice in every book and at every age, and two
// people who share a scene never share a voice. Writes src/content/voices.json, which the live voice and the recorded
// lines both read, so a character sounds the same in a written line and in a live reply.
//
//   node --env-file=.env.local scripts/voice-sheet.mjs          draft any character not on the sheet, then check
//   node --env-file=.env.local scripts/voice-sheet.mjs --check  check only
//   ... --out <file>                                            write the sheet there instead (a draft to look at first)
//
// Since 2026-11-21 (owner: "this game has weak voice profiling. When ai reply. It still loses his voice profile. His
// tone and character voice kept changing at random. It should be consist to the character that is speaking. Find
// solution and build a proper voice sheet or voice style") every voice also has a RANGE, how this person's feelings
// show while the voice stays the same (lib/server/voice.ts reads a moment's feeling only through it), and a BACKUP, the
// other provider's voice for this person, of the same sex: until then a line whose voice failed fell to a voice picked
// from the card, so the real mother came back in the other mother's voice. production/voice-sheet.md is the readable copy.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP = new URL("../", import.meta.url);
const SRC = new URL("src/content/voices.json", APP);
const outAt = process.argv.indexOf("--out");
const OUT = outAt > 0 ? pathToFileURL(process.argv[outAt + 1]) : SRC;
const BOOKS = ["sandman", "neverwhere", "coraline"];
// Google's prebuilt voices for its text-to-speech models, with the quality Google gives each and its register.
export const VOICES = {
  Zephyr: ["F", "bright"], Kore: ["F", "firm"], Leda: ["F", "youthful"], Aoede: ["F", "breezy"], Callirrhoe: ["F", "easy-going"],
  Autonoe: ["F", "bright"], Despina: ["F", "smooth"], Erinome: ["F", "clear"], Laomedeia: ["F", "upbeat"], Achernar: ["F", "soft"],
  Gacrux: ["F", "mature"], Pulcherrima: ["F", "forward"], Vindemiatrix: ["F", "gentle"], Sulafat: ["F", "warm"],
  Puck: ["M", "upbeat"], Charon: ["M", "informative"], Fenrir: ["M", "excitable"], Orus: ["M", "firm"], Enceladus: ["M", "breathy"],
  Iapetus: ["M", "clear"], Umbriel: ["M", "easy-going"], Algieba: ["M", "smooth"], Algenib: ["M", "gravelly"], Rasalgethi: ["M", "informative"],
  Alnilam: ["M", "firm"], Schedar: ["M", "even"], Achird: ["M", "friendly"], Zubenelgenubi: ["M", "casual"], Sadachbia: ["M", "lively"], Sadaltager: ["M", "knowledgeable"],
};
const MALE_GPT = new Set(["ash", "onyx", "cedar", "ballad", "echo", "fable", "verse"]);
// The other provider's voices a backup may be. A man is only onyx or ash: ballad, verse, fable and echo drift into a
// woman's register on lively lines (owner, 2026-10-25), and cedar is banned.
export const BACKUPS = { alloy: "F", coral: "F", nova: "F", sage: "F", shimmer: "F", marin: "F", ash: "M", onyx: "M" };

const cardsOf = (b) => { const j = JSON.parse(readFileSync(new URL(`src/content/characters/${b}.json`, APP), "utf8")); const c = j.characters ?? j; return Object.fromEntries(Object.entries(c).filter(([k, v]) => !k.startsWith("_") && v && typeof v === "object")); };
const bookOf = (b) => JSON.parse(readFileSync(new URL(`src/content/books/${b}/book.json`, APP), "utf8"));
/** Who shares a scene with whom (lines, talks, steered stretches): they must not sound alike. */
function together(b) {
  const pairs = new Set();
  for (const s of Object.values(bookOf(b).scenes)) {
    const who = new Set([...[...s.beats, ...(s.imagine?.back ?? []), ...(s.choices ?? []).flatMap((c) => c.aftermath ?? [])].map((x) => x.who).filter(Boolean), s.conversation?.character, ...(s.imagine?.cast ?? [])].filter(Boolean));
    for (const a of who) for (const z of who) if (a < z) pairs.add(`${a}|${z}`);
  }
  return pairs;
}
/** The units that speak: a character, or one named speaker of a card that holds several (the Fates, Croup and Vandemar). */
function units(b, card, key) {
  if (card.speakers) return Object.entries(card.speakers).map(([s, v]) => ({ id: `${key}:${s}`, sex: MALE_GPT.has(v.ttsVoice) ? "M" : "F", about: `${card.name}, the one called ${s}: ${v.voiceDirection ?? card.voice}` }));
  return [{ id: key, sex: MALE_GPT.has(card.ttsVoice) ? "M" : "F", about: [card.name, card.voice, card.voiceDirection, card.look, card.person ? `(the same person as "${card.person}" at another age)` : ""].filter(Boolean).join(" | ") }];
}

const sheet = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : existsSync(SRC) ? JSON.parse(readFileSync(SRC, "utf8")) : {};
const all = BOOKS.flatMap((b) => Object.entries(cardsOf(b)).flatMap(([k, c]) => units(b, c, k).map((u) => ({ ...u, book: b, person: c.person ?? k.split(":")[0] }))));

if (!process.argv.includes("--check")) {
  // One book at a time, so the answer is never cut short (the writer's thinking counts against its length).
  for (const book of BOOKS) {
  // A person already voiced in another book keeps that voice: the writer is told it.
  const known = all.filter((u) => u.book !== book && sheet[u.book]?.[u.id]).map((u) => `${u.person} = ${sheet[u.book][u.id].voice}`);
  const todo = all.filter((u) => u.book === book && !sheet[u.book]?.[u.id]);
  if (todo.length) {
    const BASE = process.env.INFISTAR_BASE_URL.replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
    const ask = `You are casting voices for an interactive audio drama. For each character below choose ONE voice from this list (name: sex, quality) and write a short acting direction.
VOICES: ${Object.entries(VOICES).map(([n, [s, q]]) => `${n}: ${s}, ${q}`).join("; ")}
RULES: the voice's sex must match the character's sex (given). Characters marked as the same person must get the same voice. Within one book, people who share scenes should get different voices; give distinct voices wherever you can. The direction (25 to 45 words) says: age, accent, timbre, pace, the emotional baseline, and verbal habits or tics, so a reader can perform them; no stage business, no name.
Return only JSON: {"<book>/<id>": {"voice": "<name>", "direction": "<text>"}, ...}
${known.length ? `ALREADY CAST in other books (the same person keeps this voice): ${[...new Set(known)].join("; ")}
` : ""}CHARACTERS:
${todo.map((u) => `${u.book}/${u.id} [${u.sex}] person=${u.book === "sandman" ? u.person : u.person}: ${u.about}`).join("\n")}`;
    const r = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 32000, messages: [{ role: "user", content: ask }] }) });
    const j = await r.json();
    const text = j.choices?.[0]?.message?.content ?? "";
    if (!text.includes("{")) { console.log(`${book}: no answer`, JSON.stringify(j).slice(0, 300)); continue; }
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    for (const [k, v] of Object.entries(got)) { const [b, id] = k.split("/"); (sheet[b] ??= {})[id] = { voice: v.voice, direction: v.direction }; }
    writeFileSync(OUT, JSON.stringify(sheet, null, 2) + "\n");
    console.log(`${book}: drafted ${Object.keys(got).length} of ${todo.length}`);
  }
  }
  // The range and the backup of every voice already cast, one book at a time.
  // Fifteen at a time: Sandman's fifty-two in one answer came back cut off (2026-11-21).
  for (const book of BOOKS) for (let round = 0; round < 8; round++) {
    const todo = all.filter((u) => u.book === book && sheet[u.book]?.[u.id] && (!sheet[u.book][u.id].range || !BACKUPS[sheet[u.book][u.id].backup])).slice(0, 15);
    if (!todo.length) break;
    const BASE = process.env.INFISTAR_BASE_URL.replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
    const ask = `You keep the voice sheet of an interactive audio drama. Every character keeps ONE voice in every line, whatever they feel. For each character below write:
- "range" (25 to 40 words): how this person's feelings show while the voice stays exactly the same (same pitch, pace, accent and timbre): what anger, fear, warmth or grief change in them, in small things only (a pause, a breath, a word leaned on, clipped endings), and what never changes. Begin with "Always the same voice:".
- "backup": the other provider's voice that best matches this person (same sex; then age and timbre): one of ${Object.entries(BACKUPS).map(([n, s]) => `${n} (${s})`).join(", ")}.
Return only JSON: {"<book>/<id>": {"range": "<text>", "backup": "<name>"}, ...}
CHARACTERS (id [sex] voice: direction):
${todo.map((u) => `${u.book}/${u.id} [${u.sex}] ${sheet[u.book][u.id].voice}: ${sheet[u.book][u.id].direction}`).join("\n")}`;
    const r = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 32000, messages: [{ role: "user", content: ask }] }) });
    const j = await r.json();
    const text = j.choices?.[0]?.message?.content ?? "";
    if (!text.includes("{")) { console.log(`${book}: no ranges`, JSON.stringify(j).slice(0, 300)); continue; }
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    // Each one asked for, by its own name or, when the writer dropped the speaker ("croup-vandemar" for
    // "croup-vandemar:CROUP"), by the card's name.
    for (const u of todo) {
      const v = got[`${u.book}/${u.id}`] ?? (todo.filter((t) => t.id.split(":")[0] === u.id.split(":")[0]).length === 1 ? got[`${u.book}/${u.id.split(":")[0]}`] : undefined);
      if (!v) { console.log(`${u.book}/${u.id}: not in the answer`); continue; }
      // A backup not on the list (the writer kept giving Mr Croup "echo") becomes the plainest of the right sex.
      const backup = BACKUPS[v.backup] === u.sex ? v.backup : u.sex === "M" ? "onyx" : "marin";
      if (backup !== v.backup) console.log(`${u.book}/${u.id}: backup "${v.backup}" is not allowed, ${backup} instead`);
      Object.assign(sheet[u.book][u.id], { range: v.range, backup });
    }
    writeFileSync(OUT, JSON.stringify(sheet, null, 2) + "\n");
    console.log(`${book}: ranges and backups for ${Object.keys(got).length} of ${todo.length}`);
  }
}

// The checks, every run.
const problems = [];
for (const u of all) {
  const v = sheet[u.book]?.[u.id];
  if (!v) { problems.push(`${u.book}/${u.id}: no voice on the sheet`); continue; }
  if (!VOICES[v.voice]) problems.push(`${u.book}/${u.id}: "${v.voice}" is not a voice`);
  else if (VOICES[v.voice][0] !== u.sex) problems.push(`${u.book}/${u.id}: ${v.voice} is ${VOICES[v.voice][0]}, the character is ${u.sex}`);
  if (!v.direction || v.direction.split(/\s+/).length < 12) problems.push(`${u.book}/${u.id}: the direction is too thin`);
  if (!v.range || v.range.split(/\s+/).length < 12 || !/^Always the same voice/.test(v.range)) problems.push(`${u.book}/${u.id}: no range (how a feeling shows while the voice stays the same)`);
  if (!BACKUPS[v.backup]) problems.push(`${u.book}/${u.id}: no backup voice`);
  else if (BACKUPS[v.backup] !== u.sex) problems.push(`${u.book}/${u.id}: backup ${v.backup} is ${BACKUPS[v.backup]}, the character is ${u.sex}`);
}
// The same person, one voice: across ages (card.person) and across books (the same key: Lucienne, Death, her own thought).
const byPerson = new Map();
for (const u of all) { const v = sheet[u.book]?.[u.id]?.voice; if (!v) continue; const p = u.id.includes(":") ? `${u.book}/${u.id}` : u.person; (byPerson.get(p) ?? byPerson.set(p, new Set()).get(p)).add(v); }
for (const [p, vs] of byPerson) if (vs.size > 1) problems.push(`${p}: one person, ${vs.size} voices (${[...vs].join(", ")})`);
let clashes = 0;
for (const b of BOOKS) for (const pair of together(b)) {
  const [a, z] = pair.split("|"); const va = sheet[b]?.[a]?.voice, vz = sheet[b]?.[z]?.voice;
  const same = all.find((u) => u.book === b && u.id === a)?.person === all.find((u) => u.book === b && u.id === z)?.person;
  if (va && va === vz && !same) { clashes++; problems.push(`${b}: ${a} and ${z} share a scene and a voice (${va})`); }
}
// The readable copy for the owner (the sheet stays the source), written beside the real sheet only, and not by a check.
if (OUT.href === SRC.href && !process.argv.includes("--check")) {
  const md = ["# Voice sheet", "", "Every character's one voice, how a feeling shows in it while it stays the same voice, and the backup voice used only if the main one fails. Written by app/scripts/voice-sheet.mjs from app/src/content/voices.json: change it there."];
  for (const b of BOOKS) {
    md.push("", `## ${b[0].toUpperCase()}${b.slice(1)}`, "", "| Who | Voice | How they speak | Feelings, same voice | Backup |", "|---|---|---|---|---|");
    for (const [id, v] of Object.entries(sheet[b] ?? {})) md.push(`| ${id} | ${v.voice} | ${(v.direction ?? "").replace(/\|/g, "/")} | ${(v.range ?? "").replace(/^Always the same voice:\s*/, "").replace(/\|/g, "/")} | ${v.backup ?? ""} |`);
  }
  writeFileSync(new URL("../production/voice-sheet.md", APP), md.join("\n") + "\n");
}
for (const p of problems) console.log(`  ✗ ${p}`);
console.log(problems.length ? `voice sheet: ${problems.length} problem(s)` : `voice sheet: ${all.length} voices, all checked`);
process.exit(problems.length ? 1 : 0);
