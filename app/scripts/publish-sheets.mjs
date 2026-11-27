// Every made-up person in Sandman and Neverwhere gets the same references Coraline's people have (owner, 2026-11-25:
// "None of the character generated according to the sheet"): the pictures she asks for found no sheet, no front view
// and no written look for anyone outside Coraline, so the painter was given a bare name. From app/:
//   node scripts/publish-sheets.mjs            cut the files and write src/content/looks.json
//   node scripts/publish-sheets.mjs --upload   ... and put sheets/ and figures/ in the media store
// Sources: the approved sheets (characters/<person>/sheet.png; Neverwhere: production/neverwhere-cast.json) and the
// written looks (character-prompts.md for Sandman, the cast record's lock text for Neverwhere). Faces built from the
// owner's and his wife's real photos are never published here (LIKENESS.md).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const APP = join(ROOT, "app");
export const REAL_PHOTO = /(^|-)(aurie|alex)(-|$)|^dream$/;
// Another age or era than the sheet shows, or a group with no one sheet: words only.
// "unity" is the girl of ten (1916): her approved sheet is the woman of eighty-five, so it is published as unity-old's
// (owner's choice, 2026-11-27) and the girl is drawn from words only.
const SKIP = new Set(["unity", "hob-1889", "fates", "endless", "suitors", "croup-vandemar", "nada", "nuala"]);
const SHEET_OF = { "unity-old": "characters/unity/sheet.png" };
// Sandman card key -> its section in character-prompts.md.
const SECTION = { burgess: "3.2", paul: "3.5", lucienne: "3.6", johanna: "3.9", lucifer: "3.11", choronzon: "3.12", dee: "3.13", death: "3.14", destiny: "3.15", desire: "3.16", delirium: "3.18", calliope: "3.23", madoc: "3.24", corinthian: "3.25", rose: "3.26", hob: "3.27", unity: "3.28", lyta: "3.29", destruction: "3.31", matthew: "3.33", orpheus: "3.34", thessaly: "3.35", "daniel-dream": "3.37" };

const bible = readFileSync(join(ROOT, "character-prompts.md"), "utf8");
function sandmanLook(section) {
  const at = bible.indexOf(`### ${section} `);
  if (at < 0) return null;
  // Only this person's own section (2026-11-27: Matthew's has no frame line, so the search ran on into Orphea's and the
  // raven's written look became hers: a picture with him drew a woman).
  const own = bible.slice(at).split(/\r?\n### /)[0];
  const text = own.split(/\[Reference sheet frame\]\r?\n/)[1]?.split(/\r?\n/)[0] ?? "";
  // face, hair, build and clothes; not the actor line, the pose or the mood (those belong to the moment)
  return text.replace(/An original, unknown person[^.]*\.\s*/g, "").replace(/\s*(Posture|Expression):[^.]*\.?/g, "").trim() || null;
}
const nwCast = JSON.parse(readFileSync(join(ROOT, "production", "neverwhere-cast.json"), "utf8")).characters;

// Words already in looks.json stay (the character research of 2026-11-27 put them right against the approved sheets:
// heritage, age, Lyta not pregnant, Death's mark on the left eye); a rerun only adds words for someone who has none.
const LOOKS_FILE = join(APP, "src", "content", "looks.json");
const kept = existsSync(LOOKS_FILE) ? JSON.parse(readFileSync(LOOKS_FILE, "utf8")) : {};
const looks = {};
const made = [];
for (const book of ["sandman", "neverwhere"]) {
  const cards = JSON.parse(readFileSync(join(APP, "src", "content", "characters", `${book}.json`), "utf8"));
  const all = cards.characters ?? cards;
  looks[book] = { ...(kept[book] ?? {}) };
  for (const [key, card] of Object.entries(all)) {
    if (key.startsWith("_") || key === "narrator" || REAL_PHOTO.test(key) || SKIP.has(key)) continue;
    const person = card.person ?? key;
    if (REAL_PHOTO.test(person)) continue;
    const nw = book === "neverwhere" ? nwCast[person] : null;
    const look = book === "sandman" ? (SECTION[person] ? sandmanLook(SECTION[person]) : null) : nw?.lock?.replace(/^[^:]*exactly as in (?:his|her|its|their)(?: approved)? (?:group )?sheet:\s*/, "") ?? null;
    if (look && !looks[book][key]) looks[book][key] = look;
    const src = SHEET_OF[key] ? join(ROOT, SHEET_OF[key]) : nw?.sheet ? join(ROOT, nw.sheet) : join(ROOT, "characters", person, "sheet.png");
    if (!existsSync(src)) { console.log(`  no sheet  ${book}/${key}`); continue; }
    const out = (d) => { const p = join(APP, "public", "clips", book, d, `${key}.jpg`); mkdirSync(dirname(p), { recursive: true }); return p; };
    const meta = await sharp(src).metadata();
    await sharp(src).resize({ width: 1376, withoutEnlargement: true }).jpeg({ quality: 88 }).toFile(out("sheets"));
    // The full-length view: the right panel of the three-view sheet (0.29 of its width, short of the middle panel), without the bottom strip where some sheets print
    // LEFT / CENTRE / RIGHT (Venice drew the sheet's three views as three women: one view only).
    const w = Math.floor(meta.width * 0.29), h = Math.floor(meta.height * 0.95);
    await sharp(src).extract({ left: meta.width - w, top: 0, width: w, height: h }).resize({ height: 768 }).jpeg({ quality: 88 }).toFile(out("figures"));
    made.push(`clips/${book}/sheets/${key}.jpg`, `clips/${book}/figures/${key}.jpg`);
    console.log(`  ok        ${book}/${key}${look ? "" : "  (no written look)"}`);
  }
}
writeFileSync(LOOKS_FILE, JSON.stringify(looks, null, 1) + "\n");
console.log(`${made.length / 2} people; looks for ${Object.values(looks).reduce((n, b) => n + Object.keys(b).length, 0)}`);

if (process.argv.includes("--upload")) {
  const { put } = await import("@vercel/blob");
  for (const f of [join(ROOT, ".env.local"), join(APP, ".env.local")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) { console.error("BLOB_READ_WRITE_TOKEN missing"); process.exit(1); }
  for (const p of made) {
    await put(p, readFileSync(join(APP, "public", p)), { access: "public", token, addRandomSuffix: false, allowOverwrite: true, contentType: "image/jpeg", cacheControlMaxAge: 3600 });
  }
  console.log(`uploaded ${made.length} files`);
}
