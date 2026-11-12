// Server-only: a character voice with script/transcript validation.
import { faithful } from "@/lib/server/faithful";
import { flaw, measure, measurePcm } from "@/lib/server/mp3";
import { getCharacter } from "@/lib/story/load";
import { gatewayEvents, gatewayJson, gatewayNative, modelOrder, models, reportModel } from "@/lib/server/gateway";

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

const TTS_BUDGET_MS = 30_000; // the most one line may take, all takes and the backup together
const BACKUP_RESERVE_MS = 10_000; // kept back so the other provider's voice can still be tried

/** The Gemini voice for each gpt-audio voice. Every man gets one of the two deepest (Charon, Enceladus), so a male
 *  character never comes out in a woman's register on the backup (owner, 2026-10-25). */
const GEMINI_VOICE: Record<string, string> = {
  marin: "Sulafat", coral: "Leda", nova: "Zephyr", sage: "Achernar", shimmer: "Vindemiatrix", alloy: "Kore",
  ash: "Charon", onyx: "Enceladus", cedar: "Charon", ballad: "Enceladus", echo: "Charon", fable: "Charon", verse: "Enceladus",
};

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
async function geminiTake(script: string, voice: string, direction: string, timeoutMs = 25_000): Promise<Buffer | null> {
  type G = { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[] };
  try {
    const data = await gatewayNative<G>(`/models/${models.ttsBackup}:generateContent`, {
      contents: [{ parts: [{ text: `Read this line aloud in character. ${direction}\nLine: ${script}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_VOICE[voice] ?? "Sulafat" } } } },
    }, timeoutMs);
    const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) return null;
    const rate = Number(part.mimeType?.match(/rate=(\d+)/)?.[1] ?? 24000);
    const pcm = Buffer.from(part.data, "base64");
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
/** Who reads a line, how, and the exact words: the voice, the acting direction for this moment, the script. */
function casting(bookId: string, character: string, text: string, speaker?: string, mood?: string) {
  const card = getCharacter(bookId, character);
  // A line the model forgot to label ("Mr Vandemar, she means to…") is the first speaker's, never the default woman's
  // voice (owner, 2026-10-25: Mr Croup spoke as a woman).
  const part = card?.speakers ? (speaker && card.speakers[speaker]) || Object.values(card.speakers)[0] : undefined;
  const voice = part?.ttsVoice ?? process.env[`TTS_VOICE_${character}`] ?? card?.ttsVoice ?? "marin";
  const base = part?.voiceDirection ?? card?.voiceDirection ?? "Natural, unhurried, intimate, as if in the same room.";
  // Act the feeling of this moment, not just the character's usual voice.
  const direction = mood && DELIVERY[mood] ? `${base} In this line the feeling is: ${DELIVERY[mood]}. Let it show in pace, breath and pauses.` : base;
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
    }, timeoutMs);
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
  type Reply = { choices: { finish_reason?: string; message: { audio?: { data?: string; transcript?: string } } }[] };
  // The main voice model first; if its gateway channel is down, the backup (same voices) at once, and the
  // dead one is benched for a few minutes so later lines do not wait on it.
  let channelsDown = false; // every gpt-audio channel refused (503/429): no point in more takes there
  // One deadline for the whole line, so a phone never waits past it and nothing keeps spending after it
  // (bug audit, 2026-10-28: the rounds and the backup could add up to about 100 s).
  const began = Date.now(), left = () => TTS_BUDGET_MS - (Date.now() - began);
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
      const problem = take ? flaw(take, script.split(/\s+/).length) : "could not be decoded";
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
    if (good) return good;
  }
  // Every gpt-audio take failed or was refused: the other provider's voice, and then the third provider's (two takes
  // at most), so the line is silent only when all three are gone.
  const backup = left() > 4_000 ? await geminiTake(script, voice, direction, Math.min(20_000, left() - 4_000)) : null;
  if (backup) return backup;
  for (let n = 0; n < 2 && left() > 3_000; n++) {
    const last = await stepTake(script, voice, direction, Math.min(12_000, left()));
    if (last) return last;
  }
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
        if (!pieces.length) clearTimeout(quiet);
        pieces.push(b);
        onPcm(b);
      });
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

