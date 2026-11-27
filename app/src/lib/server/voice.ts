// Server-only: a character voice with script/transcript validation.
import { faithful } from "@/lib/server/faithful";
import { decode, flaw, measure, measurePcm, onlyPadded } from "@/lib/server/mp3";
import { getCharacter } from "@/lib/story/load";
import { gatewayEvents, gatewayJson, gatewayNative, googleNative, googleVoice, modelOrder, models, reportModel, veniceSpeech, veniceVoice, voiceKey } from "@/lib/server/gateway";
import SHEET from "@/content/voices.json";
import { pcm24 } from "@/lib/server/wav";

/** How each mood should colour the delivery. */
const DELIVERY: Record<string, string> = {
  neutral: "measured and present",
  warm: "warm and tender, a little moved",
  wary: "guarded and careful, weighing every word",
  hostile: "cold and cutting, anger held just under control",
  amused: "amused, a smile you can hear",
  afraid: "frightened, breath catching, a little too fast",
  grieving: "grief-stricken, the voice close to breaking",
};

// THE SAME VOICE EVERY LINE (owner, 2026-11-21: "When ai reply. It still loses his voice profile. His tone and
// character voice kept changing at random. It should be consist to the character that is speaking."). Found that day:
// a line whose sheet voice failed fell to a voice picked from the card (the real mother came back in the other
// mother's Sulafat, Miss Spink in Young Miss Spink's Zephyr); every person in a stretch was read in the ROOM's mood; a
// mood swung one voice from calm to "close to breaking" line by line; and one line voiced five times drifted far more
// at the voice model's usual randomness than at 0.3. So a sheet voice reads a feeling only as a SHADE, inside the
// character's own range (voices.json "range"), at low randomness; its backup is the same voice first, then the sheet's
// own matched backup voice (voices.json "backup"), never one picked from the card.
const SHADE: Record<string, string> = {
  neutral: "",
  warm: "a shade warmer",
  wary: "a little more careful",
  hostile: "cooler and more clipped, never louder",
  amused: "a smile just audible",
  afraid: "a little quicker, one breath caught",
  grieving: "a shade slower and lower, still steady",
};
const STEADY = "Always the same voice: the same pitch, pace, accent and timbre in every line; a feeling shows only in small things, a pause, a breath, a word leaned on.";
const VOICE_TEMPERATURE = 0.3;
/** A sheet voice's whole direction for one line: who they are, their range, and this moment's shade inside it. */
const sheetDirection = (s: { direction: string; range?: string }, mood?: string) => `${s.direction} ${s.range ?? STEADY}${mood && SHADE[mood] ? ` In this line, only within that: ${SHADE[mood]}.` : ""}`;

const TTS_BUDGET_MS = 40_000; // the most one line may take from its first try: the sheet voice, all takes and the backups together
// The sheet voice's channel failed or hung: lines go straight to the other voices for a while, then one line tries it
// again (2026-11-26: the channel hung, each line waited 25 s and then 20 s more on it, which is the server's whole
// 45 s, so the line died with a 504 while gpt-audio would have spoken it in 2 s).
const SHEET_REST_MS = 3 * 60_000, SHEET_WAIT_MS = 15_000;
let sheetDown = 0, googleDown = 0, veniceDown = 0;
const googleUp = () => googleVoice && Date.now() >= googleDown;
const veniceUp = () => veniceVoice && Date.now() >= veniceDown;
const sheetUp = () => Date.now() >= sheetDown || googleUp() || veniceUp();
/** The Gemini voice: through the gateway, and straight from Google (the owner's own key) when the gateway's channel is
 *  resting or fails, so the same voice still speaks (2026-11-26: every voice model had left the gateway). With Google
 *  to fall back on, the gateway gets 8 s at most, so a hang still leaves Google time inside the piece's wait. */
