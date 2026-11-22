import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getBook } from "@/lib/story/load";
import { readJson } from "@/lib/server/input";

// Her play, kept so it can be read afterwards (owner, 2026-11-22: "I want to keep my chat if not I can't trouble shoot
// the game. The game is suppose to process and understand accumulated input from user to steer the story"). That day
// nothing she had typed could be read back: the server logged none of it and her phone had no cloud save.
//
// Her phone sends what was shown and typed, a few lines at a time (lib/state/playlog.ts): each line with its scene and
// who said it, and after each written beat what the game made of it (what it understood so far, what it marked).
// Each batch is one small file in the game's own store: playlog/<day>/<phone>/<time>-<random>.json. The name ends in
// random letters, so it cannot be guessed, and the list can be read only with the store's own key
// (scripts/play-log.mjs, on the owner's computer). <phone> is a random word her phone made up: it names no one.
export const maxDuration = 15;
const ID = /^[a-z0-9]{8,20}$/;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export async function POST(req: Request) {
  const raw = await readJson(req);
  const id = clean(raw?.id, 20), book = clean(raw?.book, 40);
  const entries = (Array.isArray(raw?.entries) ? raw.entries : []).slice(0, 80)
    .map((e: unknown) => { const o = (e && typeof e === "object" ? e : {}) as Record<string, unknown>; return { t: Number.isFinite(o.t) ? Number(o.t) : Date.now(), scene: clean(o.scene, 20), who: clean(o.who, 60), text: clean(o.text, 2000) }; })
    .filter((e: { text: string }) => e.text);
  if (!ID.test(id) || !getBook(book) || !entries.length) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "no store here" }, { status: 503 }); // the owner's computer
  const now = new Date().toISOString();
  try {
    await put(`playlog/${now.slice(0, 10)}/${id}/${now.slice(11, 23).replace(/[:.]/g, "")}.json`, JSON.stringify({ id, book, at: now, entries }), { access: "public", addRandomSuffix: true, contentType: "application/json" });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("playlog: not kept:", (e as Error).message.slice(0, 120));
    return NextResponse.json({ error: "not kept" }, { status: 502 });
  }
}
