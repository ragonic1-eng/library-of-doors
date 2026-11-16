#!/usr/bin/env node
// "You" everywhere (owner, 2026-11-16: the narrator speaks to her as "you", never "she" or "Aurie").
//
// This PREPARES the change and touches no book: for every line the narrator says or the screen shows about her, it
// asks a writer for the same line in the second person, checks that nothing but the person changed, and writes
//   production/you/<book>.json   the list: where each line is, the old words, the new words, and any doubt
//   audit/you-<book>.txt         the same, to read
// The list is applied by scripts/you-apply.mjs, and only once every changed line has its new narrator recording
// (a line's recording is filed under its words: change the words and the old recording no longer plays).
//
//   node --env-file=.env.local scripts/you-rewrite.mjs <book> [--scenes 1.2,1.3] [--model m] [--check m2] [--fresh]
//
// Two writers do every scene (gpt-4.1 alone read "Dinner with her boss", Jessica's boss, as Aurie's): where they
// differ, the line is marked for a look by hand. Scenes already in the list are kept unless --fresh.
// About 0.05 yuan a scene.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { linesOf, sameButPerson } from "./you-lines.mjs";

const KEY = process.env.INFISTAR_API_KEY, BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
if (!KEY) { console.error("no key: run with --env-file=.env.local"); process.exit(2); }
const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1] ?? ""; };
const bookId = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") !== true) ?? "sandman";
const MODEL = flag("model") ?? "claude-sonnet-5-5", CHECK = flag("check") ?? "gemini-3.8-flash", only = flag("scenes")?.split(",").filter(Boolean), fresh = args.includes("--fresh");
const ROOT = new URL("../../", import.meta.url);
const book = JSON.parse(readFileSync(new URL(`../src/content/books/${bookId}/book.json`, import.meta.url), "utf8"));
const outFile = new URL(`production/you/${bookId}.json`, ROOT);
mkdirSync(new URL("production/you/", ROOT), { recursive: true });
const kept = !fresh && existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : { book: bookId, scenes: {} };

const RULES = `You are copy-editing the narration of an interactive film so that the narrator speaks TO its heroine, in the second person.
The heroine is Aurie: Dream of the Endless, the Queen of Dreams (in some books she lives for a while as an ordinary woman and has forgotten this). The player IS Aurie.

For each numbered line marked N (narrator) or R (a recap, in the past tense), return the same line with every reference to AURIE turned into "you":
- Aurie / she / her / hers / herself, WHEN THEY MEAN AURIE, become you / your / yours / yourself, and the verb agrees ("She opens" -> "You open", "Aurie has" -> "You have", "she is" -> "you are", "she was" -> "you were", "Aurie's" -> "your").
- A name or title used simply to name her as the one acting ("Dream does not die", "the Queen of Dreams walks on") also becomes "you". A title that says WHAT she is stays ("Aurie is its queen" -> "You are its queen"; "Aurie, Queen of Dreams, ruled" -> "You, Queen of Dreams, ruled").
- Every OTHER woman or girl stays "she" and "her" (work out who each "she" is from the lines around it and from the scene notes). When a line has two women, change only Aurie.
- "They", "them", "their", "theirs", "themselves", "either", "neither of them", "both of them", "each other", WHEN THE GROUP INCLUDES AURIE (Aurie and whoever is with her), become "you", "your", "yours", "yourselves", "either of you", "neither of you", "both of you": "Behind them, a door opens" -> "Behind you, a door opens"; "They drink." -> "You drink."; "neither of them looks away" -> "neither of you looks away"; "their daughter" (Aurie's and Calliope's) -> "your daughter"; "which of them is reflected" -> "which of you is reflected". When Aurie is NOT one of them (other people, creatures, things, the dead, her family spoken of without her), the words stay exactly as they are.
- A line that already says "you" for Aurie and also describes her from outside in the same sentence ("He sees a pale woman in black standing in his study, the sand still on your fingers") is made one person throughout ("He sees you, a pale woman in black, standing in his study, the sand still on your fingers").
- Change NOTHING else: not the tense, not the word order, not the punctuation, not one other word. Add nothing ("you feel", "you see"). Cut nothing.
- Words that somebody SAYS stay exactly as they are: anything in quotation marks, and any line that is plainly a person speaking (a question or remark with no narrator in it, or reported with "he says"). Inside such speech "you", "she" and "Aurie" are the speaker's own words and are not touched; only the narrator's part of the line changes ("she says" where she is Aurie -> "you say").
- A line that does not speak of Aurie at all is returned exactly as it is, character for character.
- If Aurie is not in the scene (a cutaway to other people), every line is returned exactly as it is.
- Lines marked S are spoken by a character and are there only so you can follow who is who: do not return them.

Reply with JSON only: {"lines":[{"n":<number>,"text":"<the line>"}]} with one entry for every N and R line, in order.`;

const schema = { type: "object", additionalProperties: false, required: ["lines"], properties: { lines: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "text"], properties: { n: { type: "integer" }, text: { type: "string" } } } } } };

