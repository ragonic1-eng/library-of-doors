// Server-only helper for the Infistar gateway (OpenAI-compatible). Never import from client code.

const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
const KEY = process.env.INFISTAR_API_KEY ?? "";
// A second gateway key for the voices only, when the owner makes one in a key group that still sells a voice model
// (2026-11-26: gpt-audio was sold in one supplier group only, which the main key's group "auto" does not reach).
export const voiceKey = process.env.INFISTAR_VOICE_KEY || undefined;
// The owner's own Google key: the same Gemini voice model bought straight from Google, for when the gateway serves
// no voice at all (2026-11-26: every voice model had left it). Every character keeps their voice-sheet voice.
const GOOGLE_KEY = process.env.GEMINI_API_KEY ?? "";
export const googleVoice = !!GOOGLE_KEY;

export const models = {
  // Claude Haiku 5.5 by the owner's choice: the richest character writing. Gemini 3 Flash is about 3x faster but plainer (tools/bench_dialogue.mjs).
  dialogue: process.env.MODEL_DIALOGUE ?? "claude-haiku-5-5",
  // Tried in order when the main dialogue model fails upstream (a gateway channel can drop out for a while).
  // Different providers on purpose, so one provider's outage cannot silence the characters.
  // 2026-11-15: the two named here before (gemini-3-flash, gpt-5.4-mini) had left the gateway, so the characters had no
  // backup at all. These two answer now and pass scripts/check-talks.mjs --model <name>.
  // 2026-11-16: the live site and this PC still NAME the two dead ones in MODEL_DIALOGUE_FALLBACK (set 24 days ago), so
  // yesterday's new default never applied there. The tested pair now always follows whatever the setting names: a
  // model with no channel is benched for hours after its first refusal, and the next in line answers.
  dialogueFallbacks: [...new Set([...(process.env.MODEL_DIALOGUE_FALLBACK ?? "").split(","), "gpt-4.1", "gemini-3.8-flash"].map((m) => m.trim()).filter(Boolean))],
  // The second, narrow reading of her line: does it end the scene, and which way (lib/story/ending.ts). Small, quick
  // models from three providers, none of them the main writer's first choice, so a writer that hangs does not take the
  // reading down with it. Measured 2026-11-15 on 32 labelled lines (scripts/check-judge.mjs): gpt-4.1-mini 30 right,
  // 1.7 s; Claude Haiku 5.5 28 right, 1.6 s; glm-5.3-flash 30 right, 2.3 s; none ever read the opposite.
  judge: process.env.MODEL_JUDGE ?? "gpt-4.1-mini",
  judgeFallbacks: (process.env.MODEL_JUDGE_FALLBACK ?? "claude-haiku-5-5,glm-5.3-flash").split(",").map((m) => m.trim()).filter(Boolean),
  // The written beats of a stretch she steers herself (api/imagine): about 120 words in several voices. Measured
  // 2026-11-11 on the same beats: gpt-5.4 keeps the form (4 paragraphs, 120 words) with words on screen in 6 to 7 s;
  // Claude Haiku 5.5 writes the sharpest lines but took 10 to 17 s and timed out under load; Gemini 3 Flash is quick
  // (3 s) but writes half the length. So gpt-5.4 leads, Haiku backs it up, and a beat that comes back too short is refused.
  imagine: process.env.MODEL_IMAGINE ?? "gpt-5.4",
  // 2026-11-15: gpt-5.4 was out of supply at the gateway and gpt-5.4-mini had left it; gpt-4.1 keeps the form (4
  // paragraphs, 127 words, in 7 s) and comes first of the backups.
  imagineFallbacks: (process.env.MODEL_IMAGINE_FALLBACK ?? "gpt-4.1,claude-haiku-5-5").split(",").map((m) => m.trim()).filter(Boolean),
  // gpt-audio-1.5 left the gateway on 2026-10-25 and was still named first here until 2026-11-22 (scripts/check-models.mjs).
  tts: process.env.MODEL_TTS ?? "gpt-audio",
  // Same voices (marin, verse, ...), used when the main voice model's channel is down.
  ttsFallbacks: (process.env.MODEL_TTS_FALLBACK ?? "gpt-audio").split(",").map((m) => m.trim()).filter(Boolean),
  // A different provider's text-to-speech model, for when every gpt-audio channel is down or rate-limited
  // (owner, 2026-10-25: AI replies came back silent while gpt-audio-1.5 had no channel and gpt-audio returned 429).
  ttsBackup: process.env.MODEL_TTS_BACKUP ?? "gemini-3.1-flash-tts-preview",
  // The main live voice since 2026-11-18, when gpt-audio left the gateway: every character in their voice-sheet voice.
  ttsMain: process.env.MODEL_TTS_MAIN ?? "gemini-3.1-flash-tts-preview",
  // A third provider's voice (StepFun), for when both of the above are gone at once (owner, 2026-11-12: "Why is this
  // happening again. The app is not reading out AI generated reply": all three voices had no channel that day).
  ttsLast: process.env.MODEL_TTS_LAST ?? "step-1o-audio",
};

