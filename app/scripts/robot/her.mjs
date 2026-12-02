#!/usr/bin/env node
// THE HER-PLAYER (owner, 2026-12-02: "simulate as my wife playing this game. How will one human react ... find bug").
// A persona player, the method of persona playtesting research (MIMIC, arXiv 2510.01635; "Beyond Playtesting",
// arXiv 2512.02358: agents calibrated on real players' logs): a small AI is given HER OWN typed lines from the play log
// as its voice, plays the LIVE game in a phone-sized Chrome, and at every step says in one sentence what she is
// thinking, whether the game did what she asked (a "frustration episode" is when it did not), and whether she would
// put the phone down. Afterwards it looks back over the whole game as her (retrospective think-aloud).
// Measured as well, not guessed: how long each answer took, notes on screen, words covered, page errors, lines that
// came twice. Her play log is never written to; pictures are drawn for real but at most PICTURES a game.
//
//   node --env-file=.env.local scripts/robot/her.mjs <book> <scene> [--steps 24] [--lines file] [--upright]
// Writes audit/robot/her/<book>-<scene>-<time>/ (screens, steps.json, report.md).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openBrowser, evaluate, tap, sleep } from "./chrome.mjs";
import { OVERLAP } from "./checks.mjs";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ROOT = join(APP, "..");
const args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [book = "coraline", scene = "1.4"] = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const STEPS = Number(arg("--steps", 24)), PICTURES = Number(arg("--pictures", 5));
const SITE = (process.env.ROBOT_SITE ?? "https://library-of-doors.vercel.app").replace(/\/$/, "");
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
const MODEL = arg("--model", "claude-haiku-5-5");
const linesFile = arg("--lines");
const HER = linesFile && existsSync(linesFile) ? readFileSync(linesFile, "utf8").trim() : "";
if (!KEY) throw new Error("no gateway key (run with --env-file=.env.local)");
if (!HER) throw new Error("give her own lines with --lines <file> (from scripts/play-log.mjs)");

const [W, H] = args.includes("--upright") ? [390, 844] : [844, 390];
const run = `${book}-${scene}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "")}`;
const OUT = join(ROOT, "audit", "robot", "her", run); mkdirSync(OUT, { recursive: true });

const json = (t) => { try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return null; } };
async function ask(system, user, max = 400) {
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODEL, reasoning_effort: "none", max_tokens: max, messages: [{ role: "system", content: system }, { role: "user", content: user }] }), signal: AbortSignal.timeout(40_000) });
      const j = await res.json(); const m = json(j.choices?.[0]?.message?.content ?? ""); if (m) return m;
    } catch { /* once more */ }
  }
  return null;
}

const PERSONA = `You are simulating ONE real person playing a phone game, so the makers can see the game through her eyes. She is an adult woman playing "The Library of Doors", an interactive video novel her husband made for her: filmed scenes, story choices, and stretches where she types what she does or says and AI characters answer, with AI pictures. She holds the phone sideways.
Her own typed lines from earlier games are below: they ARE her voice. Copy her habits exactly: length (usually 4-15 words), her typos and shorthand ("u", "remb", missing capitals), *actions in stars* sometimes, magic spells that change the world ("Blinkblinkalakazam..."), teasing and flirting with adult characters, mischief, sudden wishes, playing along with the story. She is impatient with slow or stiff answers, likes being taken up on what she says, dislikes being refused, lectured or asked questions back, and loves when her magic works. All characters she flirts with are adults; she is never sexual with children or family.
Her lines from earlier games ([book scene] line):
${HER}`;

