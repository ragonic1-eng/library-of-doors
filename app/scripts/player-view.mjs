// The story as the player sees it, and nothing else: every line on screen, every choice and what it shows next, with
// each conditional line labelled by the choice that unlocks it in plain words. No canon, no notes, no flag names, no
// prompts. It is what a sense read is done against (owner, 2026-11-06: "it kept having gaps; can we do a deep finding
// instead?"). Earlier story reads used the full script with its notes, or one play-through, so a reader who knew the
// comic filled in what the screen never said. Also writes a hash of each chapter's on-screen text, so check-story can
// refuse a chapter that changed since it was last read for sense (audit/sense-<book>.json).
//   node scripts/player-view.mjs <bookId>          -> ../audit/<bookId>-player-view.txt, ../audit/<bookId>-chapters.json
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const id = process.argv[2];
if (!id) { console.error("usage: player-view.mjs <bookId>"); process.exit(2); }
const book = JSON.parse(readFileSync(join(here, "..", "src", "content", "books", id, "book.json"), "utf8"));
const S = book.scenes;
const order = Object.keys(S); // the player's order, as Player.tsx uses it

// Where each flag comes from, said the way a player would remember it.
const origin = new Map();
for (const sc of Object.values(S)) {
  for (const c of sc.choices ?? []) for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v) origin.set(f, [origin.get(f), `you chose "${c.text}" (${sc.title})`].filter(Boolean).join(" or "));
  for (const [tag, c] of Object.entries(sc.conversation?.consequences ?? {})) {
    const said = `in the talk in ${sc.title}, ${c.when.replace(/^She /, "Aurie ").replace(/^Aurie /, "Aurie ")}`;
    if (!origin.has(`C_${tag}`)) origin.set(`C_${tag}`, said);
    for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v) origin.set(f, [origin.get(f), said].filter(Boolean).join(" or "));
  }
}
// What her own play sets, in a stretch she steers herself (led open play, 2026-11-14).
for (const sc of Object.values(S)) for (const [tag, c] of Object.entries(sc.imagine?.moves ?? {})) {
  origin.set(`C_${tag}`, `in the part she steers in ${sc.title}, ${c.when}`);
  for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v) origin.set(f, [origin.get(f), `in the part she steers in ${sc.title}, ${c.when}`].filter(Boolean).join(" or "));
}
// Choices that later undo a flag (lifting a curse): a line that needs the flag does not play after them.
const undone = new Map();
for (const sc of Object.values(S)) for (const c of sc.choices ?? []) for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v === false) undone.set(f, [undone.get(f), `"${c.text}" (${sc.title})`].filter(Boolean).join(" or "));
const plain = (f) => (f.includes(":") ? `(from an earlier book) ${f}` : (origin.get(f) ?? `(${f}: set nowhere in this book)`) + (undone.has(f) ? `, and you did not later choose ${undone.get(f)}` : ""));
const when = (x) => [
  ...(x.if ?? []).map((f) => `only if ${plain(f)}`),
  ...(x.unless ?? []).map((f) => `not if ${plain(f)}`),
].join("; ");
const req = (r) => !r ? "" : [
  ...(r.flags ?? []).map((f) => `only if ${plain(f)}`),
  ...(r.notFlags ?? []).map((f) => `not if ${plain(f)}`),
  ...Object.entries(r.traits ?? {}).map(([t, n]) => `only if her ${t} is at least ${n}`),
  ...Object.entries(r.vars ?? {}).map(([t, n]) => `only if she has at least ${n} ${t}`),
].join("; ");
// Her own thought is labelled as the game labels it (a reader took "Dream:" for another person, 2026-11-16).
const name = (k) => (k === "dream" && id !== "sandman" ? "Your thought" : (id === "sandman" ? k.split("-")[0] : k.replace(/-/g, " ")).replace(/^./, (c) => c.toUpperCase()));

const beatLines = (beats, pad) => beats.flatMap((x) => {
  const out = [];
  const w = when(x);
  if (x.card) out.push(`${pad}[on screen: "${x.card}"${x.credit ? ` / ${x.credit}` : ""}]`);
  // A character's own line reads as dialogue, under the name the player sees on screen.
  const said = x.who ? `${name(x.who)}: "${x.text}"` : x.text;
  // A mark line (Coraline) is never shown as written: the game puts in its place the latest thing she did in a stretch
  // she steered herself, and skips it when she did nothing there.
  if (x.mark) out.push(`${pad}[replaced by her own deed from the stretch she steered; skipped if none]`);
  else if (x.text) out.push(`${pad}${said}${w ? `   <${w}>` : ""}`);
  if (x.gesture?.kind === "duel") for (const r of x.gesture.rounds ?? []) out.push(`${pad}[duel] ${x.gesture.by}: "${r.line}"  (she picks: ${r.options.map((o, i) => (i === r.answer ? `*${o}*` : o)).join(" / ")})`);
  if (x.gesture?.kind === "duel") out.push(`${pad}[she must win the duel "${x.gesture.prompt}": each answer within ${(x.gesture.within ?? 10000) / 1000} s; ${x.gesture.fail ? `a wrong one goes to "${S[x.gesture.fail]?.title ?? x.gesture.fail}"` : "a wrong one starts it again"}]${x.gesture.done ? ` -> on screen: "${x.gesture.done}"` : ""}`);
  else if (x.gesture) out.push(`${pad}[she must ${x.gesture.kind} "${x.gesture.prompt}"${x.gesture.within ? ` within ${x.gesture.within / 1000} s, or the story goes to "${S[x.gesture.fail]?.title ?? x.gesture.fail}"` : ""}]${x.gesture.done ? ` -> on screen: "${x.gesture.done}"` : ""}${w && !x.text ? `   <${w}>` : ""}`);
  return out;
});