async function ask(MODEL, messages, tries = 3) {
  for (let t = 0; t < tries; t++) {
    try {
      const res = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(120_000),
        body: JSON.stringify({ model: MODEL, messages, ...(/^(claude|gemini|gpt-5)/.test(MODEL) ? {} : { temperature: 0 }), max_tokens: 16000, response_format: { type: "json_schema", json_schema: { name: "lines", strict: true, schema } } }) });
      if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 160)}`);
      const content = (await res.json()).choices?.[0]?.message?.content ?? "";
      return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, "")).lines;
    } catch (e) {
      if (t === tries - 1) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
    }
  }
}

async function scene(sid) {
  const sc = book.scenes[sid], all = linesOf(book, sid);
  const mine = all.filter((l) => l.kind !== "S");
  if (!mine.some((l) => /\b(she|her|hers|herself|Aurie|Dream|queen|they|them|their|theirs|themselves|either|neither)\b/i.test(l.text))) return { changes: [], doubts: [] };
  const notes = [`SCENE "${sc.title}"`, sc.where ? `Place: ${sc.where}` : "", sc.summary ? `Notes: ${sc.summary}` : "", (sc.conversation?.canon ?? []).length ? `Facts: ${sc.conversation.canon.slice(0, 6).join(" ")}` : "",
    `People in the pictures: ${[...new Set(all.flatMap((l) => l.cast ?? []))].join(", ") || "not listed"}`].filter(Boolean).join("\n");
  const listing = all.map((l, i) => `${i + 1} ${l.kind}${l.who ? ` (${l.who})` : ""}${l.part ? ` [${l.part}]` : ""}: ${l.text}`).join("\n");
  const messages = [{ role: "system", content: RULES }, { role: "user", content: `${notes}\n\nLINES\n${listing}` }];
  const [got, second] = await Promise.all([ask(MODEL, messages), CHECK && CHECK !== "none" ? ask(CHECK, messages).catch(() => null) : null]);
  const byN = new Map(got.map((g) => [g.n, g.text])), other = second ? new Map(second.map((g) => [g.n, g.text])) : null;
  const changes = [], doubts = [];
  all.forEach((l, i) => {
    if (l.kind === "S") return;
    // A writer sometimes hands back the line with its bracketed note in front: the note is not part of the line.
    const bare = (t) => (typeof t === "string" ? t.replace(/^\[[^\]]{3,80}\]:?\s*/, "") : t);
    const next = bare(byN.get(i + 1));
    if (typeof next !== "string" || !next.trim()) return doubts.push({ path: l.path, old: l.text, new: null, doubt: "no answer for this line" });
    const alt = bare(other?.get(i + 1));
    const differ = other && typeof alt === "string" && alt !== next ? `the second writer has: ${alt}` : CHECK !== "none" && typeof alt !== "string" ? "the second writer gave no answer" : null;
    if (next === l.text) { if (differ) doubts.push({ path: l.path, old: l.text, new: null, doubt: `left as it is; ${differ}` }); return; }
    const d = [sameButPerson(l.text, next), differ].filter(Boolean).join("; ") || null;
    changes.push({ path: l.path, kind: l.kind, old: l.text, new: next, ...(d ? { doubt: d } : {}) });
    if (d) doubts.push({ path: l.path, old: l.text, new: next, doubt: d });
  });
  return { changes, doubts };
}

const ids = Object.keys(book.scenes).filter((id) => (!only || only.includes(id)) && (fresh || only || !kept.scenes[id]));
let done = 0, failed = 0;
const queue = [...ids];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let id = queue.shift(); id; id = queue.shift()) {
    try { kept.scenes[id] = await scene(id); } catch (e) { failed++; console.error(`  ${id}: ${e.message.slice(0, 140)}`); }
    if (++done % 20 === 0) { console.log(`  ${done} of ${ids.length} scenes`); writeFileSync(outFile, JSON.stringify(kept, null, 1)); }
  }
}));
// in the book's own order
kept.scenes = Object.fromEntries(Object.keys(book.scenes).filter((id) => kept.scenes[id]).map((id) => [id, kept.scenes[id]]));
writeFileSync(outFile, JSON.stringify(kept, null, 1));

const rows = [], all = Object.entries(kept.scenes);
let changed = 0, doubts = 0;
for (const [id, s] of all) {
  if (!s.changes.length && !s.doubts.length) continue;
  rows.push(`\n== ${id}  ${book.scenes[id]?.title ?? ""}`);
  for (const c of s.changes) { changed++; if (c.doubt) doubts++; rows.push(`${c.doubt ? `?? ${c.doubt}\n` : ""}- ${c.old}\n+ ${c.new}`); }
  for (const d of s.doubts.filter((x) => x.new === null)) { doubts++; rows.push(`?? ${d.doubt}\n= ${d.old}`); }
}
writeFileSync(new URL(`audit/you-${bookId}.txt`, ROOT), `${bookId}: ${changed} lines change in ${all.length} scenes; ${doubts} to look at by hand (marked ??)\n${rows.join("\n")}\n`);
console.log(`${bookId}: ${all.length} of ${Object.keys(book.scenes).length} scenes done (${failed} failed this run), ${changed} lines change, ${doubts} marked for a look. See audit/you-${bookId}.txt`);
process.exitCode = failed ? 1 : 0;