const STATE = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); if (r.width < 3 || r.height < 3 || s.visibility === "hidden" || s.display === "none") return false; for (let o = e; o; o = o.parentElement) if (+getComputedStyle(o).opacity < 0.15) return false; return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const field = [...document.querySelectorAll("textarea, input[type=text], input:not([type])")].find((e) => vis(e) && !e.disabled);
  const buttons = [...document.querySelectorAll("button, [role=button]")].filter(vis).map((e) => (e.innerText || e.getAttribute("aria-label") || e.title || "").replace(/\\s+/g, " ").trim()).filter((t) => t && t.length < 120);
  return { text: document.body.innerText.replace(/[ \\t]+/g, " ").split("\\n").map((l) => l.trim()).filter((l) => l.length > 1), field: !!field, placeholder: field?.placeholder ?? "", buttons: [...new Set(buttons)] };
})()`;

const b = await openBrowser({ width: W, height: H });
const errors = [], pictures = [], events = [];
let picturesAsked = 0;
b.on("Runtime.exceptionThrown", (e) => errors.push((e.exceptionDetails?.exception?.description ?? "error").split("\n").slice(0, 3).map((l) => l.trim()).join(" | ")));
await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*", requestStage: "Request" }] });
const sent = new Map();
b.on("Fetch.requestPaused", (e) => {
  const path = new URL(e.request.url).pathname;
  if (/\/api\/playlog/.test(path)) return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from("{}").toString("base64") });
  if (/\/api\/picture/.test(path)) {
    if (++picturesAsked > PICTURES) { pictures.push({ at: Date.now(), held: true }); return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 502, responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: Buffer.from('{"error":"robot: picture limit for this test"}').toString("base64") }); }
    pictures.push({ at: Date.now() });
  }
  // a paused request has its own id; the network events name it by networkId (2026-12-02: the slow list was always empty)
  sent.set(e.networkId ?? e.requestId, { path, t: Date.now() });
  return b.send("Fetch.continueRequest", { requestId: e.requestId });
});
await b.send("Network.enable");
const slow = [];
b.on("Network.loadingFinished", (e) => { const s = sent.get(e.requestId); if (s) { const ms = Date.now() - s.t; if (ms > 12_000) slow.push({ path: s.path, ms }); sent.delete(e.requestId); } });
b.on("Network.responseReceived", (e) => { const s = sent.get(e.requestId); if (s && e.response.status >= 400) events.push({ kind: "server answer", path: s.path, status: e.response.status }); });

const steps = [], seen = new Set(), shown = [];
let quitAt = null;
const looked = async () => {
  const st = await evaluate(b.send, STATE);
  const fresh = st.text.filter((l) => !seen.has(l)); fresh.forEach((l) => seen.add(l)); shown.push(...fresh);
  return { ...st, fresh };
};
const shot = async (n) => { const png = Buffer.from((await b.send("Page.captureScreenshot", { format: "jpeg", quality: 60 })).data, "base64"); writeFileSync(join(OUT, `${String(n).padStart(2, "0")}.jpg`), png); };
const NOTE = /try again|would not come|will not draw|will not write|lost its thread|not answering|allowance|offline|went wrong|could not|isn't working|is not working/i;

try {
  const ready = async () => { for (let i = 0; i < 120; i++) { try { if (await evaluate(b.send, `document.readyState === "complete" && location.origin === ${JSON.stringify(new URL(SITE).origin)}`)) return; } catch { /* loading */ } await sleep(500); } throw new Error("the game did not load"); };
  await b.send("Page.navigate", { url: SITE }); await ready();
  const save = { name: "Aurie", traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 }, relics: [], completed: [], flags: {}, vars: {}, memory: [], relations: {}, echoes: [], position: { book, scene }, places: { [book]: scene } };
  await evaluate(b.send, `localStorage.setItem("library-of-doors.profile.v1", ${JSON.stringify(JSON.stringify(save))}); localStorage.setItem("lod.dedication", "1"); true`);
  await b.send("Page.navigate", { url: `${SITE}/play/${book}` }); await sleep(6000);
  let st = await looked();
  for (let n = 1; n <= STEPS; n++) {
    await shot(n);
    const covered = await evaluate(b.send, OVERLAP).catch(() => []);
    const notes = st.fresh.filter((l) => NOTE.test(l));
    const chrome = /^(⋯|…|menu|settings|eye|hide|sound|mute|full ?screen|back|skip|recent lines|close|×|x)$/i;
    const options = st.buttons.filter((t) => !chrome.test(t));
    const decision = await ask(PERSONA, `What is on her phone screen now (new since last look first):