const lines = [], chapters = {};
let chapter = book.start, buf = [];
const flush = () => { if (buf.length) chapters[chapter] = { title: S[chapter]?.episodeTitle ?? S[chapter]?.title ?? chapter, hash: createHash("sha1").update(buf.join("\n")).digest("hex").slice(0, 16) }; buf = []; };
for (const sid of order) {
  const s = S[sid];
  if (s.episodeTitle && sid !== chapter) { flush(); chapter = sid; }
  const block = [];
  block.push(`\n=== ${s.episodeTitle ? `${s.episodeTitle} :: ` : ""}${s.title}${s.type === "end" ? (s.retryFrom ? `  (dead end: goes back to "${S[s.retryFrom]?.title}")` : "  (end of a part)") : ""}`);
  if (id === "sandman") for (const x of s.branch ?? []) block.push(`  [this scene is skipped to "${S[x.next]?.title}" ${req(x.requires)}]`);
  block.push(...beatLines(s.beats ?? [], "  "));
  // A stretch she steers herself: what the screen asks and offers, how her own play can end it, and how the story
  // calls her back if it does not. The beats in between are written while she plays and are not in this script.
  if (s.imagine) {
    const im = s.imagine;
    block.push(`  [SHE STEERS, ${im.open ? "for as long as she likes (no limit: she leaves with Walk on, or when her own acts reach what comes next)" : `up to ${im.maxBeats} turns`}. On screen: "${im.prompt}" She types anything, taps a thing in the picture (${(im.things ?? []).map((t) => t.label).join(", ")}), or taps one of: ${im.offers.map((o) => `"${o}"`).join(" / ")}. Each turn the story writes what happens next.${im.roam?.length ? ` She may walk anywhere among: ${im.roam.map((k) => book.places?.[k]?.name ?? k).join(", ")}; the picture follows her, and whoever is there answers.` : ""}]`);
    for (const m of Object.values(im.moves ?? {})) {
      if (m.takes) block.push(`    [if ${m.when.replace(/\.$/, "")}: this part ends, the story calls her back with the lines below, and then plays "${(s.choices ?? []).find((c) => c.id === m.takes)?.text}" as if she had chosen it]`);
      else if (m.ends) block.push(`    [if ${m.when.replace(/\.$/, "")}: this part ends${m.ripple ? `; shown: ${m.ripple}` : ""}]`);
      else if (m.ripple) block.push(`    [if ${m.when.replace(/\.$/, "")}, shown: ${m.ripple}]`);
    }
    block.push(`    [${im.open ? "when she walks on" : "when her turns run out, or she walks on"}, the story calls her back:]`);
    block.push(...beatLines(im.back ?? [], "    "));
  }
  if (s.conversation) {
    const c = s.conversation;
    block.push(`  [TALK with ${c.name ?? name(c.character)}: she types anything she likes, or picks a suggestion]`);
    if (c.opening) block.push(`    ${c.name ?? name(c.character)} opens: "${c.opening}"`);
    if (c.timeout) block.push(`    [she has ${c.timeout.within / 1000} s to answer each line]`);
  }
  // A freeze-frame (scene.crisis, owner 2026-11-21): what she sees and has, and what hesitating plays.
  if (s.crisis) {
    const t = (x) => (s.choices ?? []).find((c) => c.id === x)?.text ?? x;
    const side = (ids) => ids.map((x, i) => (i < ids.length - 1 ? `"${t(x)}" when she can, else ` : `"${t(x)}"`)).join("");
    const when = s.conversation ? `after ${s.conversation.maxTurns - 1} lines of hers in the talk (unless her words settled it first), ` : "";
    block.push(`  [FREEZE: ${when}the picture stands still, drained of colour, a heartbeat under the music; two answers, one under each thumb: ${side(s.crisis.sides[0])} | ${side(s.crisis.sides[1])}. She has ${(s.crisis.within ?? 10000) / 1000} s. If it runs out she has hesitated: shown "${s.crisis.froze}", and "${t(s.crisis.late)}" plays as below. Other choices below come only by her own play.]`);
  }
  for (const ch of s.choices ?? []) {
    const r = req(ch.requires);
    const alt = (ch.branch ?? []).map((x) => ` (instead: ${S[x.next]?.title ?? x.next}, ${req(x.requires)})`).join("");
    block.push(`  > ${s.conversation ? "the talk can end with" : "CHOICE"}: "${ch.text}"${r ? `   <${r}>` : ""}  -> next: ${S[ch.next]?.title ?? ch.next}${alt}`);
    block.push(...beatLines(ch.aftermath ?? [], "      "));
    if (ch.remembered) block.push(`      [shown: ${ch.remembered}]`);
  }
  if (id !== "sandman") for (const x of s.branch ?? []) block.push(`  -> after this scene the story goes instead to "${S[x.next]?.title}", ${req(x.requires)}`);
  if (s.next) block.push(`  -> next: ${S[s.next]?.title ?? s.next}`);
  lines.push(...block);
  buf.push(...block);
}
flush();
const out = join(here, "..", "..", "audit", `${id}-player-view.txt`);
writeFileSync(out, lines.join("\n") + "\n");
writeFileSync(join(here, "..", "..", "audit", `${id}-chapters.json`), JSON.stringify(chapters, null, 1) + "\n");
console.log(`${order.length} scenes, ${Object.keys(chapters).length} chapters -> ${out}`);
