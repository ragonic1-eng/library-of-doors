import { NextResponse } from "next/server";
import { getBook, getCharacter } from "@/lib/story/load";
import { gatewayNative, mockMode } from "@/lib/server/gateway";
import { cleanString, readJson } from "@/lib/server/input";

// A picture of a moment she imagined (plan-coraline.md, section 5), made on request from the words of one written
// beat. It is made in the game's own film look and in the scene's own room: the room's picture goes to the model as
// the reference, so a made-up moment looks like the same world as the filmed one (owner, 2026-11-12: the first live
// pictures were ink drawings and "looked like a different world"). Her face is never shown here: the likeness audit
// (LIKENESS.md) runs on the owner's computer, not on the live site, so a face made while she plays could not be
// checked. She is seen from behind, in silhouette, or by her hands. About 0.46 yuan a picture; six a book for now.
export const maxDuration = 60;
// Measured 2026-11-12 with the room attached: 15 to 23 s on each of these; both kept the room.
const MODELS = (process.env.MODEL_IMAGE_LIVE ?? "gemini-3.1-flash-lite-image,gemini-3.1-flash-image").split(",").map((m) => m.trim()).filter(Boolean);
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");

// The Style Bible's realism block (character-prompts.md, section 1), as every still of the game is made.
const STYLE = "Photorealistic cinematic film still, indistinguishable from a photograph. Shot on a full-frame cinema camera with a 50mm anamorphic lens at f/2.0, shallow depth of field. Natural skin, fabric with real weave, creases and dust. Motivated practical lighting only, soft falloff, deep shadows that still hold detail. Muted desaturated palette, cool shadows, one warm accent source. Fine 35mm film grain, slight halation around highlights. 16:9. No text, no watermark. Not a cartoon, not an illustration, not a painting.";
const HEROINE = "THE HEROINE, if she is in the picture at all: an adult woman with dark shoulder-length hair in a blue hooded coat, seen ONLY from behind or as a dark silhouette, once, as one whole figure: no extra hands or arms reaching into the frame. Her face is never visible, not even in a mirror or a reflection. She never has buttons for eyes.";

// The room's picture, kept between requests (a few hundred kilobytes each; a book has a handful).
const rooms = new Map<string, string | null>();
async function roomPicture(url: string): Promise<string | null> {
  if (rooms.has(url)) return rooms.get(url) ?? null;
  const data = await fetch(url, { signal: AbortSignal.timeout(8000) }).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()).toString("base64") : null)).catch(() => null);
  if (data) rooms.set(url, data); // a miss is tried again next time: the picture may not be uploaded yet
  return data;
}

export async function POST(req: Request) {
  const raw = await readJson(req);
  const bookId = cleanString(raw?.bookId, 40) ?? "", sceneId = cleanString(raw?.sceneId, 20) ?? "";
  const moment = cleanString(raw?.text, 700)?.trim();
  const book = getBook(bookId);
  const scene = book && Object.hasOwn(book.scenes, sceneId) ? book.scenes[sceneId] : undefined;
  const im = scene?.imagine;
  if (!book || !scene || !im || !moment) return NextResponse.json({ error: "unknown scene" }, { status: 400 });
  if (mockMode) return NextResponse.json({ error: "pictures offline" }, { status: 503 });

  // The scene's last still is the room she is standing in.
  const still = [...scene.beats].reverse().find((b) => b.still)?.still;
  const room = still ? await roomPicture(`${CLIP_BASE.startsWith("http") ? CLIP_BASE : new URL(req.url).origin + CLIP_BASE}/${book.id}/stills/${still}.jpg`) : null;
  // Who else is here, as they look (their card's "look", until each has an approved sheet to attach).
  const people = im.cast.map((key) => getCharacter(book.id, key)).filter((c) => c?.look).map((c) => `- ${c!.name}: ${c!.look}`).join("\n");
  const prompt = [
    room
      ? "The attached picture is the room where this happens, as it is filmed. Make a NEW film still of the moment below in THAT SAME ROOM: the same furniture, walls, colours and light, and the same camera look. You may move the camera a little to show the moment. Only the people named below; nobody else."
      : `THE PLACE: ${im.place} Only the people named below; nobody else.`,
    `THE MOMENT: ${moment}`,
    HEROINE,
    people ? `THE OTHERS, only if the moment names them. They are REAL LIVING PEOPLE as a film camera would photograph them, with real human proportions: never dolls, puppets, or animated or stop-motion characters. Each casts a shadow:\n${people}` : "",
    STYLE,
  ].filter(Boolean).join("\n\n");
  type Part = { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } };
  type Reply = { candidates?: { content?: { parts?: Part[] } }[] };
  const T0 = Date.now();
  for (const model of MODELS) {
    if (Date.now() - T0 > 36_000) break; // no time left for another model inside her wait
    try {
      const j = await gatewayNative<Reply>(`/models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: "user", parts: [...(room ? [{ inlineData: { mimeType: "image/jpeg", data: room } }] : []), { text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      }, Math.min(35_000, 54_000 - (Date.now() - T0)));
      const part = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data || p.inline_data?.data);
      const d = part?.inlineData ?? part?.inline_data;
      if (!d?.data) throw new Error("no image returned");
      const mime = (d as { mimeType?: string; mime_type?: string }).mimeType ?? (d as { mime_type?: string }).mime_type ?? "image/png";
      console.log(`picture: ${model} in ${Date.now() - T0} ms${room ? ", in the scene's room" : ", no room picture"}`);
      return new Response(new Uint8Array(Buffer.from(d.data, "base64")), { headers: { "Content-Type": mime, "Cache-Control": "no-store" } });
    } catch (e) {
      console.error(`picture: ${model} failed:`, (e as Error).message.slice(0, 160));
    }
  }
  return NextResponse.json({ error: "no picture" }, { status: 502 });
}