async function geminiSpeech<G>(model: string, body: unknown, timeoutMs: number): Promise<G> {
  const began = Date.now(), elsewhere = () => googleUp() || veniceUp();
  if (Date.now() >= sheetDown) {
    try {
      const data = await gatewayNative<G>(`/models/${model}:generateContent`, body, elsewhere() ? Math.min(timeoutMs, 8_000) : timeoutMs);
      sheetDown = 0;
      return data;
    } catch (e) {
      reportModel(model, false, e);
      sheetDown = Date.now() + SHEET_REST_MS;
      if (!elsewhere()) throw e;
      console.error(`tts: ${model} failed at the gateway, asking ${googleUp() ? "Google" : "Venice"}:`, (e as Error).message.slice(0, 120));
    }
  }
  if (googleUp()) {
    try {
      return await googleNative<G>(model, body, Math.max(5_000, timeoutMs - (Date.now() - began)));
    } catch (e) {
      googleDown = Date.now() + SHEET_REST_MS;
      if (!veniceUp()) throw e;
    }
  }
  if (!veniceUp()) throw new Error("no channel for the Gemini voice");
  return veniceGemini<G>(body, Math.max(5_000, timeoutMs - (Date.now() - began)));
}

/** The Gemini voice from Venice: the same voice name, the words under TRANSCRIPT (Venice reads its input aloud, so the
 *  director's notes stay out), answered in the shape Google answers: 24 kHz 16-bit PCM. */
async function veniceGemini<G>(body: unknown, timeoutMs: number): Promise<G> {
  const b = body as { contents?: { parts?: { text?: string }[] }[]; generationConfig?: { speechConfig?: { voiceConfig?: { prebuiltVoiceConfig?: { voiceName?: string } } } } };
  const text = b.contents?.[0]?.parts?.[0]?.text ?? "", voice = b.generationConfig?.speechConfig?.voiceConfig?.prebuiltVoiceConfig?.voiceName ?? "Kore";
  const words = text.includes("## TRANSCRIPT\n") ? text.split("## TRANSCRIPT\n").pop()!.trim() : text.trim();
  try {
    const pcm = pcm24(await veniceSpeech(VENICE_GEMINI, words, voice, timeoutMs));
    if (!pcm) throw new Error("venice: not 16-bit WAV");
    veniceDown = 0;
    return { candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcm.toString("base64") } }] } }] } as G;
  } catch (e) {
    veniceDown = Date.now() + SHEET_REST_MS;
    console.error("tts: the Gemini voice failed at Venice too:", (e as Error).message.slice(0, 120));
    throw e;
  }
}
const VENICE_GEMINI = process.env.VENICE_TTS_GEMINI ?? "tts-gemini-3-1-flash", VENICE_PLAIN = process.env.VENICE_TTS_PLAIN ?? "tts-kokoro";

/** The plainest voice, for when no character voice answers anywhere: Kokoro at Venice, a British man or woman by the
 *  character's Gemini voice, so she still hears the line rather than silence. */
const GEMINI_MEN = new Set(["Achird", "Algenib", "Algieba", "Alnilam", "Charon", "Enceladus", "Fenrir", "Iapetus", "Orus", "Puck", "Rasalgethi", "Sadachbia", "Sadaltager", "Schedar", "Umbriel", "Zubenelgenubi"]);
async function plainTake(script: string, geminiVoice: string | undefined, timeoutMs: number): Promise<Buffer | null> {
  if (!veniceVoice) return null;
  try {
    const file = await veniceSpeech(VENICE_PLAIN, script, geminiVoice && GEMINI_MEN.has(geminiVoice) ? "bm_george" : "bf_emma", timeoutMs);
    const pcm = pcm24(file);
    return pcm && pcm.length > 24000 * 0.3 * 2 ? wav(pcm, 24000) : null;
  } catch (e) {
    console.error(`tts: the plain voice failed at Venice:`, (e as Error).message.slice(0, 120));
    return null;
  }
}

/** For the live check: can Venice speak, in a character's Gemini voice and in the plain one? One short word, kept ten
 *  minutes, so the check costs next to nothing. */
