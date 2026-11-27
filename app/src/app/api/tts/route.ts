import { NextResponse } from "next/server";
import { mockMode, models } from "@/lib/server/gateway";
import { streamLine, synthLine, veniceProbe, voiceSource } from "@/lib/server/voice";
import { cleanString, LIMITS, readJson } from "@/lib/server/input";
import { getBook, getCharacter } from "@/lib/story/load";

// A character's voice for one line (openings, inner voice, and any line the dialogue reply did not voice).
// The words are guaranteed to be the script: see synthLine. One line takes at most its 40 s budget, after at most
// 15 s of a streamed try in the sheet voice.
export const maxDuration = 60;

/** Warm-up ping from the start gate. Reading the request keeps it a live call (not prerendered at build). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  // `?venice=1`: can the backup voice speak (Venice, the Gemini voices and the plain one)? One word, kept ten minutes.
  if (url.searchParams.get("venice") === "1" && !mockMode) return NextResponse.json({ ok: true, venice: await veniceProbe() });
  return NextResponse.json({ ok: true, model: models.tts, mock: mockMode });
}

export async function POST(req: Request) {
  const raw = await readJson(req);
  const text = cleanString(raw?.text, LIMITS.ttsText + 1), bookId = cleanString(raw?.bookId, 40) ?? "", character = cleanString(raw?.character, 40) ?? "";
  const speaker = cleanString(raw?.speaker, 40);
  // The feeling of the line (a pre-written reply's mood), so it is acted as a live reply would be; unknown moods are ignored.
  const mood = cleanString(raw?.mood, 20);
  if (!text?.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });
  // Only lines of this game, in a voice of this game: a short line for a known book and character (the inner voice
  // is "dream"), never a free text-to-speech service on the key (bug audit, 2026-10-28).
  if (text.length > LIMITS.ttsText) return NextResponse.json({ error: "too long" }, { status: 400 });
  if (!getBook(bookId) || (character !== "dream" && !getCharacter(bookId, character))) return NextResponse.json({ error: "unknown voice" }, { status: 400 });
  if (mockMode) return NextResponse.json({ error: "tts offline" }, { status: 503 });
  // A phone that can play a voice as it is made gets it in pieces (raw 24 kHz 16-bit sound), from the first piece on;
  // when no sound comes at all, the checked take below answers as usual.
  if (raw?.stream === true) {
    const held: Buffer[] = [];
    let send: ((pcm: Buffer) => void) | null = null;
    let heard!: (any: boolean) => void;
    const first = new Promise<boolean>((r) => (heard = r));
    const take = streamLine(bookId, character, text, speaker, mood, (pcm) => {
      if (send) return send(pcm);
      held.push(pcm);
      heard(true);
    }, req.signal);
    void take.then((t) => heard(!!t), () => heard(false));
    if (await first) {
      const body = new ReadableStream<Uint8Array>({
        async start(ctrl) {
          const put = (pcm: Buffer) => { try { ctrl.enqueue(new Uint8Array(pcm)); } catch { /* she moved on */ } };
          held.splice(0).forEach(put);
          send = put;
          await take.catch(() => null);
          try { ctrl.close(); } catch { /* she moved on */ }
        },
      });
      return new Response(body, { headers: { "Content-Type": "audio/pcm;rate=24000", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
    }
  }
  const audio = await synthLine(bookId, character, text, speaker, mood);
  if (!audio) return NextResponse.json({ error: "no faithful take" }, { status: 422 });
  const type = audio.subarray(0, 4).toString("latin1") === "RIFF" ? "audio/wav" : "audio/mpeg"; // WAV from the backup voice
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": type, "Cache-Control": "no-store", "X-Voice": voiceSource.get(audio) ?? "main" } });
}
