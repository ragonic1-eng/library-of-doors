#!/usr/bin/env node
// Is a scene fit for the owner to play? (owner, 2026-10-25: a half-built scene showed only text, with no sound.)
//   node scripts/ready-check.mjs <bookId>
// For every scene: each beat's picture (still or clip), the talk's loop, every narrated line, the music and ambience
// beds. Writes src/content/books/<book>/ready.json, which the Developer menu reads: test-play is offered only for
// scenes with nothing missing. Run it after media is published (and before asking the owner to play anything).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lineId } from "../src/lib/story/lines.ts";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const bookId = process.argv[2];
if (!bookId) { console.error("usage: ready-check.mjs <bookId>"); process.exit(1); }
const book = JSON.parse(readFileSync(join(APP, "src", "content", "books", bookId, "book.json"), "utf8"));
const M = join(APP, "public", "clips", bookId);
const has = (...p) => existsSync(join(M, ...p));
const out = {};
let ready = 0;
for (const [sid, sc] of Object.entries(book.scenes)) {
  const miss = [];
  // A scene with no bed assigned plays in silence (owner, 2026-10-25, twice): every scene needs music and ambience.
  if (!sc.music) miss.push("no music assigned");
  if (!sc.ambience && !sc.beats.some((b) => b.ambience)) miss.push("no ambience assigned");
  if (sc.music && sc.music !== "none" && !has("audio", "music", `${sc.music}.mp3`)) miss.push(`music ${sc.music}`);
  for (const a of [sc.ambience, ...[...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])].map((b) => b.ambience)])
    if (a && a !== "none" && !has("audio", "ambience", `${a}.mp3`) && !miss.includes(`ambience ${a}`)) miss.push(`ambience ${a}`);
  for (const b of [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) {
    if (b.still && !has("stills", `${b.still}.jpg`)) miss.push(`picture ${b.still}`);
    if (b.clip && !has(`${b.clip}.mp4`)) miss.push(`video ${b.clip}`);
    if (b.text && !has("audio", "lines", `${lineId(b.text)}.mp3`)) miss.push(`narration "${b.text.slice(0, 40)}"`);
  }
  const c = sc.conversation;
  if (c) { const k = c.loop ?? c.character; if (!has("react", `${k}-talking.mp4`) && !has("react", `${k}-neutral.mp4`)) miss.push(`talking loop ${k}`); }
  out[sid] = miss.length ? { ready: false, missing: [...new Set(miss)] } : { ready: true };
  if (!miss.length) ready++;
}
writeFileSync(join(APP, "src", "content", "books", bookId, "ready.json"), JSON.stringify({ _about: "Written by scripts/ready-check.mjs: which scenes have every picture, loop, line and bed. Test-play is offered only for ready scenes.", scenes: out }, null, 2) + "\n");
console.log(`${book.title}: ${ready} of ${Object.keys(out).length} scenes ready to play`);
// Every unready scene up to the chapter asked for (node ready-check.mjs <book> [last chapter]); the list once stopped at 6.
const upTo = Number(process.argv[3] ?? 99);
for (const [sid, r] of Object.entries(out)) if (!r.ready && Number(sid.split(".")[0]) <= upTo) console.log(`  ${sid}: ${r.missing.length} missing (${r.missing.slice(0, 3).join("; ")}${r.missing.length > 3 ? "; …" : ""})`);
