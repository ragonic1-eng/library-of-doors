#!/usr/bin/env node
// One clip from one still, through the gateway's video route (the same model and route as nw-clips.mjs, ¥0.6 a second).
//   node scripts/clip-from-still.mjs <still.jpg|png> <out.mp4> "<what moves>" [--seconds 5]
// The task id is kept beside the output (<out>.task.json), so a rerun after a dropped connection polls instead of paying again.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
for (const f of [join(ROOT, "app", ".env.local"), join(ROOT, ".env")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
const KEY = process.env.INFISTAR_API_KEY ?? "";
const MODEL = process.env.MODEL_VIDEO_NW ?? "wan2.7-i2v";
const H = () => ({ Authorization: `Bearer ${KEY}` });
const argv = process.argv.slice(2);
const [still, out, motion] = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--seconds");
const secs = argv.includes("--seconds") ? Number(argv[argv.indexOf("--seconds") + 1]) : 5;
if (!still || !out || !motion) { console.error('usage: clip-from-still.mjs <still> <out.mp4> "<what moves>" [--seconds 5]'); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ledger = `${resolve(out)}.task.json`;

let task = existsSync(ledger) ? JSON.parse(readFileSync(ledger, "utf8")).task : null;
if (!task) {
  const fd = new FormData();
  fd.append("model", MODEL); fd.append("seconds", String(secs)); fd.append("size", "1280x720");
  fd.append("prompt", `${motion} Keep the set, the light and every object exactly as in the first frame. Locked-off camera, no zoom, no cut.`);
  fd.append("input_reference", new Blob([readFileSync(resolve(still))], { type: still.endsWith(".png") ? "image/png" : "image/jpeg" }), still.endsWith(".png") ? "still.png" : "still.jpg");
  const r = await fetch(`${BASE}/videos`, { method: "POST", headers: H(), body: fd, signal: AbortSignal.timeout(120000) });
  const t = await r.text();
  if (!r.ok) { console.error(`refused: HTTP ${r.status} ${t.slice(0, 200)}`); process.exit(1); }
  task = JSON.parse(t).id; writeFileSync(ledger, JSON.stringify({ task, at: new Date().toISOString(), still, motion }, null, 2));
  console.log(`▶ submitted (${secs}s, about ¥${(secs * 0.6).toFixed(1)})`);
}
for (let i = 0; ; i++) {
  if (i > 90) { console.log("still running after 15 minutes; run again to resume"); process.exit(2); }
  let j; try { j = await (await fetch(`${BASE}/videos/${task}`, { headers: H(), signal: AbortSignal.timeout(60000) })).json(); } catch { await sleep(10000); continue; }
  if (j.status === "completed") {
    const res = j.metadata?.url ? await fetch(j.metadata.url, { signal: AbortSignal.timeout(180000) }) : await fetch(`${BASE}/videos/${task}/content`, { headers: H(), signal: AbortSignal.timeout(180000) });
    if (!res.ok) { console.error(`download HTTP ${res.status}`); process.exit(1); }
    writeFileSync(resolve(out), Buffer.from(await res.arrayBuffer()));
    console.log(`✓ ${out}`); break;
  }
  if (j.status === "failed") { writeFileSync(ledger, "{}"); console.error(`failed: ${JSON.stringify(j.error ?? j).slice(0, 200)}`); process.exit(1); }
  await sleep(10000);
}
