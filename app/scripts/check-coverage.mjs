#!/usr/bin/env node
// Does the game show every turn of the novel? (owner, 2026-10-25: Aurie lost her flat and Jessica with no scene
// explaining either; "the entire flow is messy".)
//   node scripts/check-coverage.mjs <bookId>
// production/<book>-events.json lists the novel's events per chapter ({"2": [{id, event, line, why}]}).
// production/<book>-coverage.json maps each event id to where the game shows it:
//   "2-05": {"scene": "2.2", "beat": "From the answering machine"}   the beat's text must contain those words
//   "2-09": {"skip": "why the game leaves it out"}                   a deliberate cut, written down
// Every event needs one or the other; a beat that no longer exists fails. Chapters not yet rebuilt (not in
// book.dense) are reported, not failed, so the rebuild can close them one chapter at a time.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const bookId = process.argv[2];
if (!bookId) { console.error("usage: check-coverage.mjs <bookId>"); process.exit(1); }
const book = JSON.parse(readFileSync(join(APP, "src", "content", "books", bookId, "book.json"), "utf8"));
const evFile = join(APP, "..", "production", `${bookId}-events.json`), covFile = join(APP, "..", "production", `${bookId}-coverage.json`);
if (!existsSync(evFile)) { console.log(`no ${evFile}: nothing to check`); process.exit(0); }
const events = JSON.parse(readFileSync(evFile, "utf8"));
const cov = existsSync(covFile) ? JSON.parse(readFileSync(covFile, "utf8")) : {};
const batchOf = (s) => "AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(Number(String(s).split(".")[0]) || 0, 23)];
const textsOf = (sc) => [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])].map((b) => b.text ?? b.card ?? "")
  .concat(sc.conversation ? [sc.conversation.opening ?? "", ...(sc.conversation.canon ?? [])] : []);

let fails = 0, open = 0;
for (const [ch, list] of Object.entries(events)) {
  if (ch.startsWith("_")) continue;
  // Novel chapters do not line up one-to-one with game chapters: cov._chapters says which game chapters hold each.
  const gameChapters = cov._chapters?.[ch];
  const built = !!gameChapters && gameChapters.every((g) => (book.dense ?? []).includes(batchOf(g)));
  const missing = [];
  for (const ev of list) {
    const c = cov[ev.id];
    if (c?.skip) continue;
    if (!c?.scene || !c?.beat) { missing.push(`${ev.id} ${ev.event}`); continue; }
    const sc = book.scenes[c.scene];
    if (!sc) { missing.push(`${ev.id}: scene ${c.scene} does not exist`); continue; }
    if (!textsOf(sc).some((t) => t.includes(c.beat))) missing.push(`${ev.id}: no beat in ${c.scene} says "${c.beat}"`);
  }
  if (!missing.length) continue;
  if (built) { fails += missing.length; console.log(`  ✗ chapter ${ch}: ${missing.length} event(s) not shown`); }
  else { open += missing.length; console.log(`  · chapter ${ch} (not rebuilt yet): ${missing.length} event(s) open`); }
  const show = built ? 12 : 3;
  for (const m of missing.slice(0, show)) console.log(`      ${m}`);
  if (missing.length > show) console.log(`      … ${missing.length - show} more`);
}
if (fails) { console.log(`\nCoverage check failed: ${fails} event(s) in built chapters have no scene.`); process.exit(1); }
console.log(`✓ Coverage check passed for the built chapters${open ? ` (${open} events still open in chapters not yet rebuilt)` : ""}.`);
