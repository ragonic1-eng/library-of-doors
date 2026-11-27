// Scores the game's reader (its real prompt, read out of understand.ts) on her real lines, model by model, as the game
// would race them (an adult line to Haiku and Qwen, others to gpt-4.1-mini and Haiku). Key from the env, never printed.
//   node --env-file=.env.local scripts/check-reader.mjs [--models a,b] [--only 3,7] [--out file.txt]
// Owner, 2026-11-27: "the ai must be able to read what the user want to do ... keep training". Run before changing the
// reader; 35 of 50 were right before it was taught, 47 after.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { GOLD } from "./reader-gold.mjs";
const APP = fileURLToPath(new URL("..", import.meta.url));
const { ADULT_LINE } = await import(pathToFileURL(`${APP}/src/lib/story/limits.ts`).href);
const src = readFileSync(`${APP}/src/lib/server/understand.ts`, "utf8");
const grab = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error("prompt not found: " + a); return src.slice(i + a.length, j); };
const sysT = new Function("ctx", "t", "return `" + grab("const system = `", "`;\n  const user") + "`");
const userT = new Function("ctx", "t", "return `" + grab("const user = `", "`;\n  const got") + "`");
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
const off = (m) => (m.startsWith("claude-") ? { reasoning_effort: "none" } : m.startsWith("glm-") ? { thinking: { type: "disabled" } } : m.startsWith("qwen") ? { enable_thinking: false } : {});
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const READER = (arg("--models") ?? src.match(/const READER = list\(process\.env\.MODEL_READER, "([^"]+)"\)/)[1]).split(","); // the game's own list
const FILTERED = /^(?:gpt|o\d)/;
const order = (t) => ADULT_LINE.test(t) ? [...new Set(["claude-haiku-5-5", ...READER.filter((m) => !FILTERED.test(m)), "glm-5.3-flash", ...READER.filter((m) => FILTERED.test(m))])] : READER;
const only = arg("--only")?.split(",").map(Number);
const cards = Object.values(JSON.parse(readFileSync(`${APP}/src/content/characters/coraline.json`, "utf8")));
const byName = new Map(cards.filter((c) => c?.name).map((c) => [c.name, c]));
const whoIs = (c, key) => !c ? key : c.look ? `${c.name} (${c.look.split(/ with |[;.]/)[0].slice(0, 90).trim()})` : c.name;
const json = (t) => { try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return null; } };

async function read(model, g) {
  const t = g.line, ctx = { name: "Aurie", people: g.people.map((n) => whoIs(byName.get(n), n)), last: g.last, before: g.before };
  const T0 = Date.now();
  try {
    const res = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, ...off(model), max_tokens: 260, temperature: 0, messages: [{ role: "system", content: sysT(ctx, t) }, { role: "user", content: userT(ctx, t) }] }), signal: AbortSignal.timeout(20_000) });
    const j = await res.json(), c = j.choices?.[0];
    return { ms: Date.now() - T0, m: c?.finish_reason === "length" ? null : json(c?.message?.content ?? ""), err: res.ok ? "" : `${res.status}` };
  } catch (e) { return { ms: Date.now() - T0, m: null, err: e.message.slice(0, 40) }; }
}
function score(g, m) {
  if (!m || typeof m.wants !== "string") return ["no reading"];
  const f = [];
  if (g.to && !g.to.test(m.to ?? "")) f.push(`to "${m.to}"`);
  if (!g.wants.test(m.wants)) f.push(`wants`);
  if (g.bad && g.bad.test(m.wants)) f.push(`softened`);
  if (g.does && !g.does.test(`${m.does} ${m.wants}`)) f.push(`does`);
  if (typeof g.see === "boolean" && m.see !== g.see) f.push(`see ${m.see}`);
  return f;
}
const rows = [], tally = {};
await Promise.all(GOLD.map(async (g, i) => {
  if (only && !only.includes(i)) return;
  const two = order(g.line).slice(0, 2);
  const got = await Promise.all(two.map((m) => read(m, g)));
  got.forEach((r, k) => {
    const f = score(g, r.m), model = two[k];
    tally[model] ??= { n: 0, ok: 0, ms: [] }; tally[model].n++; if (!f.length) tally[model].ok++; tally[model].ms.push(r.ms);
    rows.push({ i, model, ok: !f.length, f, ms: r.ms, err: r.err, line: g.line, m: r.m });
  });
}));
rows.sort((a, b) => a.i - b.i || a.model.localeCompare(b.model));
const out = [];
for (const r of rows) out.push(`${String(r.i).padStart(2)} ${r.ok ? "ok  " : "MISS"} ${r.model.padEnd(18)} ${(r.ms / 1000).toFixed(1)}s ${r.err} ${r.f.join(", ")}\n     her: ${r.line.slice(0, 110)}\n     read: ${r.m ? `to ${r.m.to} | wants ${r.m.wants} | does ${r.m.does} | tone ${r.m.tone} | see ${r.m.see}` : "-"}`);
out.push("");
for (const [m, t] of Object.entries(tally)) { const s = t.ms.sort((a, b) => a - b); out.push(`${m.padEnd(18)} ${t.ok}/${t.n} right, median ${(s[s.length >> 1] / 1000).toFixed(1)} s, slowest ${(s.at(-1) / 1000).toFixed(1)} s`); }
// The game's outcome: the first of the two to answer usably wins the race.
const byLine = new Map(); for (const r of rows) { if (!byLine.has(r.i)) byLine.set(r.i, []); byLine.get(r.i).push(r); }
let raceOk = 0; for (const rs of byLine.values()) { const w = rs.filter((r) => r.m).sort((a, b) => a.ms - b.ms)[0]; if (w?.ok) raceOk++; }
out.push(`race winner right: ${raceOk}/${byLine.size}`);
const file = arg("--out") ?? `${APP}/../audit/reader-check-latest.txt`;
writeFileSync(file, out.join("\n"));
console.log(out.slice(-6).join("\n"));
