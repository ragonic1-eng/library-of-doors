import { NextResponse } from "next/server";
import { getBook } from "@/lib/story/load";
import { gatewayNative, mockMode } from "@/lib/server/gateway";
import { cleanString, readJson } from "@/lib/server/input";

// A picture of a moment she imagined (plan-coraline.md, section 5): drawn on request from the words of one written
// beat, as ink and wash. Her face is never drawn here: the likeness audit (LIKENESS.md) runs on the owner's computer,
// not on the live site, so a face made while she plays could not be checked. She is shown from behind, in silhouette,
// or by her hands. About 0.46 yuan a picture; the player asks for at most six a chapter.
export const maxDuration = 60;
// Measured 2026-11-11 on one imagined moment: gemini-3.1-flash-lite-image 8 s, gemini-3.1-flash-image 12.6 s, both on brief.
const MODELS = (process.env.MODEL_IMAGE_LIVE ?? "gemini-3.1-flash-lite-image,gemini-3.1-flash-image").split(",").map((m) => m.trim()).filter(Boolean);

const STYLE = "One wide illustration, 16:9, in ink line and grey wash on rough paper, near-monochrome, with ONE accent colour only: a dark red. Hand-drawn, slightly crooked, a dark fairy tale for adults; deep shadows, soft lamplight. The drawing fills the whole picture edge to edge: no paper border, no margin, no torn edge, no frame. No text, no lettering, no speech bubbles. Only the people named below; nobody else.";
const HEROINE = "THE HEROINE, if she is in the picture at all: an adult woman with dark hair in a blue hooded coat, seen ONLY from behind, or as a dark silhouette, or as her hands in the foreground. Her face is never visible, not even in a mirror or a reflection. She never has buttons for eyes.";
const OTHERS = "Anyone else who lives in this house has big black buttons sewn where their eyes should be.";

export async function POST(req: Request) {
  const raw = await readJson(req);
  const bookId = cleanString(raw?.bookId, 40) ?? "", sceneId = cleanString(raw?.sceneId, 20) ?? "";
  const moment = cleanString(raw?.text, 700)?.trim();
  const book = getBook(bookId);
  const im = book && Object.hasOwn(book.scenes, sceneId) ? book.scenes[sceneId].imagine : undefined;
  if (!book || !im || !moment) return NextResponse.json({ error: "unknown scene" }, { status: 400 });
  if (mockMode) return NextResponse.json({ error: "pictures offline" }, { status: 503 });
  const prompt = [STYLE, `THE PLACE: ${im.place}`, `THE MOMENT TO DRAW: ${moment}`, HEROINE, OTHERS].join("\n\n");
  type Part = { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } };
  type Reply = { candidates?: { content?: { parts?: Part[] } }[] };
  const T0 = Date.now();
  for (const model of MODELS) {
    if (Date.now() - T0 > 30_000) break; // no time left for another model inside her wait
    try {
      const j = await gatewayNative<Reply>(`/models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      }, Math.min(28_000, 52_000 - (Date.now() - T0)));
      const part = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data || p.inline_data?.data);
      const d = part?.inlineData ?? part?.inline_data;
      if (!d?.data) throw new Error("no image returned");
      const mime = (d as { mimeType?: string; mime_type?: string }).mimeType ?? (d as { mime_type?: string }).mime_type ?? "image/png";
      console.log(`picture: ${model} in ${Date.now() - T0} ms`);
      return new Response(new Uint8Array(Buffer.from(d.data, "base64")), { headers: { "Content-Type": mime, "Cache-Control": "no-store" } });
    } catch (e) {
      console.error(`picture: ${model} failed:`, (e as Error).message.slice(0, 160));
    }
  }
  return NextResponse.json({ error: "no picture" }, { status: 502 });
}
