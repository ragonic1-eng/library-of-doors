// The young doubles' sheets, one actress each (2026-12-03). Their approved sheet (characters/other-spink-forcible/
// sheet.png) is ONE picture of both actresses side by side, and it was published as both sheets/young-spink.jpg and
// sheets/young-forcible.jpg. The live pictures cut a person's face from the left third of their sheet (the close view
// of a three-view sheet), so Young Miss Forcible's "face" was a slice of Young Miss Spink's body: she came out with a
// bob, or a stranger's face, and the picture failed its "wrong person" check. Each gets her own three-view sheet here,
// close / medium / full, cut from her own side of the approved picture: nothing of the other actress in it.
//   node scripts/split-doubles-sheet.mjs            write public/clips/coraline/sheets/young-*.jpg
//   node scripts/split-doubles-sheet.mjs --upload   ... and put them in the media store
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const APP = join(ROOT, "app");
const SRC = join(ROOT, "characters", "other-spink-forcible", "sheet.png"); // 1376 x 768: Spink left, Forcible right
// Where each actress stands in the approved picture: her head's centre, her body's centre, and the full view's centre (x; Forcible's is moved right, clear of Spink's shoulder), in its pixels.
export const DOUBLES = { "young-spink": { head: 509, body: 472, full: 472 }, "young-forcible": { head: 846, body: 846, full: 905 } };
const W = 1376, H = 768, PW = Math.floor(W / 3); // three panels, as every other sheet

export async function sheetOf(key) {
  const at = DOUBLES[key];
  const panel = async (cx, w, top) => {
    const h = Math.round(w * H / PW), left = Math.max(0, Math.min(W - w, Math.round(cx - w / 2)));
    return sharp(SRC).extract({ left, top, width: w, height: Math.min(h, H - top) }).resize({ width: PW, height: H, fit: "cover" }).toBuffer();
  };
  const tiles = [await panel(at.head, 220, 30), await panel(at.body, 330, 20), await panel(at.full, PW, 0)];
  return sharp({ create: { width: W, height: H, channels: 3, background: "#3a3a3a" } }).composite(tiles.map((input, i) => ({ input, left: i * PW, top: 0 }))).jpeg({ quality: 88 }).toBuffer();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const made = [];
  for (const key of Object.keys(DOUBLES)) {
    const path = `clips/coraline/sheets/${key}.jpg`;
    await sharp(await sheetOf(key)).toFile(join(APP, "public", path));
    made.push(path);
    console.log(`wrote ${path}`);
  }
  if (process.argv.includes("--upload")) {
    for (const f of [join(ROOT, ".env.local"), join(APP, ".env.local")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) { console.error("BLOB_READ_WRITE_TOKEN missing"); process.exit(1); }
    const { put } = await import("@vercel/blob");
    for (const path of made) {
      await put(path, readFileSync(join(APP, "public", path)), { access: "public", token, addRandomSuffix: false, allowOverwrite: true, contentType: "image/jpeg", cacheControlMaxAge: 3600 });
      console.log(`uploaded ${path}`);
    }
  }
}