let probed: { at: number; result: Record<string, string> } | null = null;
export async function veniceProbe(): Promise<Record<string, string>> {
  if (probed && Date.now() - probed.at < 10 * 60_000) return probed.result;
  const result: Record<string, string> = {};
  for (const [name, model, voice] of [["gemini", VENICE_GEMINI, "Kore"], ["plain", VENICE_PLAIN, "bf_emma"]] as const) {
    const t0 = Date.now();
    try { const pcm = pcm24(await veniceSpeech(model, "Ready.", voice, 20_000)); result[name] = pcm && pcm.length > 2000 ? `ok ${Date.now() - t0} ms` : "no usable audio"; }
    catch (e) { result[name] = (e as Error).message.slice(0, 120); }
  }
  probed = { at: Date.now(), result };
  return result;
}
const BACKUP_RESERVE_MS = 10_000; // kept back so the other provider's voice can still be tried

/** The Gemini voice for each gpt-audio voice. Every man gets one of the two deepest (Charon, Enceladus), so a male
 *  character never comes out in a woman's register on the backup (owner, 2026-10-25). */
const GEMINI_VOICE: Record<string, string> = {
  marin: "Sulafat", coral: "Leda", nova: "Zephyr", sage: "Achernar", shimmer: "Vindemiatrix", alloy: "Kore",
  ash: "Charon", onyx: "Enceladus", cedar: "Charon", ballad: "Enceladus", echo: "Charon", fable: "Charon", verse: "Enceladus",
};

/** Which provider voiced a take: the phone keeps only the character's own voice (never the backup's) for later. */
export const voiceSource = new WeakMap<Buffer, "main" | "backup">();

/** A padded take with its dead air cut: the voice up to a moment after its last word, as a WAV. */
async function trimmed(buf: Buffer, keep: number): Promise<Buffer | null> {
  const d = await decode(buf).catch(() => null);
  if (!d) return null;
  const n = Math.min(d.pcm.length, Math.round((keep + 0.35) * d.sampleRate));
  const out = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(d.pcm[i] * 32767))), i * 2);
  return wav(out, d.sampleRate);
}

/** Raw sound that is not speech (owner, 2026-11-25: "white noise will appear during voice over"): a reply in another
 *  format read as raw samples (an MP3 or WAV labelled as sound with no rate, which was taken for 24 kHz) is hiss,
 *  crossing zero about every other sample; speech crosses about one sample in seven (measured 0.13 to 0.15). */
export function noisy(pcm: Buffer, mimeType?: string): string | null {
  if (mimeType && !/l16|pcm/i.test(mimeType)) return `not raw sound (${mimeType.slice(0, 40)})`;
  const n = Math.floor(pcm.length / 2);
  if (n < 2400) return null;
  let z = 0, prev = 0;
  for (let i = 0; i < n; i++) { const s = pcm.readInt16LE(i * 2); if ((s >= 0) !== (prev >= 0)) z++; prev = s; }
  return z / n > 0.35 ? `noise, not speech (zero crossings ${(z / n).toFixed(2)})` : null;
}

/** 16-bit mono PCM -> a WAV file the phone can play. */
function wav(pcm: Buffer, rate: number): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/**
 * The backup voice: Gemini's text-to-speech model, a real reader (it never answers the line, and it does not read the
 * direction aloud; checked by transcription, 2026-10-25). It returns no transcript, so only the audio is measured.
 */