export const mockMode = !KEY || process.env.MOCK_AI === "1";

/** Sampling temperature for a request, left out where the gateway refuses it: since 2026-10-29 it answers
 *  "`temperature` is deprecated for this model" (HTTP 400) for Claude models, which silently pushed every
 *  conversation onto the fallback model. */
export const temperatureFor = (model: string, t: number) => (model.startsWith("claude-") ? {} : { temperature: t });
/** Thinking switched off, for the quick jobs (reading her line, keeping the record, planning a shot, looking at a
 *  picture). Measured 2026-11-26 after the owner's play ("the ai isn't thinking it just gave default reply", pictures
 *  that never came): Claude Haiku and GLM think before they answer, the thinking is counted against max_tokens, and
 *  over a long prompt it used all of it, so they answered nothing or ran out of time (27 times in that day's reply
 *  check, and every reader, keeper and planner of her evening). With it off: Haiku 2 to 5 s, GLM 3 s. */
export const noThinking = (model: string): Record<string, unknown> => (model.startsWith("claude-") ? { reasoning_effort: "none" } : model.startsWith("glm-") ? { thinking: { type: "disabled" } } : model.startsWith("qwen") ? { enable_thinking: false } : {});
// On Vercel a missing key would quietly turn every character into the offline stand-in; say so in the logs.
if (!KEY && process.env.VERCEL) console.error("gateway: INFISTAR_API_KEY is not set; characters and voices are offline");

// ---------- circuit breaker ----------
// When a model's upstream channel fails, it is benched for a while so players never wait on a dead channel;
// after the bench time it gets one live try again, and goes straight back to first place if it answers.
const BENCH_MS = 3 * 60_000;
const benchedUntil = new Map<string, number>();
export function modelOrder(primary: string, fallbacks: string[]): string[] {
  const now = Date.now();
  const all = [primary, ...fallbacks.filter((m) => m !== primary)];
  const healthy = all.filter((m) => (benchedUntil.get(m) ?? 0) <= now);
  const benched = all.filter((m) => (benchedUntil.get(m) ?? 0) > now);
  return [...healthy, ...benched]; // benched models stay last, as a final resort
}
/** A failure benches the model only when its channel is the problem (rate limit, server error, timeout, network);
 *  a 4xx about one request (a bad body) says nothing about the channel (bug audit, 2026-10-28). */
export function reportModel(model: string, ok: boolean, err?: unknown) {
  if (ok) { benchedUntil.delete(model); return; }
  const status = Number(String((err as Error | undefined)?.message ?? "").match(/gateway \S+ (\d{3})/)?.[1]);
  if (status >= 400 && status < 500 && status !== 408 && status !== 429 && status !== 404 && status !== 403) return;
  // A model the gateway has no channel for at all stays gone for hours, not minutes: each retry cost a line's voice
  // about a second (gpt-audio-1.5, gone since 2026-10-25, was still tried first on every new server).
  const gone = /model_not_found|No available channel/.test(String((err as Error | undefined)?.message ?? ""));
  benchedUntil.set(model, Date.now() + (gone ? 6 * 3_600_000 : BENCH_MS));
}
export function modelHealth() {
  const now = Date.now();
  return Object.fromEntries([...benchedUntil].filter(([, t]) => t > now).map(([m, t]) => [m, `benched ${Math.round((t - now) / 1000)}s`]));
}

