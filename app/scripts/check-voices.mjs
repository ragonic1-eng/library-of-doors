#!/usr/bin/env node
// Which voices can the gateway make right now? (owner, 2026-11-12: "Why is this happening again. The app is not reading
// out AI generated reply." That day gpt-audio-1.5, gpt-audio and the Gemini reader had all lost their channel together.)
// Asks each voice model the game uses for one short line, and lists any other voice-like model the gateway offers, so a
// dead voice is seen here and not first by the player.
//
//   node --env-file=.env.local scripts/check-voices.mjs
//
// Exits 1 when no voice model answers. Never prints the key.
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const KEY = process.env.INFISTAR_API_KEY;
if (!KEY) { console.error("No INFISTAR_API_KEY: run with  node --env-file=.env.local scripts/check-voices.mjs"); process.exit(2); }
const H = { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const why = (t) => (/No available channel/.test(t) ? "no channel at the gateway" : /不在当前供应目录|model_not_found/.test(t) ? "not offered by the gateway" : t.replace(/\s+/g, " ").slice(0, 120));
const LINE = "Read this aloud exactly: You called me, sister.";

const chat = async (model, voice) => {
  const r = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: H, signal: AbortSignal.timeout(40_000), body: JSON.stringify({ model, modalities: ["text", "audio"], audio: { voice, format: "mp3" }, messages: [{ role: "user", content: LINE }] }) });
  const t = await r.text();
  if (!r.ok) return why(t);
  return JSON.parse(t).choices?.[0]?.message?.audio?.data ? true : "answered without sound";
};
const gemini = async (model) => {
  const r = await fetch(`${ORIGIN}/v1beta/models/${model}:generateContent`, { method: "POST", headers: H, signal: AbortSignal.timeout(40_000), body: JSON.stringify({ contents: [{ parts: [{ text: LINE }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } }) });
  const t = await r.text();
  if (!r.ok) return why(t);
  return JSON.parse(t).candidates?.[0]?.content?.parts?.some((p) => p.inlineData?.data) ? true : "answered without sound";
};

const used = [
  ["main voice", process.env.MODEL_TTS ?? "gpt-audio-1.5", (m) => chat(m, "marin")],
  ...(process.env.MODEL_TTS_FALLBACK ?? "gpt-audio").split(",").map((m) => ["first backup", m.trim(), (x) => chat(x, "marin")]),
  ["second backup", process.env.MODEL_TTS_BACKUP ?? "gemini-3.1-flash-tts-preview", gemini],
  ["last resort", process.env.MODEL_TTS_LAST ?? "step-1o-audio", (m) => chat(m, "linjiajiejie")],
];
let alive = 0;
for (const [role, model, ask] of used) {
  const t0 = Date.now();
  const res = await ask(model).catch((e) => String(e).slice(0, 100));
  if (res === true) alive++;
  console.log(`${res === true ? "✓" : "✗"} ${role}: ${model} ${res === true ? `speaks (${Date.now() - t0} ms)` : `is down: ${res}`}`);
}
try {
  const ids = ((await (await fetch(`${BASE}/models`, { headers: H, signal: AbortSignal.timeout(20_000) })).json()).data ?? []).map((m) => m.id);
  const others = ids.filter((i) => /audio|tts|speech|voice/i.test(i) && !/asr|whisper|transcri/i.test(i) && !used.some(([, m]) => m === i));
  console.log(`Other voice-like models the gateway lists today: ${others.join(", ") || "none"}`);
} catch { /* the list is only a help */ }
console.log(alive ? `\n${alive} of ${used.length} voices answer: characters can speak.` : "\nNO voice answers: live replies are silent. Pick one of the listed models as MODEL_TTS_LAST, or wait for the gateway.");
process.exit(alive ? 0 : 1);