async function geminiTake(script: string, geminiVoice: string, direction: string, timeoutMs = 25_000): Promise<Buffer | null> {
  type G = { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[] };
  try {
    const data = await geminiSpeech<G>(models.ttsBackup, {
      contents: [{ parts: [{ text: `# AUDIO PROFILE\n## DIRECTOR'S NOTES\n${direction}\n## TRANSCRIPT\n${script}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], temperature: VOICE_TEMPERATURE, speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoice } } } },
    }, timeoutMs);
    const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) return null;
    const rate = Number(part.mimeType?.match(/rate=(\d+)/)?.[1] ?? 24000);
    const pcm = Buffer.from(part.data, "base64");
    const hiss = noisy(pcm, part.mimeType);
    if (hiss) { console.error(`tts: backup take rejected, ${hiss}: "${script.slice(0, 40)}"`); return null; }
    const f = new Float32Array(Math.floor(pcm.length / 2));
    for (let i = 0; i < f.length; i++) f[i] = pcm.readInt16LE(i * 2) / 32768;
    const take = measurePcm(f, f.length, rate);
    const problem = take ? flaw(take, script.split(/\s+/).length) : "no audio";
    if (problem) {
      console.error(`tts: backup take rejected, ${problem}: "${script.slice(0, 40)}"`);
      return null;
    }
    reportModel(models.ttsBackup, true);
    return wav(pcm, rate);
  } catch (e) {
    reportModel(models.ttsBackup, false, e);
    console.error(`tts: backup take failed on ${models.ttsBackup}:`, (e as Error).message.slice(0, 120));
    return null;
  }
}

/**
 * The key has no plain text-to-speech model, so an audio chat model (gpt-audio-1.5) reads the line.
 * Such a model can ANSWER a line instead of reading it ("Who is Rachel?" -> "I don't know Rachel"),
 * so it is told it is a text-to-speech engine, the line is fenced, and the transcript it returns is
 * checked against the script; the audio itself is measured for dead air. Up to five takes (one, then two at once,
 * then two more after a short pause); null when none is usable (the player then shows the line without a voice).
 */
type Sheet = Record<string, Record<string, { voice: string; direction: string; range?: string; backup?: string }>>;
/** The character's own voice from the voice sheet (src/content/voices.json, scripts/voice-sheet.mjs): the same in a
 *  recorded line and in a live reply (owner, 2026-11-18: "said by different person voice"). */
function sheetVoice(bookId: string, character: string, speaker?: string) {
  const b = (SHEET as Sheet)[bookId] ?? {};
  return (speaker && b[`${character}:${speaker}`]) || b[character] || Object.entries(b).find(([k]) => k.startsWith(`${character}:`))?.[1];
}

/** A line cut where its sentences end, short ones kept with their neighbour, two pieces at most: the first sentence and
 *  the rest, voiced at the same moment, so the first words are ready in the time of the first sentence. Each piece is
 *  a take of its own, and every seam is a place the voice can shift: four pieces were three seams (2026-11-21). */
export function pieces(script: string): string[] {
  const s = script.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [script];
  const out: string[] = [];
  for (const x of s) {
    if (out.length && (x.split(/\s+/).length < 5 || out.at(-1)!.split(/\s+/).length < 5)) out[out.length - 1] += ` ${x}`;
    else out.push(x);
  }
  return out.length > 2 ? [out[0], out.slice(1).join(" ")] : out;
}

/** One piece in the sheet voice, as 24 kHz 16-bit PCM, measured; null when it cannot be used. */
async function sheetPiece(script: string, voice: string, direction: string, timeoutMs: number): Promise<Buffer | null> {
  type G = { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[] };
  try {
    const data = await geminiSpeech<G>(models.ttsMain, {
      // The layout Google's guide gives its speech model: notes, then the words under TRANSCRIPT. A short line asked for
      // in one sentence with its direction came back with the direction read aloud (2026-11-18).
      contents: [{ parts: [{ text: `# AUDIO PROFILE\n## DIRECTOR'S NOTES\n${direction}\n## TRANSCRIPT\n${script}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], temperature: VOICE_TEMPERATURE, speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    }, timeoutMs);
    const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) return null;
    const rate = Number(part.mimeType?.match(/rate=(\d+)/)?.[1] ?? 24000);
    let pcm = Buffer.from(part.data, "base64");
    if (rate !== 24000) return null; // the phone's stream plays 24 kHz only
    const hiss = noisy(pcm, part.mimeType);
    if (hiss) { console.error(`tts: sheet take rejected, ${hiss}: "${script.slice(0, 40)}"`); return null; }
    const f = new Float32Array(Math.floor(pcm.length / 2));
    for (let i = 0; i < f.length; i++) f[i] = pcm.readInt16LE(i * 2) / 32768;
    const take = measurePcm(f, f.length, rate);
    const words = script.split(/\s+/).length;
    const problem = take ? flaw(take, words) : "no audio";
    if (problem && take && onlyPadded(take, words)) pcm = pcm.subarray(0, Math.min(pcm.length, Math.round((take.seconds - take.tail + 0.3) * rate) * 2));
    else if (problem) { console.error(`tts: sheet take rejected, ${problem}: "${script.slice(0, 40)}"`); return null; }
    reportModel(models.ttsMain, true);
    return pcm;
  } catch (e) {
    console.error(`tts: sheet take failed on ${models.ttsMain}:`, (e as Error).message.slice(0, 120));
    return null;
  }
}

/** A line in the character's sheet voice: its pieces voiced together, handed on in order as each is ready (so the
 *  phone can start on the first), then joined with a breath between. Null if any piece fails twice. */
async function sheetLine(bookId: string, character: string, text: string, speaker: string | undefined, mood: string | undefined, onPiece?: (pcm: Buffer) => void): Promise<Buffer | null> {
  const s = sheetVoice(bookId, character, speaker);
  if (!s || !models.ttsMain || !sheetUp()) return null;
  const { script } = casting(bookId, character, text, speaker, mood);
  if (!/[a-z0-9]/i.test(script)) return null;
  const direction = sheetDirection(s, mood);
  const began = Date.now();
  // The gateway's voice can take 10 s or more for a sentence when it is busy: a piece gets 15 s. One more try only
  // when the first came back quickly and unusable (a flawed take), never after a refusal or a hang: the other voices
  // must still have their time.
  const one = async (p: string) => (await sheetPiece(p, s.voice, direction, SHEET_WAIT_MS)) ?? (Date.now() - began < 5_000 && sheetUp() ? await sheetPiece(p, s.voice, direction, SHEET_WAIT_MS - (Date.now() - began)) : null);
  const made = pieces(script).map(one);
  const gap = Buffer.alloc(Math.round(0.18 * 24000) * 2);
  const out: Buffer[] = [];
  for (const [i, m] of made.entries()) {
    const pcm = await m;
    if (!pcm) return null;
    if (i) { out.push(gap); onPiece?.(gap); }
    out.push(pcm);
    onPiece?.(pcm);
  }
  return Buffer.concat(out);
}

/** Who reads a line, how, and the exact words: the voice, the acting direction for this moment, the script. */
function casting(bookId: string, character: string, text: string, speaker?: string, mood?: string) {
  const card = getCharacter(bookId, character);
  // A line the model forgot to label ("Mr Vandemar, she means to…") is the first speaker's, never the default woman's
  // voice (owner, 2026-10-25: Mr Croup spoke as a woman).
  const part = card?.speakers ? (speaker && card.speakers[speaker]) || Object.values(card.speakers)[0] : undefined;
  // A person on the voice sheet is read by the other provider in the sheet's own backup voice, with the sheet's
  // direction and range (2026-11-21: the voice picked from the card made the real mother the other mother's double).
  const s = sheetVoice(bookId, character, speaker);
  const voice = s?.backup ?? part?.ttsVoice ?? process.env[`TTS_VOICE_${character}`] ?? card?.ttsVoice ?? "marin";
  const base = part?.voiceDirection ?? card?.voiceDirection ?? "Natural, unhurried, intimate, as if in the same room.";
  // Act the feeling of this moment: inside the sheet's range when there is one, else as before.
  const direction = s ? sheetDirection(s, mood) : mood && DELIVERY[mood] ? `${base} In this line the feeling is: ${DELIVERY[mood]}. Let it show in pace, breath and pauses.` : base;
  const script = text.replace(/\b[A-Z]{3,}:\s*/g, "").trim();
  return { voice, direction, script };
}

/** The reading request: a text-to-speech engine that never converses, for this direction and script. */
const reading = (direction: string, script: string) => [
  {
    role: "system",
    content: `You are a text-to-speech engine for a film. You never converse. You read the script line you are given aloud, exactly and only those words, in character, then stop. If the line is a question, you ASK it; you never answer it. Every word must be clearly audible at a steady speaking volume from the first word to the last: lower the pitch or slow down for effect, but never whisper, never fade out, and never leave a silence longer than a breath. Performance direction: ${direction}`,
  },
  { role: "user", content: `Script line (read it aloud verbatim, nothing before or after):
<<<${script}>>>` },
];

/** The StepFun voice for each gpt-audio voice: a man for every man, a woman for every woman. Each preset was heard
 *  reading an English line on 2026-11-12 (clear English, the right sex, a question asked and not answered). */
const STEP_VOICE: Record<string, string> = {
  marin: "linjiajiejie", coral: "wenrounvsheng", nova: "wenrounvsheng", sage: "zhixingjiejie", shimmer: "linjiajiejie", alloy: "zhixingjiejie",
  ash: "cixingnansheng", onyx: "ruyananshi", cedar: "cixingnansheng", ballad: "ruyananshi", echo: "zhengpaiqingnian", fable: "zhengpaiqingnian", verse: "cixingnansheng",
};

/**
 * The voice of last resort: StepFun's audio chat model, read and checked exactly as a gpt-audio take is (the transcript
 * against the script, the sound measured for dead air). It was the only voice left on the gateway on 2026-11-12.
 */
async function stepTake(script: string, voice: string, direction: string, timeoutMs: number): Promise<Buffer | null> {
  type R = { choices?: { message?: { audio?: { data?: string; transcript?: string } } }[] };
  try {
    const data = await gatewayJson<R>("/chat/completions", {
      model: models.ttsLast, modalities: ["text", "audio"], audio: { voice: STEP_VOICE[voice] ?? "linjiajiejie", format: "mp3" }, temperature: 0.6, messages: reading(direction, script),
    }, timeoutMs, voiceKey);
    reportModel(models.ttsLast, true);
    const audio = data.choices?.[0]?.message?.audio;
    if (!audio?.data) return null;
    if (!faithful(script, audio.transcript)) {
      console.error(`tts: off-script last-resort take for "${script.slice(0, 40)}": "${(audio.transcript ?? "missing transcript").slice(0, 80)}"`);
      return null;
    }
    const buf = Buffer.from(audio.data, "base64");
    const take = await measure(buf).catch(() => null);
    const problem = take ? flaw(take, script.split(/\s+/).length) : "could not be decoded";
    if (problem) {
      console.error(`tts: last-resort take rejected, ${problem}: "${script.slice(0, 40)}"`);
      return null;
    }
    return buf;
  } catch (e) {
    reportModel(models.ttsLast, false, e);
    console.error(`tts: last-resort take failed on ${models.ttsLast}:`, (e as Error).message.slice(0, 120));
    return null;
  }
}

export async function synthLine(bookId: string, character: string, text: string, speaker?: string, mood?: string): Promise<Buffer | null> {
  const { voice, direction, script } = casting(bookId, character, text, speaker, mood);
  if (!/[a-z0-9]/i.test(script)) return null; // "…" or a pause: nothing to say aloud
  const began = Date.now(), left = () => TTS_BUDGET_MS - (Date.now() - began);
  const own = await sheetLine(bookId, character, text, speaker, mood);
  if (own) { const w = wav(own, 24000); voiceSource.set(w, "main"); return w; }
  // The sheet's pieces failed: the same voice once more, the whole line in one take, before any other provider's
  // voice (2026-11-21: a failed piece used to hand the line straight to another voice). It is still her own voice.
  const sheet = sheetVoice(bookId, character, speaker);
  if (sheet && sheetUp()) { // not when its channel has just failed: that is the same model
    const again = await geminiTake(script, sheet.voice, direction, 12_000);
    if (again) { voiceSource.set(again, "main"); return again; }
  }
  type Reply = { choices: { finish_reason?: string; message: { audio?: { data?: string; transcript?: string } } }[] };
  // The main voice model first; if its gateway channel is down, the backup (same voices) at once, and the
  // dead one is benched for a few minutes so later lines do not wait on it.
  let channelsDown = false; // every gpt-audio channel refused (503/429): no point in more takes there
  // One deadline for the whole line, so a phone never waits past it and nothing keeps spending after it
  // (bug audit, 2026-10-28: the rounds and the backup could add up to about 100 s).
  const ask = async (n: number): Promise<Reply | null> => {
    for (const model of modelOrder(models.tts, models.ttsFallbacks)) {
      if (left() < BACKUP_RESERVE_MS) break;
      try {
        const data = await gatewayJson<Reply>(
        "/chat/completions",
        {
          model,
          modalities: ["text", "audio"],
          audio: { voice, format: "mp3" },
          temperature: 0.6,
          messages: reading(direction, script),
        },
        Math.min(25_000, left() - BACKUP_RESERVE_MS),
        voiceKey,
        );
        reportModel(model, true);
        return data;
      } catch (e) {
        reportModel(model, false, e);
        console.error(`tts: take ${n} failed on ${model}:`, (e as Error).message.slice(0, 120));
      }
    }
    channelsDown = true;
    return null;
  };
  const oneTake = async (n: number): Promise<Buffer | null> => {
    try {
      const data = await ask(n);
      if (!data) return null;
      const audio = data.choices?.[0]?.message?.audio;
      if (!audio?.data || data.choices?.[0]?.finish_reason === "length") return null;
      if (!faithful(script, audio.transcript)) {
        console.error(`tts: off-script take ${n} for "${script.slice(0, 40)}": "${(audio.transcript ?? "missing transcript").slice(0, 80)}"`);
        return null;
      }
      // The transcript can claim every word while the audio went quiet partway through, or ran on for a minute.
      const buf = Buffer.from(audio.data, "base64");
      const take = await measure(buf).catch(() => null);
      const words = script.split(/\s+/).length;
      const problem = take ? flaw(take, words) : "could not be decoded";
      if (problem && take && onlyPadded(take, words)) {
        const cut = await trimmed(buf, take.seconds - take.tail);
        if (cut) return cut;
      }
      if (problem) {
        console.error(`tts: take ${n} rejected, ${problem}: "${script.slice(0, 40)}"`);
        return null;
      }
      return buf;
    } catch (e) {
      console.error(`tts: take ${n} failed:`, (e as Error).message.slice(0, 120));
      return null;
    }
  };
  // One take first (each costs about 0.17 yuan, and most are good); if it fails, two at once so the
  // player is not kept waiting through a string of retries. The gateway sometimes refuses a burst of
  // requests for a second or two (401/503), so the last round waits a moment before trying again.
  const rounds = [[1], [2, 3], [4, 5]];
  for (let round = 0; round < rounds.length && !channelsDown && left() > BACKUP_RESERVE_MS + 4_000; round++) {
    if (round === 2) await new Promise((r) => setTimeout(r, 1500));
    const takes = rounds[round].map((n) => oneTake(n));
    const good = await new Promise<Buffer | null>((resolve) => {
      let left = takes.length;
      for (const t of takes) void t.then((b) => (b ? resolve(b) : --left === 0 && resolve(null)));
    });
    if (good) { voiceSource.set(good, "backup"); return good; } // another provider than the sheet voice
  }
  // Every gpt-audio take failed or was refused: the other provider's voice, and then the third provider's (two takes
  // at most), so the line is silent only when all three are gone.
  const backup = left() > 4_000 ? await geminiTake(script, sheet?.voice ?? GEMINI_VOICE[voice] ?? "Sulafat", direction, Math.min(20_000, left() - 4_000)) : null;
  if (backup) { voiceSource.set(backup, "backup"); return backup; }
  for (let n = 0; n < 2 && left() > 3_000; n++) {
    const last = await stepTake(script, voice, direction, Math.min(12_000, left()));
    if (last) { voiceSource.set(last, "backup"); return last; }
  }
  // Nothing spoke in a character's voice anywhere: the plain voice, so the line is never silent.
  const plain = left() > 2_000 ? await plainTake(script, sheet?.voice ?? GEMINI_VOICE[voice], Math.min(15_000, left())) : null;
  if (plain) { voiceSource.set(plain, "backup"); return plain; }
  return null;
}

export const STREAM_RATE = 24_000; // the voice model's streamed audio: 16-bit mono PCM at 24 kHz

/**
 * A line read aloud as it is made: the audio comes in pieces (onPcm), so she hears the first words about a second
 * after the request instead of after the whole take, about three (owner, 2026-11-06: the words came, the voice
 * lagged). Same voice, direction and script as synthLine. A streamed take is heard before it can be checked, so the
 * transcript is checked at the end only to keep a bad take out of the saved replies (and the logs say so).
 * Resolves with the whole take and whether it said the script, or null when no audio came at all (nothing was
 * sent, so the caller can still make a checked take the usual way).
 */
export async function streamLine(bookId: string, character: string, text: string, speaker: string | undefined, mood: string | undefined, onPcm: (pcm: Buffer) => void, signal: AbortSignal): Promise<{ pcm: Buffer; faithful: boolean } | null> {
  // The sheet voice cannot stream, but its pieces are handed on as each is ready: the first sentence plays while the
  // rest are still being made. When it fails, nothing has been sent, and the caller makes a checked take instead.
  if (sheetVoice(bookId, character, speaker)) {
    const own = await sheetLine(bookId, character, text, speaker, mood, (pcm) => { if (!signal.aborted) onPcm(pcm); });
    return own ? { pcm: own, faithful: true } : null;
  }
  const { voice, direction, script } = casting(bookId, character, text, speaker, mood);
  if (!/[a-z0-9]/i.test(script)) return null;
  type Chunk = { choices?: { delta?: { audio?: { data?: string; transcript?: string } } }[] };
  for (const model of modelOrder(models.tts, models.ttsFallbacks)) {
    if (signal.aborted) return null;
    const pieces: Buffer[] = [];
    let transcript = "";
    // No first sound within a few seconds: give up on streaming (nothing has been sent); a checked take follows.
    const ctrl = new AbortController();
    const quiet = setTimeout(() => ctrl.abort(), 6_000);
    const whole = setTimeout(() => ctrl.abort(), 30_000);
    const stop = () => ctrl.abort();
    signal.addEventListener("abort", stop);
    try {
      await gatewayEvents("/chat/completions", { model, modalities: ["text", "audio"], audio: { voice, format: "pcm16" }, temperature: 0.6, messages: reading(direction, script) }, ctrl.signal, (e) => {
        const a = (e as Chunk).choices?.[0]?.delta?.audio;
        if (a?.transcript) transcript += a.transcript;
        if (!a?.data) return;
        const b = Buffer.from(a.data, "base64");
        // The first piece decides: hiss is never sent (the stream gives up and a checked take follows).
        if (!pieces.length) { const hiss = noisy(b); if (hiss) { console.error(`tts: stream on ${model} is ${hiss}`); ctrl.abort(); return; } }
        if (!pieces.length) clearTimeout(quiet);
        pieces.push(b);
        onPcm(b);
      }, voiceKey);
      reportModel(model, true);
    } catch (e) {
      if (!pieces.length && !signal.aborted) {
        reportModel(model, false, e);
        console.error(`tts: stream failed on ${model}:`, (e as Error).message.slice(0, 120));
      } else if (pieces.length) console.error(`tts: stream broke off on ${model}:`, (e as Error).message.slice(0, 120));
    } finally {
      clearTimeout(quiet);
      clearTimeout(whole);
      signal.removeEventListener("abort", stop);
    }
    if (!pieces.length) continue;
    const ok = faithful(script, transcript);
    if (!ok) console.error(`tts: off-script streamed take for "${script.slice(0, 40)}": "${transcript.slice(0, 80)}"`);
    return { pcm: Buffer.concat(pieces), faithful: ok };
  }
  return null;
}

/** A streamed take as a WAV file (the saved replies keep whole takes). */
export const streamedWav = (pcm: Buffer) => wav(pcm, STREAM_RATE);

/** "MAIDEN: Hello. CRONE: Hush." -> parts per labelled speaker, when the character has speakers. */
export function splitParts(text: string, labelled: boolean): { speaker?: string; text: string }[] {
  if (!labelled) return [{ text }];
  const bits = text.split(/\b([A-Z]{3,}):\s*/);
  if (bits.length < 3) return [{ text }];
  const out: { speaker?: string; text: string }[] = [];
  if (bits[0].trim()) out.push({ text: bits[0].trim() });
  for (let i = 1; i < bits.length; i += 2) {
    const line = (bits[i + 1] ?? "").trim();
    if (line) out.push({ speaker: bits[i], text: line });
  }
  return out;
}

