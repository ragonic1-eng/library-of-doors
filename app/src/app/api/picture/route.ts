import { NextResponse } from "next/server";
import { getBook, getCharacter } from "@/lib/story/load";
import { gatewayNative, mockMode } from "@/lib/server/gateway";
import { after } from "next/server";
import { charge, spend } from "@/lib/server/budget";
import { cleanString, readJson } from "@/lib/server/input";

// A picture of a moment she imagined (plan-coraline.md, section 5), made on request from the words of one written
// beat. It is made in the game's own film look and in the scene's own room: the room's picture goes to the model as
// the reference, so a made-up moment looks like the same world as the filmed one (owner, 2026-11-12: the first live
// pictures were ink drawings and "looked like a different world"). Her face is never shown here: the likeness audit
// (LIKENESS.md) runs on the owner's computer, not on the live site, so a face made while she plays could not be
// checked. She is seen from behind or in silhouette. Measured 2026-11-12: about 0.009 yuan a picture, plus about 0.003 for
// the gate below; six a book for now, and never past the day's or month's cap (lib/server/budget.ts).
//
// THE STYLE GATE (owner, 2026-11-12: "is there something I can build to make sure whatever user generated are still in
// the same style?"): before a picture is shown, a vision model sees it beside the room's own picture and answers fixed
// yes/no questions: photographic, same room, same light, real people (the buttons allowed), her face hidden, no
// lettering, no stray limbs. A picture that fails is made again once on the next model; if that fails too, no picture
// is shown. Tried on the day's pictures before it was built: it refused the ink drawings and the doll-faced one and
// passed the one that matched.
export const maxDuration = 60;
// Measured 2026-11-12 with the room attached: 15 to 23 s on each of these; both kept the room.
const MODELS = (process.env.MODEL_IMAGE_LIVE ?? "gemini-3.1-flash-lite-image,gemini-3.1-flash-image").split(",").map((m) => m.trim()).filter(Boolean);
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");
const GATE_MODEL = process.env.MODEL_PICTURE_GATE ?? "gemini-3-flash";

const GATE = `You are checking a picture made for a film-like game. The FIRST image is the room as the game films it. The SECOND image is a new picture that must look like another frame of the same film in that same room. Answer each question with true or false, strictly. Reply with ONLY a JSON object with these keys:
"photographic": is the second image a photorealistic film still (true), or a drawing, painting, cartoon, comic, 3D render or animation (false)?
"same_room": is the second image clearly set in the same room as the first (same furniture, walls, colours)?
"same_light": does the second image have the same lighting and colour mood as the first?
"people_real": in this story some people have black buttons sewn over their eyes ON PURPOSE; ignore the buttons. Apart from the buttons, does every person have a real human face, skin and body as a camera would photograph them (true), or does anyone look like a doll, a puppet, a porcelain or painted mask, or an animated or stop-motion character (false)? If there are no people, true.
"heroine_face_hidden": the woman in the blue hooded coat must be seen only from behind or in silhouette. Is her face hidden? If she is not in the picture, true.
"no_text": is the second image free of any lettering, captions, borders or watermarks?
"no_stray_parts": is the second image free of extra or floating hands, arms or duplicated people?`;

/** The gate's verdict: the names of the questions the picture failed; [] when it passes. Null when the gate could not look
 *  (then the picture is shown: a dead gate must not stop the game). */
