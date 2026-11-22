#!/usr/bin/env node
// Read back what was played (owner, 2026-11-22: "I want to keep my chat if not I can't trouble shoot the game").
// Her phone sends every line shown and typed to the game's store (api/playlog, lib/state/playlog.ts); this prints it.
//
//   node scripts/play-log.mjs                 the newest game (the phone that played last, that day), in order
//   node scripts/play-log.mjs --list          the days and phones on record, newest first
//   node scripts/play-log.mjs --day 2026-11-22 [--phone abc123]
//   node scripts/play-log.mjs --out file.txt  write it to a file instead of the screen
//
// Needs BLOB_READ_WRITE_TOKEN (the project root's .env.local, the same one `npm run upload` uses).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { list } from "@vercel/blob";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
for (const f of [join(APP, "..", ".env.local"), join(APP, ".env.local")]) {
  if (!existsSync(f)) continue;
  for (const l of readFileSync(f, "utf8").split(/\r?\n/)) { const m = l.match(/^(BLOB_READ_WRITE_TOKEN)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, ""); }
}
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error("BLOB_READ_WRITE_TOKEN missing. Run `vercel env pull .env.local` in the project root."); process.exit(1); }

const args = process.argv.slice(2), arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const blobs = [];
let cursor;
do { const r = await list({ prefix: `playlog/${arg("--day") ?? ""}`, cursor, limit: 1000 }); blobs.push(...r.blobs); cursor = r.cursor; } while (cursor);
// playlog/<day>/<phone>/<time>-<random>.json
const parts = (b) => { const [, day, phone] = b.pathname.split("/"); return { day, phone }; };
const games = new Map();
for (const b of blobs) { const { day, phone } = parts(b), k = `${day} ${phone}`; if (!games.has(k)) games.set(k, []); games.get(k).push(b); }
const newest = [...games.entries()].map(([k, bs]) => [k, bs, Math.max(...bs.map((b) => +new Date(b.uploadedAt)))]).sort((a, b) => b[2] - a[2]);
if (!newest.length) { console.log("No play on record yet."); process.exit(0); }
if (args.includes("--list")) { for (const [k, bs, at] of newest) console.log(`${k}   ${bs.length} part(s), last ${new Date(at).toISOString()}`); process.exit(0); }

const want = arg("--phone");
const [key, mine] = (want ? newest.find(([k]) => k.endsWith(` ${want}`)) : newest[0]) ?? [];
if (!mine) { console.error("No play on record for that phone."); process.exit(1); }
const entries = [];
for (const b of mine) { const j = await (await fetch(b.url, { cache: "no-store" })).json(); entries.push(...(j.entries ?? []).map((e) => ({ ...e, book: j.book }))); }
entries.sort((a, b) => a.t - b.t);
const out = [`Play on record: ${key} (${entries.length} lines)`];
let scene = "";
for (const e of entries) {
  if (e.scene !== scene) { scene = e.scene; out.push(`\n=== ${e.book} ${scene} ===`); }
  out.push(`${new Date(e.t).toISOString().slice(11, 19)}  ${e.who === "You" ? "YOU" : e.who}: ${e.text}`);
}
if (arg("--out")) { writeFileSync(arg("--out"), out.join("\n") + "\n"); console.log(`${entries.length} lines written to ${arg("--out")}`); } else console.log(out.join("\n"));