NEW: ${st.fresh.slice(-25).join(" / ") || "(nothing new)"}
ALL VISIBLE: ${st.text.slice(-30).join(" / ")}
Buttons she can tap: ${options.map((o) => `"${o}"`).join(", ") || "(none)"}
${st.field ? `A text box is open (placeholder "${st.placeholder}").` : "No text box is open."}
Her last move: ${steps.at(-1) ? `${steps.at(-1).act} "${steps.at(-1).text ?? ""}"` : "(she just opened the game)"}

Reply with JSON only:
{"act":"type"|"tap"|"advance","text":"her exact typed line, or the exact button label to tap","think":"what she is thinking, first person, one short honest sentence, the way she would say it","did_what_i_asked":"yes"|"partly"|"no"|"n/a","confused":true|false,"mood":0-5,"would_put_phone_down":true|false}
"advance" = tap the screen to move the story on when nothing needs choosing. Type only when a text box is open.`);
    if (!decision) { steps.push({ n, act: "none", think: "(the player model did not answer)" }); await tap(b.send, { selector: "main, body" }); await sleep(3000); st = await looked(); continue; }
    const t0 = Date.now();
    if (decision.act === "type" && st.field && decision.text) {
      await tap(b.send, { selector: "textarea, input[type=text], input:not([type])" });
      await b.send("Input.insertText", { text: decision.text }); await sleep(400);
      const sendBtn = options.find((o) => /^(do it|say|ask|send|go)\b/i.test(o));
      if (!(sendBtn && (await tap(b.send, { text: sendBtn })))) { await b.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await b.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter" }); }
    } else if (decision.act === "tap" && decision.text && options.some((o) => o.toLowerCase().includes(decision.text.toLowerCase().slice(0, 25)))) {
      await tap(b.send, { text: decision.text.slice(0, 40) });
    } else {
      if (decision.act === "type") events.push({ kind: "line not sent", why: `no text box open for "${decision.text}"`, step: n });
      decision.act = "advance";
      for (const type of ["mousePressed", "mouseReleased"]) await b.send("Input.dispatchMouseEvent", { type, x: W / 2, y: H * 0.35, button: "left", clickCount: 1 });
    }
    // wait for the game to answer: new words on screen, settled for 2 s, or 75 s
    let waited = 0, lastLen = -1, still = 0, next;
    while (waited < 75_000) {
      await sleep(1000); waited = Date.now() - t0;
      next = await evaluate(b.send, STATE);
      // a waiting sign is not an answer (2026-12-02: "is thinking" was taken for the reply, and her line looked ignored)
      const fresh = next.text.filter((l) => !seen.has(l) && l !== decision.text && !/is thinking|still coming|about to speak|drawing…|ink is finding|deciding what happens/i.test(l));
      if (next.text.some((l) => /is thinking|still coming|about to speak|ink is finding|deciding what happens/i.test(l))) { still = 0; continue; }
      if (fresh.join("").length > 15) { if (fresh.join("").length === lastLen) { if (++still >= 2) break; } else { still = 0; lastLen = fresh.join("").length; } }
      if (decision.act === "advance" && waited > 6000) break;
    }
    st = await looked();
    const step = { n, act: decision.act, text: decision.text, think: decision.think, did_what_i_asked: decision.did_what_i_asked, confused: decision.confused, mood: decision.mood, quit: decision.would_put_phone_down, answeredIn: Math.round((Date.now() - t0) / 100) / 10, shown: st.fresh, notes: [...notes, ...st.fresh.filter((l) => NOTE.test(l))], covered };
    steps.push(step);
    console.log(`${String(n).padStart(2)} ${decision.act.padEnd(7)} ${(decision.text ?? "").slice(0, 60).padEnd(60)} ${step.answeredIn}s  mood ${decision.mood}${decision.would_put_phone_down ? "  WOULD QUIT" : ""}\n     "${decision.think}"`);
    if (decision.would_put_phone_down && !quitAt) quitAt = n;
  }
  await shot(99);
} catch (e) { events.push({ kind: "stopped", why: e.message }); }
finally { await b.close(); }

// repeated lines: the same sentence shown again later in one game
const counts = {}; for (const l of shown) if (l.length > 30) counts[l] = (counts[l] ?? 0) + 1;
const repeated = Object.entries(counts).filter(([, c]) => c > 1).map(([l, c]) => `${c}x ${l.slice(0, 100)}`);

const looking = await ask(PERSONA, `She has just finished this game. Here is everything she did and saw, step by step:
${steps.map((s) => `${s.n}. ${s.act} "${s.text ?? ""}" -> answered in ${s.answeredIn}s; she saw: ${(s.shown ?? []).slice(0, 8).join(" / ").slice(0, 500)}; she thought: ${s.think}`).join("\n").slice(0, 24000)}