export async function gatewayJson<T>(path: string, body: unknown, timeoutMs = 60_000, key = KEY): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`gateway ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Speech from Venice (VENICE_API_KEY, the key the pictures already use): its "tts-gemini-3-1-flash" speaks with the
 *  same thirty Gemini voices as the sheet, and "tts-kokoro" is the cheap plain last resort (2026-11-27: gpt-audio,
 *  gpt-audio-1.5 and step-1o-audio left the gateway, and its Gemini channel went down for twenty minutes, so every
 *  live voice fell silent). Answers WAV bytes; throws when there is no key or no audio. */
export const veniceVoice = !!process.env.VENICE_API_KEY;
export async function veniceSpeech(model: string, input: string, voice: string, timeoutMs = 20_000): Promise<Buffer> {
  const key = process.env.VENICE_API_KEY;
  if (!key) throw new Error("venice: no VENICE_API_KEY");
  const res = await fetch("https://api.venice.ai/api/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, input: input.slice(0, 4000), voice, response_format: "wav" }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`venice ${model} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2000) throw new Error(`venice ${model}: no audio (${buf.length} bytes)`);
  return buf;
}

/** The same Gemini call made straight to Google with the owner's key (GEMINI_API_KEY); throws when there is none. */
export async function googleNative<T>(model: string, body: unknown, timeoutMs = 30_000): Promise<T> {
  if (!GOOGLE_KEY) throw new Error("google: no GEMINI_API_KEY");
  const name = process.env.GOOGLE_TTS_MODEL ?? model;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": GOOGLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`google ${name} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

/** A call on the gateway's Gemini-native route (/v1beta), for models it serves only there (Gemini text-to-speech). */
export async function gatewayNative<T>(path: string, body: unknown, timeoutMs = 60_000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE.replace(/\/v1$/, "")}/v1beta${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`gateway ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** A streamed chat completion, every event as it arrives (the parsed `data:` JSON). Throws if it cannot start. */
export async function gatewayEvents(path: string, body: Record<string, unknown>, signal: AbortSignal, onEvent: (e: unknown) => void, key = KEY): Promise<void> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`gateway ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try { onEvent(JSON.parse(payload)); } catch { /* keep-alive or partial line */ }
    }
  }
}

/** A streamed chat completion: calls onText with the text so far as it arrives; resolves with the whole text. */
// `timeoutMs` is the time a writer has to BEGIN; once its words flow it has `finishMs` more to end. (2026-11-27: one cap
// for the whole reply cut Haiku off at 15 s with 1,178 characters written, after it took 11.8 s to begin on an adult
// line; two in three of her parlour lines came back "dialogue unavailable".)
export async function gatewayStream(path: string, body: Record<string, unknown>, timeoutMs: number, onText: (soFar: string) => void, finishMs = 20_000): Promise<string> {
  const ctrl = new AbortController();
  let timer = setTimeout(() => ctrl.abort(), timeoutMs), begun = false;
  const flowing = onText;
  onText = (soFar) => { if (!begun) { begun = true; clearTimeout(timer); timer = setTimeout(() => ctrl.abort(), finishMs); } flowing(soFar); };
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, stream: true }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) throw new Error(`gateway ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const delta = JSON.parse(payload)?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) {
            text += delta;
            onText(text);
          }
        } catch { /* keep-alive or partial line */ }
      }
    }
    if (!text) throw new Error(`gateway ${path}: empty stream`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function gatewayBinary(path: string, body: unknown, timeoutMs = 60_000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`gateway ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}
