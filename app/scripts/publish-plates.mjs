// Every scene where she can talk or play freely needs the EMPTY picture of its place (clips/<book>/plates/<name>.jpg),
// named in src/content/plates.json. Without one, Venice is handed a dressed figure alone and keeps the clothes on, and
// our own check then throws the picture away (owner's play, 2026-12-02, the theatre: two waits of 70 to 80 s, "The
// picture would not come"; owner: "I cannot believe your words until I see permanent fix"). From app/:
//   node scripts/publish-plates.mjs            write plates.json and cut the pictures into public/clips
//   node scripts/publish-plates.mjs --upload   ... and put them in the media store
//   node scripts/publish-plates.mjs --check    change nothing; exit 1 when a scene has neither a plate nor a named reason
// Where a plate comes from: the scene's own shot record (books/<book>/shots.json: the place of its last still), else
// the table below. A scene with no approved empty picture is NAMED in "_none" with its reason, and the picture route
// draws it from the person's sheet and the place in words (api/picture: no plate). check-story runs --check.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const APP = resolve(dirname(fileURLToPath(import.meta.url)), ".."); // the app folder itself: on Vercel it is /vercel/path0, not <root>/app
const FILE = join(APP, "src", "content", "plates.json");
const KEY = { neverwhere: "nw", coraline: "cr", sandman: "" };

// By hand, where no shot record says it (looked at, 2026-12-02: each is the place with nobody in it).
const HAND = {
  sandman: {
    "1.2": "cellar-1916", "1.4z": "cellar-1916", "1.4m": "cellar-1970s", "1.5k": "cellar-1988", "1.5": "cellar-1988", "1.6": "cellar-1988",
    "2.1": "library", "3.0": "library", "6.0": "library", "2.2": "crossroads", "2.3": "london-rain", "2.4": "rachel-room",
    "2.6": "hell-arena", "2.7": "hell-arena", "2.8": "hell-arena", "2.12": "park", "3.2": "convocation", "4.1": "hell-empty",
    "4.2": "suitors-hall", "4.3": "suitors-hall", "5.1": "madoc-room", "5.2a": "convention", "5.2b": "boarding-house", "5.2c": "boarding-house",
    "5.3c": "tavern-1989", "6.1": "false-house", "6.3": "orpheus-shrine", "6.5": "orpheus-shrine", "6.4": "destruction-island",
    "7.2": "witch-crossroads", "7.4": "palace-crumbling",
  },
  neverwhere: { "0.2": "library" },
  coraline: { "0.1": "library" },
};
// A plate another book owns: <book>/<name> -> its file under assets/plates.
const SOURCE = { library: "assets/plates/library-hub/plate.png" };
// No approved empty picture of the place exists (its plate has people in it, or was never drawn).
const NONE = {
  sandman: {
    "1.3": "Unity's dream: no plate drawn", "1.3a": "Alex's dream garden: no plate drawn", "2.4b": "the street at dawn: no plate drawn",
    "2.5": "Nada's cell: no plate drawn", "2.10": "inside the ruby: no plate drawn", "2.11": "the diner's plate has its people in it",
    "3.1": "Destiny's garden plate has Destiny in it", "5.1b": "Madoc's study: no plate drawn", "5.1c": "Madoc's roof: no plate drawn",
    "5.2e": "Rose's room: no plate drawn", "5.2d": "Desire's red room: no plate drawn", "5.3b": "the tavern of 1889: no plate drawn",
    "6.2p": "the hall of the Dreaming: no plate drawn", "6.2y": "Delirium's realm: no plate drawn", "6.5d": "Orphea's dream: no plate drawn",
    "7.1b": "Lyta's door: no plate drawn", "7.5": "the throne room's plate has people in it", "fin-dream": "the throne room's plate has people in it",
  },
  coraline: { "3.8": "behind the mirror: the cupboard's plate is seen from outside it" },
};

const source = (book, name) => join(ROOT, SOURCE[name] ?? `assets/plates/${KEY[book] ? `${KEY[book]}-` : ""}${name}/plate.png`);

