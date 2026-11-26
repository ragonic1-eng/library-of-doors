// Her save survives every update (visual-novel engines lessons, 2026-11-25). Run before every deploy, from app/:
//   node --env-file=.env.local scripts/check-saves.mjs
// Opens every cloud save (saves/ in Vercel Blob) and saves in the older shapes, against the books as they are now, and
// checks that each book picks up where she was: a scene that is gone and not listed in the book's `renamed` fails the
// check (add `"renamed": { "old-id": "new-id" }` to the book). Prints only scene ids and the first letters of a code.
import { readFileSync, readdirSync } from "node:fs";
import { list } from "@vercel/blob";
import { newProfile, placeIn, resumeAt, visitedIn } from "../src/lib/state/profile.ts";

const dir = new URL("../src/content/books/", import.meta.url);
const books = readdirSync(dir).map((id) => JSON.parse(readFileSync(new URL(`${id}/book.json`, dir), "utf8"))).filter((b) => b.id && b.scenes);

// Saves in the shapes the game has written over time.
const shapes = books.flatMap((b) => {
  const ids = Object.keys(b.scenes), mid = ids[Math.floor(ids.length / 2)];
  const visited = b.id === "sandman" ? { visited: [b.start, mid] } : { visitedBy: { [b.id]: [b.start, mid] } };
  return [
    { name: `${b.id}: one place for all books (before 2026-11-12)`, save: { position: { book: b.id, scene: mid }, ...visited }, book: b.id, want: mid },
    { name: `${b.id}: a book left behind, only scenes reached`, save: { position: { book: "elsewhere", scene: "x" }, ...visited }, book: b.id, want: mid },
    { name: `${b.id}: a place for each book`, save: { places: { [b.id]: mid }, ...visited }, book: b.id, want: mid },
    { name: `${b.id}: a scene that is gone goes to the latest still there`, save: { places: { [b.id]: "no-such-scene" }, ...visited }, book: b.id, want: mid, gone: true },
  ];
});

let bad = 0;
const fail = (m) => { bad++; console.log(`  FAIL ${m}`); };
const live = (b, id) => !!b.scenes[id] || !!(b.renamed?.[id] && b.scenes[b.renamed[id]]);

console.log("Saves in older shapes:");
for (const s of shapes) {
  const b = books.find((x) => x.id === s.book);
  const got = resumeAt({ ...newProfile(), ...s.save }, b);
  if (got !== s.want) fail(`${s.name}: lands at ${got}, wanted ${s.want}`); else console.log(`  ok   ${s.name}`);
}

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) { console.log("\nNo BLOB_READ_WRITE_TOKEN: cloud saves not checked (run from app/ with --env-file=.env.local)."); process.exit(bad ? 1 : 0); }
const blobs = [];
for (let cursor; ;) {
  const page = await list({ token, prefix: "saves/", cursor, limit: 1000 });
  blobs.push(...page.blobs);
  if (!page.hasMore) break;
  cursor = page.cursor;
}
// Her own save lives on her phone; the play log (api/playlog) says which scenes it can hold: every scene played lately,
// and her latest in each book, must still open.
const logs = [];
for (let cursor; ;) {
  const page = await list({ token, prefix: "playlog/", cursor, limit: 1000 });
  logs.push(...page.blobs);
  if (!page.hasMore) break;
  cursor = page.cursor;
}
const recent = logs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt)).slice(0, 60);
const played = new Map(); // book -> scene -> last time
for (const blob of recent) {
  try {
    const j = await (await fetch(blob.url, { cache: "no-store" })).json();
    const m = played.get(j.book) ?? new Map();
    for (const e of j.entries ?? []) if (e.scene) m.set(e.scene, Math.max(m.get(e.scene) ?? 0, e.t));
    played.set(j.book, m);
  } catch { /* one part unreadable: the others still count */ }
}
console.log(`\nScenes in her recent play (${recent.length} parts of the play log):`);
for (const [id, m] of played) {
  const b = books.find((x) => x.id === id);
  if (!b) { console.log(`  note ${id}: not a book here`); continue; }
  const gone = [...m.keys()].filter((s) => !live(b, s));
  const latest = [...m.entries()].sort((x, y) => y[1] - x[1])[0]?.[0];
  if (latest && !live(b, latest)) fail(`${id}: her latest scene ${latest} is gone. Add it to the book's "renamed".`);
  else if (gone.length) console.log(`  note ${id}: played scenes no longer in the book: ${gone.join(", ")}`);
  console.log(`  ok   ${id}: ${m.size} scenes played, latest ${latest} opens`);
}

console.log(`\nCloud saves: ${blobs.length}`);
for (const blob of blobs) {
  const code = blob.pathname.replace(/^saves\/|\.json$/g, "").slice(0, 3) + "…";
  let p;
  try { p = { ...newProfile(), ...(await (await fetch(blob.url, { cache: "no-store" })).json()) }; } catch { fail(`${code}: cannot be read`); continue; }
  const out = [];
  for (const b of books) {
    const at = placeIn(p, b.id), reached = visitedIn(p, b.id);
    if (!at && !reached.length) continue;
    const to = resumeAt(p, b);
    if (at && !live(b, at)) fail(`${code} ${b.id}: her place ${at} is gone; she would be put at ${to}. Add it to the book's "renamed".`);
    const lost = reached.filter((id) => !live(b, id));
    if (lost.length) console.log(`  note ${code} ${b.id}: scenes reached that are gone (chapters list): ${lost.join(", ")}`);
    out.push(`${b.id} ${to}`);
  }
  console.log(`  ok   ${code} ${out.join(" · ") || "(nothing played)"}`);
}
console.log(bad ? `\n${bad} problem(s): fix before deploying.` : "\nEvery save opens in the right place.");
process.exit(bad ? 1 : 0);
