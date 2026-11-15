#!/usr/bin/env node
// "You" everywhere, second step: put the prepared lines (scripts/you-rewrite.mjs, production/you/<book>.json) into a book.
//
//   node scripts/you-apply.mjs <book> --preview   writes production/you/<book>.book.json, the book as it will read,
//                                                 and says how many narrator recordings are still to make
//   node scripts/you-apply.mjs <book>             changes the book itself
//
// It refuses to change the book while
//   - a line is still in doubt (marked ?? in audit/you-<book>.txt) and has no decision in production/you/<book>.decided.json
//     ({"<scene>|<path>": "<the words to use>"}; the old words, to leave a line alone);
//   - the book's words are no longer the ones the list was made from;
//   - a changed line the narrator speaks has no recording under its new words (a recording is filed under its words:
//     without one the line would play in silence). Record from the preview first:
//       BOOK_ID=<book> BOOK_FILE=production/you/<book>.book.json tools/venv/Scripts/python tools/gen_narration.py --engine gateway
//       BOOK_ID=<book> BOOK_FILE=production/you/<book>.book.json tools/venv/Scripts/python tools/pace_lines.py
//     then `npm run upload` in app/. A book marked "unvoiced" has no recordings and skips this.
// After it: the story check asks for a sense read of every chapter whose words changed (production/sense-read.md).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { lineId } from "../src/lib/story/lines.ts";
import { narratorPrint } from "./you-lines.mjs";

const args = process.argv.slice(2), bookId = args.find((a) => !a.startsWith("--")) ?? "sandman", preview = args.includes("--preview");
const ROOT = new URL("../../", import.meta.url);
const bookFile = new URL(`../src/content/books/${bookId}/book.json`, import.meta.url);
const book = JSON.parse(readFileSync(bookFile, "utf8"));
const list = JSON.parse(readFileSync(new URL(`production/you/${bookId}.json`, ROOT), "utf8"));
const decidedFile = new URL(`production/you/${bookId}.decided.json`, ROOT);
const decided = existsSync(decidedFile) ? JSON.parse(readFileSync(decidedFile, "utf8")) : {};

const at = (sc, path) => { const keys = path.split("."); let o = sc; for (const k of keys.slice(0, -1)) o = o?.[k]; return [o, keys.at(-1)]; };
const problems = [], spoken = /^(beats|choices\.\d+\.aftermath)\.\d+\.text$/;
let changed = 0, undecided = 0;
const toRecord = new Set();
const missing = Object.keys(book.scenes).filter((id) => !list.scenes[id]);
if (missing.length) problems.push(`${missing.length} scenes are not in the list yet (${missing.slice(0, 6).join(", ")}…): run you-rewrite.mjs ${bookId}`);

for (const [sid, s] of Object.entries(list.scenes)) {
  const sc = book.scenes[sid];
  if (!sc) { problems.push(`${sid}: no such scene in the book any more`); continue; }
  const want = new Map(); // path -> the words to use
  for (const c of s.changes) {
    const key = `${sid}|${c.path}`;
    if (c.doubt && !(key in decided)) { undecided++; continue; }
    want.set(c.path, { old: c.old, text: decided[key] ?? c.new });
  }
  for (const d of s.doubts.filter((x) => x.new === null)) {
    const key = `${sid}|${d.path}`;
    if (!(key in decided)) { undecided++; continue; }
    want.set(d.path, { old: d.old, text: decided[key] });
  }
  for (const [path, w] of want) {
    const [o, k] = at(sc, path);
    if (o?.[k] === w.text) continue; // already so
    if (o?.[k] !== w.old) { problems.push(`${sid} ${path}: the book no longer says "${String(w.old).slice(0, 50)}…"`); continue; }
    if (w.text === w.old) continue;
    o[k] = w.text;
    changed++;
    if (spoken.test(path) && !o.who) toRecord.add(w.text);
  }
}
if (undecided) problems.push(`${undecided} lines are still in doubt: decide each in production/you/${bookId}.decided.json (see audit/you-${bookId}.txt)`);

const linesDir = new URL(`../public/clips/${bookId}/audio/lines/`, import.meta.url);
const unrecorded = book.unvoiced ? [] : [...toRecord].filter((t) => !existsSync(new URL(`${lineId(t)}.mp3`, linesDir)));
book.narrator = "you";

if (preview) {
  writeFileSync(new URL(`production/you/${bookId}.book.json`, ROOT), JSON.stringify(book, null, 2) + "\n");
  console.log(`${bookId}: ${changed} lines would change; ${book.unvoiced ? "the book has no recordings" : `${toRecord.size} of them are spoken by the narrator, ${unrecorded.length} still to record`}${undecided ? `; ${undecided} still in doubt (left as they are in the preview)` : ""}.`);
  for (const p of problems.filter((x) => !/in doubt/.test(x))) console.log(`  ! ${p}`);
  console.log(`Preview written: production/you/${bookId}.book.json`);
} else {
  if (unrecorded.length) problems.push(`${unrecorded.length} changed lines have no narrator recording yet (for example "${unrecorded[0].slice(0, 60)}…"): record them from the preview first`);
  if (problems.length) { for (const p of problems) console.error(`✗ ${p}`); console.error(`\n${bookId} was not changed.`); process.exitCode = 1; }
  else {
    writeFileSync(bookFile, JSON.stringify(book, null, 2) + "\n");
    // What each scene's narration reads like now: check-story refuses a scene whose narration has changed since.
    writeFileSync(new URL(`production/you/${bookId}.seen.json`, ROOT), JSON.stringify(Object.fromEntries(Object.keys(book.scenes).map((id) => [id, narratorPrint(book, id)])), null, 1) + "\n");
    console.log(`${bookId}: ${changed} lines now speak to her as "you". Next: the likeness audit, then the sense reads the story check asks for.`);
  }
}
