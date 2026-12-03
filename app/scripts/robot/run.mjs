#!/usr/bin/env node
// THE ROBOT PLAYER (owner, 2026-11-29: "Build our own", after studying storytold/craft-anything). It plays the game's
// main paths the same way every time, at phone sideways and phone upright, and at every screenshot checks:
//   - no words drawn over other words (the overlay family: 12 bugs, 6 came back; audit/bug-register.md)
//   - no error on the page
//   - how much the screen changed from its approved picture (audit/robot/baseline)
// The AI answers come from a STAND-IN: a walk is recorded once against the live game (--record: real answers, saved in
// app/robot/standins/<walk>.json), then replayed for free, the same each time. Pictures are never drawn by the robot.
//
//   node scripts/robot/run.mjs                    every walk in app/robot/walks, replayed from its stand-in
//   node scripts/robot/run.mjs fog --record       play the walk live once and save its answers (costs a few cents)
//   node scripts/robot/run.mjs --approve          take this run's screenshots as the approved ones
//   ROBOT_SITE=http://localhost:3001 node ...      against the local game instead of the live one
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { openBrowser, evaluate, tap, sleep } from "./chrome.mjs";
import { OVERLAP } from "./checks.mjs";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ROOT = join(APP, "..");
const WALKS = join(APP, "robot", "walks"), STANDINS = join(APP, "robot", "standins");
const OUT = join(ROOT, "audit", "robot", "latest"), BASE = join(ROOT, "audit", "robot", "baseline");
const SITE = (process.env.ROBOT_SITE ?? "https://library-of-doors.vercel.app").replace(/\/$/, "");
const args = process.argv.slice(2), record = args.includes("--record"), approve = args.includes("--approve");
const only = args.filter((a) => !a.startsWith("--"));
const SIZES = [["sideways", 844, 390], ["upright", 390, 844]];

async function changed(png, basePath) {
  if (!existsSync(basePath)) return null;
  const [a, b] = await Promise.all([sharp(png).resize(211, 98, { fit: "fill" }).raw().toBuffer(), sharp(basePath).resize(211, 98, { fit: "fill" }).raw().toBuffer()]);
  let diff = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) diff++;
  return Math.round((diff / (a.length / 3)) * 100);
}

