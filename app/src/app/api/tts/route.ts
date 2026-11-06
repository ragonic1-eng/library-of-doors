import { NextResponse } from "next/server";
import { mockMode, models } from "@/lib/server/gateway";
import { synthLine } from "@/lib/server/voice";
import { cleanString, LIMITS, readJson } from "@/lib/server/input";
import { getBook, getCharacter } from "@/lib/story/load";

// A character's voice for one line (openings, inner voice, and any line the dialogue reply did not voice).
// The words are guaranteed to be the script: see synthLine. One line takes at most its 30 s budget.
export const maxDuration = 45;

/** Warm-up ping from the start gate. Reading the request keeps it a live call (not prerendered at build). */
export async function GET(req: Request) {
  void new URL(req.url);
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
  const audio = await synthLine(bookId, character, text, speaker, mood);
  if (!audio) return NextResponse.json({ error: "no faithful take" }, { status: 422 });
  const type = audio.subarray(0, 4).toString("latin1") === "RIFF" ? "audio/wav" : "audio/mpeg"; // WAV from the backup voice
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": type, "Cache-Control": "no-store" } });
}
