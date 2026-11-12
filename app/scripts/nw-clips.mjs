#!/usr/bin/env node
// Neverwhere videos (Phase 5): scene clips and talking loops from approved first frames, one batch at a time.
//   node scripts/nw-clips.mjs <A|B|...|shot-id ...> [--budget 30] [--dry]
// Reads the shot list; a shot runs only when its first frame is approved (assets/keyframes/neverwhere/<id>/keyframe.png).
// Model: wan2.7-i2v (the ¥15 test, plan §6 decision 3: holds Aurie's face from a good first frame; Kling O1 has no
// image route on this gateway; the gateway ignores end frames, so talking loops are ping-ponged, rule 13 b).
// Every finished clip is checked: Aurie's likeness on sampled frames (tools/face_score.py), the seam of every loop
// (tools/loop_seam.py, under 6). Task ids go in a ledger so a rerun polls instead of paying again; nothing is
// submitted once real spend in this run would pass --budget.
// Published: clips to app/public/clips/neverwhere/<id>.mp4, loops to .../react/<key>-talking.mp4 (then `npm run upload`).
// Another book (2026-11-13, Coraline's fourteen clips): --book <id> reads that book's shot list and first frames
// (assets/keyframes/<book>/<id>/keyframe.png) and keeps its raw clips, ledger and checks in assets/clips/<book>/ and its
// published clips in app/public/clips/<book>/; every rule above holds for it unchanged. Without --book it is Neverwhere,
// exactly as before. Posters are made at upload for every book (tools/web_clips.py).
//   node scripts/nw-clips.mjs --book coraline <A|B|C|D|shot-id ...> [--budget 30] [--dry]
// With --book, --dry lists each clip in full: its state, first frame, seconds, cost and the prompt that would be sent.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, renameSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
for (const f of [join(ROOT, "app", ".env.local"), join(ROOT, ".env")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, ""), ORIGIN = new URL(BASE).origin;
const KEY = process.env.INFISTAR_API_KEY ?? "";
const argv = process.argv.slice(2), dry = argv.includes("--dry");
// The book: Neverwhere unless --book names another. A run that names its book gets the full --dry listing.
const named = argv.includes("--book"), BOOK = named ? argv[argv.indexOf("--book") + 1] : "neverwhere";
const MODEL = (BOOK === "neverwhere" ? undefined : process.env[`MODEL_VIDEO_${BOOK.toUpperCase()}`]) ?? process.env.MODEL_VIDEO_NW ?? "wan2.7-i2v", YUAN_PER_SEC = 0.6, QUOTA_PER_CNY = 500000;
const H = () => ({ Authorization: `Bearer ${KEY}` });
const budget = argv.includes("--budget") ? Number(argv[argv.indexOf("--budget") + 1]) : 30;
const want = argv.filter((a, i) => !a.startsWith("--") && !["--budget", "--approve", "--trim", "--reject", "--book"].includes(argv[i - 1]));

const SHOTS_FILE = join(ROOT, "app", "src", "content", "books", BOOK, "shots.json");
if (!existsSync(SHOTS_FILE)) { console.error(`No shot list for "${BOOK}" (${SHOTS_FILE.replace(ROOT, "").replace(/^[\\/]/, "")}).`); process.exit(1); }
const shots = JSON.parse(readFileSync(SHOTS_FILE, "utf8")).shots;
const KF = (id) => join(ROOT, "assets", "keyframes", BOOK, id, "keyframe.png");
const RAW = join(ROOT, "assets", "clips", BOOK), PUB = join(ROOT, "app", "public", "clips", BOOK);
const LEDGER = join(RAW, "_tasks.json");
const READY = join(RAW, "ready"), STRIPS = join(ROOT, "assets", "review", "clips");
// A dry run of a named book writes nothing at all, not even its folders: check-story starts holding a book's clips
// to their review and restore records as soon as assets/clips/<book>/ exists.
if (!(dry && named)) for (const d of [RAW, join(PUB, "react"), READY, STRIPS]) mkdirSync(d, { recursive: true });
const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : {};
// Write back only the one entry this run changed: a whole-ledger merge from a long run would bring back a task that
// --reject removed meanwhile (2026-10-25: a rejected loop came back as the same old render).
const save = (id) => { const disk = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : {}; if (ledger[id]) disk[id] = ledger[id]; else delete disk[id]; writeFileSync(LEDGER, JSON.stringify(disk, null, 2)); };
// Every clip's checks (restore verdict, likeness, seam), read by check-story: a published Aurie clip with no restore record fails it.
const CHECKS = join(RAW, "_checks.json");
const record = (id, k, v) => { const c = existsSync(CHECKS) ? JSON.parse(readFileSync(CHECKS, "utf8")) : {}; (c[id] ??= {})[k] = v; writeFileSync(CHECKS, JSON.stringify(c, null, 2)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Batches, as generate-images.mjs groups each book's first frames (nw-A to nw-H; cr-A to cr-D).
const BATCH = {
  neverwhere: (s) => "AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(Number(s.split(".")[0]), 23)],
  coraline: (s) => (/^(0\.|L\.)/.test(s) || s === "1.1" || s === "1.2" ? "A" : s.startsWith("1.") ? "B" : ["2.1", "2.2", "2.3", "2.31", "2.32"].includes(s) ? "C" : "D"),
};
const batchOf = BATCH[BOOK] ?? BATCH.neverwhere;
// What is sent with the first frame: the shot's motion, then the guards every clip carries.
// Owner, 2026-10-29 ("she looks like a rubber woman", 4.1): the video model stretches limbs that are pulled or
// caught, so every clip states the anatomy outright; review still checks it.
const promptOf = (sh) => `${sh.motion} Keep every face, costume and the set exactly as in the first frame; people stay at their true sizes. Bodies keep true human proportions in every frame: arms, legs and necks never stretch, lengthen, bend the wrong way or change length; when something pulls, the cloth stretches and tears, never the limb.`;
// Whether her face is meant to be seen (the likeness check runs only then): the same words the picture builder reads.
const faceSeen = (sh) => (sh.cast ?? []).some((c) => c.startsWith("aurie")) && !/from behind|back to (the )?camera|seen from behind|^POV|\bPOV from|faces? (is |are )?hidden|faces? not seen/i.test(sh.keyframe);
const tally = { clips: 0, seconds: 0, waiting: [] };
const rel = (f) => f.replace(ROOT, "").replace(/^[\\/]/, "");

const selected = Object.entries(shots).filter(([id, sh]) => (sh.kind === "clip" || sh.kind === "loop") && !sh.made && !sh.reuse
  && (want.includes(id) || want.includes(batchOf(sh.scene))));
const published = (id, sh) => sh.kind === "loop" ? join(PUB, "react", `${sh.key}-talking.mp4`) : join(PUB, `${id}.mp4`);

async function used() {
  // The gateway sometimes drops a connection: retry a few times rather than crash a run that has tasks in flight.
  let j;
  for (let i = 0; i < 4 && !j; i++) try { j = await (await fetch(`${ORIGIN}/api/usage/token`, { headers: H(), signal: AbortSignal.timeout(30000) })).json(); } catch { await sleep(5000 * (i + 1)); }
  if (typeof j?.data?.total_used !== "number") throw new Error("no usage reading; refusing to spend without the cap");
  return j.data.total_used;
}
const py = (tool, ...a) => { try { return execFileSync("python", ["-I", join(ROOT, "tools", tool), ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop(); } catch { return "could not run"; } };
// Ping-pong with the project's own ffmpeg (tools/venv has imageio-ffmpeg): forward, then backward without repeating the turn frames.
function pingpong(src, dst) {
  execFileSync(join(ROOT, "tools", "venv", "Scripts", "python"), ["-c", `
import subprocess, imageio_ffmpeg, sys
FF = imageio_ffmpeg.get_ffmpeg_exe(); src, dst = sys.argv[1], sys.argv[2]
r = subprocess.run([FF, "-i", src, "-map", "0:v:0", "-c", "copy", "-f", "null", "-"], capture_output=True, text=True)
n = int([l for l in r.stderr.splitlines() if "frame=" in l][-1].split("frame=")[1].split()[0])
g = f"[0:v]split[a][b];[b]reverse,trim=start_frame=1:end_frame={n - 1},setpts=PTS-STARTPTS[r];[a][r]concat=n=2:v=1:a=0[v]"
subprocess.run([FF, "-v", "error", "-y", "-i", src, "-filter_complex", g, "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "21", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dst], check=True)
`, src, dst], { stdio: "inherit" });
}

let baseline;
async function run(id, sh) {
  const raw = join(RAW, `${id}.mp4`), pub = published(id, sh), secs = Math.min(sh.seconds ?? 5, 10);
  if (dry && named) {
    // The full listing (asked for Coraline, 2026-11-13): nothing is sent, nothing is written.
    const have = existsSync(KF(id)), restored = (sh.cast ?? []).some((c) => c.startsWith("aurie"));
    const state = existsSync(pub) ? "already published" : existsSync(join(READY, `${id}.mp4`)) ? `ready, waits for review (--approve ${id})`
      : have ? "would be sent" : "WAITS: its first frame is not approved yet";
    tally.clips++; tally.seconds += secs; if (!have && !existsSync(pub)) tally.waiting.push(id);
    return console.log([`▶ ${id}  (${sh.scene}, batch ${batchOf(sh.scene)})  ${state}`,
      `   first frame: ${rel(KF(id))}${have ? "" : "  (not there yet)"}`,
      `   ${MODEL}, ${secs} s, about ¥${(secs * YUAN_PER_SEC).toFixed(2)}`,
      `   after it: ${restored ? "face restore (Aurie is in it)" : "no face restore (Aurie is not in it)"}; ${faceSeen(sh) ? "likeness check, held back under 0.30" : "no likeness check (her face is not meant to be seen)"}; frame strip and review before it is published`,
      `   prompt: ${promptOf(sh)}`].join("\n"));
  }
  if (existsSync(pub)) return console.log(`✓ ${id} already published`);
  if (existsSync(join(READY, `${id}.mp4`))) return console.log(`… ${id} is ready and waits for review (--approve ${id})`);
  if (!existsSync(KF(id))) return console.log(`… ${id} waits for its approved first frame`);
  if (dry) return console.log(`▶ ${id} ${MODEL} ${secs}s (about ¥${(secs * YUAN_PER_SEC).toFixed(2)})`);
  if (!existsSync(raw)) {
    let task = (existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : {})[id]?.task; // read fresh: a --reject may have run meanwhile
    if (!task) {
      const spent = (await used() - baseline) / QUOTA_PER_CNY;
      if (spent + secs * YUAN_PER_SEC > budget) return console.log(`■ ${id} not sent: ¥${spent.toFixed(2)} spent of ¥${budget}`);
      const fd = new FormData();
      fd.append("model", MODEL); fd.append("seconds", String(secs)); fd.append("size", "1280x720");
      fd.append("prompt", promptOf(sh));
      fd.append("input_reference", new Blob([readFileSync(KF(id))], { type: "image/png" }), "keyframe.png");
      let r; try { r = await fetch(`${BASE}/videos`, { method: "POST", headers: H(), body: fd, signal: AbortSignal.timeout(120000) }); } catch (e) { return console.log(`✗ ${id} not submitted: ${e.message}`); }
      const t = await r.text();
      if (!r.ok) return console.log(`✗ ${id} refused: HTTP ${r.status} ${t.slice(0, 200)}`);
      task = JSON.parse(t).id; ledger[id] = { task, at: new Date().toISOString() }; save(id);
      console.log(`▶ ${id} submitted (${secs}s)`);
    }
    for (let i = 0; ; i++) {
      if (i > 90) return console.log(`… ${id} still running after 15 minutes; run again to resume`);
      let j; try { j = await (await fetch(`${BASE}/videos/${task}`, { headers: H(), signal: AbortSignal.timeout(60000) })).json(); } catch { await sleep(10000); continue; }
      if (j.status === "completed") {
        // Every network call has a time limit: a hung connection becomes a retry on the next run, never a silent stop.
        let res; try { res = j.metadata?.url ? await fetch(j.metadata.url, { signal: AbortSignal.timeout(180000) }) : await fetch(`${BASE}/videos/${task}/content`, { headers: H(), signal: AbortSignal.timeout(180000) }); } catch (e) { return console.log(`✗ ${id}: download failed (${e.message}); run again to collect it`); }
        if (!res.ok) return console.log(`✗ ${id}: download HTTP ${res.status}`);
        writeFileSync(raw, Buffer.from(await res.arrayBuffer())); ledger[id].done = true; save(id); break;
      }
      if (j.status === "failed") { delete ledger[id]; save(id); return console.log(`✗ ${id} failed: ${JSON.stringify(j.error ?? j).slice(0, 200)}`); }
      await sleep(10000);
    }
  }
  // LIKENESS rule 8: every clip with Aurie in it goes through the free FaceFusion restore before any check;
  // the restored copy (assets/clips/<book>/_ff/) is used only when her likeness improved.
  let clip = raw;
  if ((sh.cast ?? []).some((c) => c.startsWith("aurie"))) {
    const verdict = py("face_restore.py", "aurie", raw);
    record(id, "restore", verdict);
    console.log(`   ${id} restore: ${verdict.replace(/^.*?: /, "")}`);
    if (/improved/.test(verdict)) clip = join(RAW, "_ff", `${id}.mp4`);
  }
  // Checks, then publish.
  // The same rule as the picture builder: no face check when her face is not meant to be seen (from behind, POV, hands
  // only); 6.3's clasped hands were held back for "no face" (2026-10-26).
  const aurie = faceSeen(sh);
  if (aurie) {
    const line = py("face_score.py", "aurie", clip), worst = Number(line.match(/worst\s+(-?[\d.]+)/)?.[1]);
    console.log(`   ${id} likeness: ${line.split(/\s{2,}/).slice(0, 3).join("  ")}`);
    // Rule 7: a clip that fails its checks is not published; the beat keeps its still. The owner may still pass it by eye.
    record(id, "likeness", line.split(/\s{2,}/).slice(0, 3).join("  "));
    if (!(worst >= 0.3)) return console.log(`✗ ${id} held back: her face drifts (worst frame ${worst}); kept in ${rel(raw)} for review`);
  }
  // Nothing goes to the game unreviewed (owner, 2026-10-24: a rubber-armed clip reached him): the finished clip waits in
  // ready/ with a frame strip and a camera-cut report; `--approve <id> [--trim <frames>]` publishes it after a look.
  const ready = join(READY, sh.kind === "loop" ? `${id}.mp4` : `${id}.mp4`);
  if (sh.kind === "loop") {
    pingpong(clip, ready);
    const seam = py("loop_seam.py", ready);
    record(id, "seam", seam);
    console.log(`   ${id} loop ${seam}${Number(seam.match(/seam ([\d.]+)/)?.[1]) >= 6 ? "  ✗ seam over 6: not for play" : ""}`);
  } else copyFileSync(clip, ready);
  const cuts = py("clip_strip.py", ready, join(STRIPS, `${id}.jpg`));
  record(id, "cuts", cuts);
  console.log(`… ${id} ready for review: ${rel(join(STRIPS, `${id}.jpg`))} (${cuts})`);
}

// --approve <id> [--trim <frames>]: publish a reviewed clip (optionally only its first frames, before a bad cut).
function approve(id, trim) {
  const sh = shots[id], src = join(READY, `${id}.mp4`);
  if (!sh || !existsSync(src)) { console.error(`${id}: nothing ready to approve`); process.exit(1); }
  const pub = published(id, sh);
  if (trim) execFileSync(join(ROOT, "tools", "venv", "Scripts", "python"), ["-c", `
import subprocess, imageio_ffmpeg, sys
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-i", sys.argv[1], "-vf", f"trim=end_frame={sys.argv[3]},setpts=PTS-STARTPTS", "-an", "-c:v", "libx264", "-crf", "20", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", sys.argv[2]], check=True)
`, src, pub, String(trim)], { stdio: "inherit" });
  else copyFileSync(src, pub);
  record(id, "reviewed", `approved after looking at the frame strip${trim ? `, trimmed to ${trim} frames` : ""}`);
  console.log(`✓ ${id} published ${rel(pub)}`);
}

// --reject <id>: a reviewed clip is wrong; move it aside and forget its task, so the next run renders it again
// (after its motion or first frame has been fixed).
if (argv.includes("--reject")) {
  const id = argv[argv.indexOf("--reject") + 1], gone = join(RAW, "rejected");
  mkdirSync(gone, { recursive: true });
  for (const f of [join(READY, `${id}.mp4`), join(RAW, `${id}.mp4`)]) if (existsSync(f)) renameSync(f, join(gone, `${id}-${Date.now()}.mp4`));
  const all = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : {};
  delete all[id]; writeFileSync(LEDGER, JSON.stringify(all, null, 2));
  record(id, "rejected", "rejected after looking at the frame strip; will render again");
  console.log(`✗ ${id} rejected; the next run renders it again`); process.exit(0);
}
if (argv.includes("--approve")) {
  const id = argv[argv.indexOf("--approve") + 1], trim = argv.includes("--trim") ? Number(argv[argv.indexOf("--trim") + 1]) : 0;
  approve(id, trim); process.exit(0);
}
if (!selected.length) { console.error(`Nothing matches ${want.join(" ")}.`); process.exit(1); }
if (!KEY && !dry) { console.error("No INFISTAR_API_KEY. Nothing sent."); process.exit(1); }
if (!dry) baseline = await used();
console.log(`${dry ? "DRY RUN. " : ""}${selected.length} video shot(s), cap ¥${budget}`);
const queue = [...selected];
await Promise.all([0, 1].map(async () => { while (queue.length) { const [id, sh] = queue.shift(); await run(id, sh); } }));
if (!dry) console.log(`Spent in this run: ¥${((await used() - baseline) / QUOTA_PER_CNY).toFixed(2)} of ¥${budget}`);
if (dry && named) console.log(`\n${tally.clips} clip(s), ${tally.seconds} s, about ¥${(tally.seconds * YUAN_PER_SEC).toFixed(2)} for one take of each${tally.waiting.length ? `; ${tally.waiting.length} wait for an approved first frame: ${tally.waiting.join(", ")}` : "; every first frame is approved"}.`);
