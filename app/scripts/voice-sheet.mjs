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
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const APP = new URL("../", import.meta.url);
const OUT = new URL("src/content/voices.json", APP);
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

const sheet = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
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
}

// The checks, every run.
const problems = [];
for (const u of all) {
  const v = sheet[u.book]?.[u.id];
  if (!v) { problems.push(`${u.book}/${u.id}: no voice on the sheet`); continue; }
  if (!VOICES[v.voice]) problems.push(`${u.book}/${u.id}: "${v.voice}" is not a voice`);
  else if (VOICES[v.voice][0] !== u.sex) problems.push(`${u.book}/${u.id}: ${v.voice} is ${VOICES[v.voice][0]}, the character is ${u.sex}`);
  if (!v.direction || v.direction.split(/\s+/).length < 12) problems.push(`${u.book}/${u.id}: the direction is too thin`);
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
for (const p of problems) console.log(`  ✗ ${p}`);
console.log(problems.length ? `voice sheet: ${problems.length} problem(s)` : `voice sheet: ${all.length} voices, all checked`);
process.exit(problems.length ? 1 : 0);