/** Every scene of a book that needs a plate (a talk or free play that stays in one place), with what it has. */
export function platesFor(book, bookJson, shots, had = {}) {
  const out = { plates: {}, none: {}, missing: [] };
  for (const [id, s] of Object.entries(bookJson.scenes)) {
    if (!(s.imagine || s.conversation)) continue;
    if ((s.imagine?.roam ?? []).some((k) => bookJson.places?.[k])) continue; // she roams: each place names its own
    const still = [...s.beats].reverse().find((b) => b.still)?.still;
    const place = had[id] ?? HAND[book]?.[id] ?? (shots?.[still] ?? Object.values(shots ?? {}).reverse().find((x) => x.scene === id && x.place))?.place;
    if (NONE[book]?.[id]) out.none[id] = NONE[book][id];
    else if (place) out.plates[id] = place;
    else out.missing.push(id);
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes("--check");
  const was = JSON.parse(readFileSync(FILE, "utf8"));
  const next = { _: was._, _none: {} };
  const cut = [], bad = [];
  for (const book of ["sandman", "neverwhere", "coraline"]) {
    const bookJson = JSON.parse(readFileSync(join(APP, "src", "content", "books", book, "book.json"), "utf8"));
    const shotsFile = join(APP, "src", "content", "books", book, "shots.json");
    const shots = existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, "utf8")).shots : null;
    const r = platesFor(book, bookJson, shots, was[book] ?? {});
    for (const id of r.missing) bad.push(`${book} ${id}: no plate and no reason named (add it to HAND or NONE in scripts/publish-plates.mjs)`);
    if (check) {
      for (const [id, name] of Object.entries(r.plates)) if (was[book]?.[id] !== name) bad.push(`${book} ${id}: plates.json does not name its place (${name}); run node scripts/publish-plates.mjs --upload`);
      for (const id of Object.keys(r.none)) if (!was._none?.[book]?.[id]) bad.push(`${book} ${id}: not named in plates.json "_none"; run node scripts/publish-plates.mjs`);
      const dir = join(APP, "public", "clips", book, "plates");
      if (existsSync(dir)) for (const name of new Set(Object.values(r.plates))) if (!existsSync(join(dir, `${name}.jpg`))) bad.push(`${book}: plates/${name}.jpg is not cut; run node scripts/publish-plates.mjs --upload`);
      continue;
    }
    next[book] = Object.fromEntries(Object.entries(r.plates).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
    if (Object.keys(r.none).length) next._none[book] = r.none;
    for (const name of new Set(Object.values(r.plates))) {
      const to = join(APP, "public", "clips", book, "plates", `${name}.jpg`);
      if (existsSync(to)) continue;
      const from = source(book, name);
      if (!existsSync(from)) { bad.push(`${book}: no file for plate "${name}" (${from})`); continue; }
      cut.push({ from, to, path: `clips/${book}/plates/${name}.jpg` });
    }
  }
  if (bad.length) { console.error(bad.map((b) => `✗ ${b}`).join("\n")); process.exit(1); }
  if (check) { console.log("✓ every talk and free-play scene names its empty place, or the reason it has none"); process.exit(0); }
  const sharp = (await import("sharp")).default;
  for (const c of cut) { mkdirSync(dirname(c.to), { recursive: true }); await sharp(c.from).resize({ width: 1280 }).jpeg({ quality: 88 }).toFile(c.to); }
  next._ = `${String(was._).split(" Written by ")[0]} Written by scripts/publish-plates.mjs; "_none" names the scenes with no approved empty picture and why.`;
  writeFileSync(FILE, `${JSON.stringify(next, null, 1).replace(/\n {2,}/g, " ").replace(/\n }/g, " }")}\n`);
  console.log(`${Object.values(next).filter((v) => typeof v === "object").length - 1} books; ${cut.length} pictures cut`);
  if (process.argv.includes("--upload")) {
    const { put } = await import("@vercel/blob");
    for (const f of [join(ROOT, ".env.local"), join(APP, ".env.local")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) { console.error("BLOB_READ_WRITE_TOKEN missing"); process.exit(1); }
    for (const c of cut) await put(c.path, readFileSync(c.to), { access: "public", token, addRandomSuffix: false, allowOverwrite: true, contentType: "image/jpeg", cacheControlMaxAge: 3600 });
    console.log(`uploaded ${cut.length} pictures`);
  }
}
