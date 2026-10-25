// Whole script in play order, for a story audit (owner, 2026-10-25): every beat with its conditions, talks with their
// canon, choices with requires/effects/next, aftermath lines, and scene-level branches.
// usage: node scripts/dump-script.mjs <bookId> [out.txt]   (default ../audit/<bookId>-script-full.txt)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const id = process.argv[2];
if (!id) { console.error("usage: dump-script.mjs <bookId> [out.txt]"); process.exit(2); }
const b = JSON.parse(readFileSync(join(here, "..", "src", "content", "books", id, "book.json"), "utf8"));
const out = process.argv[3] ?? join(here, "..", "..", "audit", `${id}-script-full.txt`);
const cond = (x) => [x.if && `[IF ${[].concat(x.if).join(",")}]`, x.unless && `[UNLESS ${[].concat(x.unless).join(",")}]`].filter(Boolean).join(" ");
const key = (s) => s.split(".").map(Number);
const ids = Object.keys(b.scenes).sort((a, z) => { const [a1, a2] = key(a), [z1, z2] = key(z); return a1 - z1 || a2 - z2; });
const lines = [];
for (const sid of ids) {
  const s = b.scenes[sid];
  lines.push(`\n=== ${sid} · ${s.title}${s.episodeTitle ? `  (${s.episodeTitle})` : ""}  [pov ${s.pov ?? ""}] next:${s.next ?? ""} batch:${"AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(23, Number(sid.split(".")[0]) || 0)]}`);
  if (s.branch) lines.push(`  [SCENE BRANCH] ${JSON.stringify(s.branch)}`);
  for (const x of s.beats) {
    if (x.card) lines.push(`  [CARD] ${x.card}`);
    if (x.text) lines.push(`  - ${x.text} ${cond(x)}${x.still || x.clip ? `  {pic:${x.still || x.clip}}` : ""}`);
  }
  if (s.conversation) {
    const c = s.conversation;
    lines.push(`  [TALK with ${c.character}; opening: ${c.opening ?? ""}]`);
    if (c.canon) lines.push(`    canon: ${JSON.stringify(c.canon)}`);
    if (c.exits) lines.push(`    exits: ${JSON.stringify(c.exits)}`);
  }
  for (const ch of s.choices ?? []) {
    lines.push(`  > ${ch.id}: ${ch.text}  requires:${JSON.stringify(ch.requires ?? {})} effects:${JSON.stringify(ch.effects ?? {})} next:${ch.next ?? s.next ?? ""}${ch.branch ? ` branch:${JSON.stringify(ch.branch)}` : ""}`);
    for (const a of ch.aftermath ?? []) if (a.text) lines.push(`      · ${a.text} ${cond(a)}`);
  }
}
writeFileSync(out, lines.join("\n") + "\n");
console.log(`${ids.length} scenes → ${out}`);