async function walk(spec, [size, width, height]) {
  const b = await openBrowser({ width, height });
  const problems = [], shots = [], errors = [];
  const standin = join(STANDINS, `${spec.name}.json`);
  const tape = record ? {} : existsSync(standin) ? JSON.parse(readFileSync(standin, "utf8")) : {};
  const played = {};
  b.on("Runtime.exceptionThrown", (e) => errors.push((e.exceptionDetails?.exception?.description ?? "error").split("\n").slice(0, 3).map((l) => l.trim()).join(" | ")));
  await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }, ...(record ? [{ urlPattern: "*/api/*", requestStage: "Response" }] : [])] });
  // Each answer is kept under what was asked (the kind of request and her line), not only its order: a talk asks for
  // replies written ahead as well as the live one, and in order alone a ready-made answer was handed to the live line.
  const keyOf = (path, post) => { let j = {}; try { j = JSON.parse(post ?? "{}"); } catch { /* not JSON */ } return [path, j.mode, j.prefetch ? "ahead" : "", j.playerLine ?? j.draft ?? j.text ?? "", j.character ?? "", j.sceneId ?? ""].join("|").slice(0, 300); };
  const asked = new Map(); // requestId -> key, between the request and its response
  b.on("Fetch.requestPaused", async (e) => {
    const path = new URL(e.request.url).pathname;
    if (e.responseStatusCode === undefined) asked.set(e.requestId, keyOf(path, e.request.postData));
    const key = asked.get(e.requestId) ?? path;
    // Her play log is hers: the robot's games are never written into it (2026-12-02: sixteen robot "phones" sat in it).
    if (/\/api\/playlog/.test(path)) return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from("{}").toString("base64") });
    const pass = /\/api\/version/.test(path);
    // Pictures are never drawn by the robot (owner's Venice allowance); their answer is "no picture".
    if (/\/api\/picture/.test(path)) return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 502, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from('{"error":"robot"}').toString("base64") });
    if (record) {
      if (e.responseStatusCode === undefined) return b.send("Fetch.continueRequest", { requestId: e.requestId });
      if (!pass) { try { const body = await b.send("Fetch.getResponseBody", { requestId: e.requestId }); (tape[key] ??= []).push({ status: e.responseStatusCode, type: e.responseHeaders?.find((h) => /content-type/i.test(h.name))?.value ?? "application/json", body: body.base64Encoded ? body.body : Buffer.from(body.body).toString("base64") }); } catch { /* streamed and gone */ } }
      return b.send("Fetch.continueResponse", { requestId: e.requestId }).catch(() => b.send("Fetch.continueRequest", { requestId: e.requestId }));
    }
    if (pass) return b.send("Fetch.continueRequest", { requestId: e.requestId });
    const list = tape[key] ?? tape[path], n = played[key] = (played[key] ?? 0) + 1, got = list?.[Math.min(n, list.length) - 1];
    if (!got) return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 503, body: Buffer.from('{"error":"no stand-in"}').toString("base64") });
    return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: got.status, responseHeaders: [{ name: "Content-Type", value: got.type }], body: got.body });
  });
  try {
    // the page must be the game's, loaded, before its save can be written (a local build compiles slowly)
    const ready = async () => { for (let i = 0; i < 120; i++) { try { if (await evaluate(b.send, `document.readyState === "complete" && location.origin === ${JSON.stringify(new URL(SITE).origin)}`)) return; } catch { /* still loading */ } await sleep(500); } throw new Error("the game did not load"); };
    await b.send("Page.navigate", { url: SITE }); await ready();
    const save = { name: "Aurie", traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 }, relics: [], completed: [], flags: {}, vars: {}, memory: [], relations: {}, echoes: [], position: spec.scene ? { book: spec.book, scene: spec.scene } : null, places: spec.scene ? { [spec.book]: spec.scene } : {} };
    await evaluate(b.send, `localStorage.setItem("library-of-doors.profile.v1", ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem("lod.dedication", "1"); true`);
    await b.send("Page.navigate", { url: spec.book ? `${SITE}/play/${spec.book}` : SITE }); await sleep(spec.settle ?? 4000);
    // Upright, "Turn your phone sideways" can come after the step that would dismiss it (2026-12-02: the cellar and the
    // cat walks stood behind it): it is dismissed whenever it is up, as she would.
    const upright = async () => { try { if (height > width && (await evaluate(b.send, `document.body.innerText.includes("Carry on upright anyway")`))) { await tap(b.send, { text: "Carry on upright anyway" }); await sleep(1000); } } catch { /* page changing */ } };
    for (const [i, s] of spec.steps.entries()) {
      const where = `step ${i + 1}`;
      await upright();
      if (s.tap) { if (!(await tap(b.send, typeof s.tap === "string" ? { text: s.tap } : s.tap)) && !s.optional) problems.push(`${where}: nothing to tap for ${JSON.stringify(s.tap)}`); await sleep(s.after ?? 800); }
      else if (s.wait) await sleep(s.wait);
      else if (s.waitFor) { const t0 = Date.now(); let seen = false; while (Date.now() - t0 < (s.within ?? 60_000)) { await upright(); if ((await evaluate(b.send, "document.body.innerText")).toLowerCase().includes(s.waitFor.toLowerCase())) { seen = true; break; } await sleep(500); } if (!seen && !s.optional) problems.push(`${where}: "${s.waitFor}" never appeared`); }
      else if (s.fill) { await tap(b.send, { selector: s.fill.selector ?? "textarea, input[type=text], input:not([type])" }); await b.send("Input.insertText", { text: s.fill.text }); await sleep(300); }
      else if (s.press) { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: s.press, code: s.press, windowsVirtualKeyCode: s.press === "Enter" ? 13 : 0 }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: s.press, code: s.press }); await sleep(500); }
      else if (s.shot) {
        const png = Buffer.from((await b.send("Page.captureScreenshot", { format: "png" })).data, "base64");
        const dir = join(OUT, spec.name, size); mkdirSync(dir, { recursive: true });
        const file = join(dir, `${s.shot}.png`); writeFileSync(file, png);
        const over = await evaluate(b.send, OVERLAP);
        for (const o of over) problems.push(`${s.shot}: words over words: ${o}`);
        const pct = await changed(png, join(BASE, spec.name, size, `${s.shot}.png`));
        shots.push({ shot: s.shot, changed: pct });
        if (approve) { mkdirSync(join(BASE, spec.name, size), { recursive: true }); copyFileSync(file, join(BASE, spec.name, size, `${s.shot}.png`)); }
      }
    }
  } catch (e) { problems.push(`stopped: ${e.message}`); }
  finally { await b.close(); }
  if (record) { mkdirSync(STANDINS, { recursive: true }); writeFileSync(standin, JSON.stringify(tape)); }
  for (const e of [...new Set(errors)]) problems.push(`page error: ${e}`);
  return { walk: spec.name, size, problems, shots };
}

const specs = readdirSync(WALKS).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(WALKS, f), "utf8"))).filter((s) => !only.length || only.includes(s.name));
const results = [];
for (const spec of specs) for (const size of record ? [SIZES[0]] : SIZES) {
  const r = await walk(spec, size); results.push(r);
  console.log(`${r.problems.length ? "✗" : "✓"} ${r.walk} (${r.size})${r.shots.length ? "  changed from approved: " + r.shots.map((s) => `${s.shot} ${s.changed === null ? "new" : s.changed + "%"}`).join(", ") : ""}`);
  for (const p of r.problems) console.log(`    ${p}`);
}
mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, "report.json"), JSON.stringify({ at: new Date().toISOString(), site: SITE, record, results }, null, 1));
const failed = results.filter((r) => r.problems.length).length;
console.log(failed ? `\nRobot: ${failed} walk(s) with problems (screenshots in audit/robot/latest).` : `\nRobot: every walk clean${record ? " (stand-ins recorded)" : ""}.`);
process.exit(failed ? 1 : 0);