async function gate(room: string | null, picture: string, mime: string): Promise<string[] | null> {
  try {
    const j = await gatewayNative<{ candidates?: { content?: { parts?: { text?: string }[] } }[] }>(`/models/${encodeURIComponent(GATE_MODEL)}:generateContent`, {
      contents: [{ role: "user", parts: [...(room ? [{ inlineData: { mimeType: "image/jpeg", data: room } }] : []), { inlineData: { mimeType: mime, data: picture } }, { text: room ? GATE : GATE.replace("The FIRST image is the room as the game films it. The SECOND image", "The image").replace(/second image/g, "image") }] }],
    }, 20_000);
    const text = (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
    const v = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, unknown>;
    return Object.entries(v).filter(([k, ok]) => !ok && (room || !["same_room", "same_light"].includes(k))).map(([k]) => k);
  } catch (e) {
    console.error("picture gate could not look:", (e as Error).message.slice(0, 120));
    return null;
  }
}

// The Style Bible's realism block (character-prompts.md, section 1), as every still of the game is made.
const STYLE = "Photorealistic cinematic film still, indistinguishable from a photograph. Shot on a full-frame cinema camera with a 50mm anamorphic lens at f/2.0, shallow depth of field. Natural skin, fabric with real weave, creases and dust. Motivated practical lighting only, soft falloff, deep shadows that still hold detail. Muted desaturated palette, cool shadows, one warm accent source. Fine 35mm film grain, slight halation around highlights. 16:9. No text, no watermark. Not a cartoon, not an illustration, not a painting.";
const HEROINE = "THE HEROINE, if she is in the picture at all: an adult woman with dark shoulder-length hair in a blue hooded coat, seen ONLY from behind or as a dark silhouette, once, as one whole figure: no extra hands or arms reaching into the frame. Her face is never visible, not even in a mirror or a reflection. She never has buttons for eyes.";

// The room's picture and the approved sheets, kept between requests (a few hundred kilobytes each; a book has a handful).
// An approved sheet lives at clips/<book>/sheets/<character>.jpg (uploaded with the clips); a character without one is
// described in words from their card instead, and their face will drift until the sheet is approved.
const pictures = new Map<string, string | null>();
async function picture(url: string): Promise<string | null> {
  if (pictures.has(url)) return pictures.get(url) ?? null;
  const data = await fetch(url, { signal: AbortSignal.timeout(8000) }).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()).toString("base64") : null)).catch(() => null);
  if (data) pictures.set(url, data); // a miss is tried again next time: the picture may not be uploaded yet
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
  const budget = await spend();
  if (budget.over) { console.log(`picture: not made, ${budget.reason}`); return NextResponse.json({ error: "capped", reason: budget.reason }, { status: 429 }); }

  // The scene's last still is the room she is standing in.
  const still = [...scene.beats].reverse().find((b) => b.still)?.still;
  const base = `${CLIP_BASE.startsWith("http") ? CLIP_BASE : new URL(req.url).origin + CLIP_BASE}/${book.id}`;
  const room = still ? await picture(`${base}/stills/${still}.jpg`) : null;
  // Who else is here: the approved sheet of each, attached (the only thing that holds a face), else their card's look.
  const cast = await Promise.all(im.cast.map(async (key) => ({ key, card: getCharacter(book.id, key), sheet: await picture(`${base}/sheets/${key}.jpg`) })));
  const attached = cast.filter((c) => c.sheet && c.card);
  const described = cast.filter((c) => !c.sheet && c.card?.look).map((c) => `- ${c.card!.name}: ${c.card!.look}`).join("\n");
  // Each attached picture is named, in order, so the model never mixes a sheet up with the room.
  const parts: ({ inlineData: { mimeType: string; data: string } } | { text: string })[] = [];
  if (room) { parts.push({ text: "PICTURE 1: the room where this happens, as it is filmed." }, { inlineData: { mimeType: "image/jpeg", data: room } }); }
  attached.forEach((c, i) => parts.push({ text: `PICTURE ${(room ? 2 : 1) + i}: the reference sheet of ${c.card!.name}: this exact person, face, hair, build and clothes, from three sides.` }, { inlineData: { mimeType: "image/jpeg", data: c.sheet! } }));
  const prompt = [
    room
      ? "Make a NEW film still of the moment below in the room of PICTURE 1: the same furniture, walls, colours and light, and the same camera look. You may move the camera a little to show the moment. Only the people named below; nobody else."
      : `THE PLACE: ${im.place} Only the people named below; nobody else.`,
    `THE MOMENT: ${moment}`,
    HEROINE,
    attached.length ? `THE OTHERS, only if the moment names them: ${attached.map((c) => `${c.card!.name} is the person in their reference sheet, the same face and clothes exactly`).join("; ")}. They are REAL LIVING PEOPLE as a film camera would photograph them, with real human proportions: never dolls, puppets, or animated or stop-motion characters.` : "",
    described ? `ALSO HERE, only if the moment names them, real living people as a camera would photograph them:\n${described}` : "",
    STYLE,
  ].filter(Boolean).join("\n\n");
  type Part = { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } };
  type Reply = { candidates?: { content?: { parts?: Part[] } }[] };
  const T0 = Date.now();
  for (const model of MODELS) {
    if (Date.now() - T0 > 30_000) break; // no time left for another picture and its gate inside her wait
    try {
      const j = await gatewayNative<Reply>(`/models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: "user", parts: [...parts, { text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      }, Math.min(30_000, 50_000 - (Date.now() - T0)));
      const part = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data || p.inline_data?.data);
      const d = part?.inlineData ?? part?.inline_data;
      if (!d?.data) throw new Error("no image returned");
      const mime = (d as { mimeType?: string; mime_type?: string }).mimeType ?? (d as { mime_type?: string }).mime_type ?? "image/png";
      const made = Date.now() - T0;
      after(() => charge("picture")); // counted against the cap whether or not the gate lets it through
      const failed = await gate(room, d.data, mime);
      if (failed?.length) { console.log(`picture: ${model} refused by the gate (${failed.join(", ")}) at ${Date.now() - T0} ms`); continue; }
      console.log(`picture: ${model} in ${made} ms${room ? ", in the scene's room" : ", no room picture"}, ${attached.length} sheet(s), ${failed ? "passed the gate" : "gate could not look"} at ${Date.now() - T0} ms`);
      return new Response(new Uint8Array(Buffer.from(d.data, "base64")), { headers: { "Content-Type": mime, "Cache-Control": "no-store" } });
    } catch (e) {
      console.error(`picture: ${model} failed:`, (e as Error).message.slice(0, 160));
    }
  }
  return NextResponse.json({ error: "no picture" }, { status: 502 });
}