Looking back as her (retrospective think-aloud), reply with JSON only:
{"best":["moments she enjoyed, with the step number"],"annoyed":["what annoyed or bored her, with step numbers, in her words"],"confused":["what she did not understand"],"not_taken_up":["things she typed that the game ignored, refused or got wrong, with step numbers"],"would_tell_husband":"one or two sentences she would say to him about this game tonight","score":0-10}`, 1200);

const report = { at: new Date().toISOString(), site: SITE, book, scene, size: `${W}x${H}`, model: MODEL, steps, quitAt, pictures: { asked: picturesAsked, held: pictures.filter((p) => p.held).length }, slow, events, errors: [...new Set(errors)], repeated, lookingBack: looking };
writeFileSync(join(OUT, "steps.json"), JSON.stringify(report, null, 1));
const frust = steps.filter((s) => s.did_what_i_asked === "no" || s.did_what_i_asked === "partly");
const md = [`# Her-player: ${book} ${scene} (${report.size}, ${report.at.slice(0, 16)})`, "",
  `Steps ${steps.length}; would put the phone down at step ${quitAt ?? "never"}; score ${looking?.score ?? "?"}/10; pictures asked ${picturesAsked} (${report.pictures.held} held by the test limit).`, "",
  "## What she would tell him", looking?.would_tell_husband ?? "(no answer)", "",
  "## Frustration episodes (the game did not do what she asked)", ...frust.map((s) => `- step ${s.n}: "${s.text}" -> ${s.did_what_i_asked}. She: "${s.think}"`), "",
  "## Measured", `- answers over 15 s: ${steps.filter((s) => s.act === "type" && s.answeredIn > 15).map((s) => `step ${s.n} ${s.answeredIn}s`).join(", ") || "none"}`,
  `- requests over 12 s: ${slow.map((s) => `${s.path} ${Math.round(s.ms / 1000)}s`).join(", ") || "none"}`,
  `- notes on screen: ${[...new Set(steps.flatMap((s) => s.notes))].join(" | ") || "none"}`,
  `- covered words/buttons: ${[...new Set(steps.flatMap((s) => s.covered ?? []))].join(" | ") || "none"}`,
  `- page errors: ${report.errors.join(" | ") || "none"}`, `- server errors: ${events.map((e) => e.kind + " " + (e.path ?? "") + " " + (e.status ?? e.why ?? "")).join(" | ") || "none"}`,
  `- lines shown twice: ${repeated.join(" | ") || "none"}`, "",
  "## Looking back", ...["best", "annoyed", "confused", "not_taken_up"].map((k) => `**${k}:** ${(looking?.[k] ?? []).join("; ")}`), "",
  "## Step by step", ...steps.map((s) => `${s.n}. ${s.act} "${s.text ?? ""}" (${s.answeredIn}s, mood ${s.mood}${s.quit ? ", would quit" : ""}) — ${s.think}`)].join("\n");
writeFileSync(join(OUT, "report.md"), md);
console.log(`\nReport: ${join(OUT, "report.md")}`);
