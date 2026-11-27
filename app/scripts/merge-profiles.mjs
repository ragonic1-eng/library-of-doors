#!/usr/bin/env node
// Merges the character research (production/profiles/<group>.json, brief in production/profiles/BRIEF.md) into the
// cards the writers read (src/content/characters/<book>.json). Owner, 2026-11-27: "take your time to research and
// profile the character again ... Build the character profile properly."
//   node scripts/merge-profiles.mjs [--dry]
// It adds mind, speech, sayLike, reacts, bonds and young (and the same for each speaker of a card that is several
// people), and takes the researched voice and wants. It never touches knows, secrets, redLines, address, misnames,
// look or the sound (ttsVoice, voiceDirection): those are story and approved choices. Every card it changes is listed.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(APP, "..");
const GROUPS = { "sandman-a": "sandman", "sandman-b": "sandman", neverwhere: "neverwhere", coraline: "coraline" };
const FIELDS = ["mind", "speech", "sayLike", "reacts", "bonds"];
const REACTS = ["kindness", "hostility", "flirting", "magic", "fear", "questions"];
const dry = process.argv.includes("--dry");
const clean = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

function profileOf(p, where) {
  const out = {};
  if (clean(p.mind)) out.mind = clean(p.mind);
  if (clean(p.speech)) out.speech = clean(p.speech);
  if (Array.isArray(p.sayLike)) { const l = p.sayLike.map(clean).filter(Boolean).slice(0, 3); if (l.length) out.sayLike = l; }
  if (p.reacts && typeof p.reacts === "object") { const r = Object.fromEntries(REACTS.map((k) => [k, clean(p.reacts[k])]).filter(([, v]) => v)); if (Object.keys(r).length) out.reacts = r; }
  if (clean(p.bonds)) out.bonds = clean(p.bonds);
  if (p.young === true) out.young = true;
  const missing = ["mind", "speech", "reacts"].filter((k) => !out[k]);
  if (missing.length) console.warn(`  ${where}: no ${missing.join(", ")}`);
  return out;
}

const books = {}, changed = [];
for (const [group, book] of Object.entries(GROUPS)) {
  const file = join(ROOT, "production", "profiles", `${group}.json`);
  if (!existsSync(file)) { console.warn(`${group}: no research file yet`); continue; }
  const research = JSON.parse(readFileSync(file, "utf8"));
  const cardsFile = join(APP, "src", "content", "characters", `${book}.json`);
  books[book] ??= { file: cardsFile, cards: JSON.parse(readFileSync(cardsFile, "utf8")) };
  const cards = books[book].cards;
  for (const [key, p] of Object.entries(research)) {
    const card = cards[key];
    if (!card?.name) { console.warn(`  ${group}: "${key}" is not a card in ${book}.json`); continue; }
    // Rebuilt in order: name, address, voice, then the profile, then the rest as it was.
    const prof = profileOf(p, `${book}/${key}`);
    // A card that is several people keeps its own voice line: it holds the exact label format the reply is split by
    // ("SPINK: ... FORCIBLE: ..."); the researched one dropped it, and a parlour reply came back unlabelled (2026-11-27).
    // Each speaker's depth is in their own profile instead.
    const voice = card.speakers ? card.voice : clean(p.voice) || card.voice, wants = clean(p.wants) || card.wants;
    const { name, address, ...rest } = card;
    for (const f of [...FIELDS, "young", "voice", "wants"]) delete rest[f];
    const next = { name, address, voice, ...prof, wants, ...rest };
    if (card.speakers && p.speakers) {
      next.speakers = Object.fromEntries(Object.entries(card.speakers).map(([label, s]) => {
        const sp = p.speakers[label] ?? Object.entries(p.speakers).find(([l]) => l.toUpperCase() === label.toUpperCase())?.[1];
        if (!sp) { console.warn(`  ${book}/${key}: no research for speaker ${label}`); return [label, s]; }
        const { name: sn, ...srest } = s; for (const f of [...FIELDS, "young"]) delete srest[f];
        return [label, { name: sn, ...profileOf(sp, `${book}/${key}/${label}`), ...srest }];
      }));
    }
    if (JSON.stringify(next) !== JSON.stringify(card)) { cards[key] = next; changed.push(`${book}/${key}`); }
  }
}
for (const [book, b] of Object.entries(books)) {
  const missing = Object.entries(b.cards).filter(([k, c]) => c?.name && k !== "narrator" && !c.mind).map(([k]) => k);
  if (missing.length) console.warn(`${book}: no profile for ${missing.join(", ")}`);
  const was = readFileSync(b.file, "utf8"), crlf = was.includes("\r\n"); // the Sandman's file: Windows line ends, no last one
  if (!dry) writeFileSync(b.file, (JSON.stringify(b.cards, null, 2) + (/\n$/.test(was) ? "\n" : "")).replace(/\n/g, crlf ? "\r\n" : "\n"));
}
console.log(`${dry ? "would change" : "changed"} ${changed.length} cards`);
