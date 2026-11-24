#!/usr/bin/env node
// Episode 1 image generator for The Library of Doors.
//
// Reads every prompt from ../character-prompts.md (the single source of truth),
// assembles it with the frozen Style Bible, attaches reference images where needed,
// and saves numbered candidates for review. Nothing is ever overwritten.
//
// Usage (from the app folder):
//   npm run gen -- list                 show every job and whether it is ready
//   npm run gen -- sheets [--dry]       character reference sheets
//   npm run gen -- portraits [--dry]    hero portraits (need approved sheets)
//   npm run gen -- plates [--dry]       location plates
//   npm run gen -- expressions [--dry]  six-emotion sheets (need approved sheets)
//   npm run gen -- poses [--dry]        six-action sheets (need approved sheets)
//   npm run gen -- one <job-id> [--dry] a single job, e.g. one aurie-sheet
//   add  --n 2        candidates per job (default 2)
//   add  --via openai to use /v1/images instead of Gemini generateContent
//
// Approving: copy the candidate you like to the job's "approved" path (printed by `list`),
// or just tell Claude which file you picked.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { slowFetch } from "./slow-fetch.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", ".."); // project root (EBOOK)
const PROMPTS = join(ROOT, "character-prompts.md");

// ---------- env ----------
// app/.env.local first: the first file to set a value wins, and the root .env holds an old gateway key that the image
// route answers with a 502 (every image job failed that way on 2026-11-07, looking like a gateway outage).
for (const f of [join(ROOT, "app", ".env.local"), join(ROOT, ".env")]) {
  if (existsSync(f)) {
    try { process.loadEnvFile(f); } catch { /* ignore malformed lines */ }
  }
}
const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const KEY = process.env.INFISTAR_API_KEY ?? "";
const GEMINI_MODEL = process.env.MODEL_IMAGE_GEMINI ?? "gemini-3-pro-image";
// Ranked backups, tried in order when a model's gateway channel is down (same request format).
const GEMINI_MODELS = [...new Set([GEMINI_MODEL, ...(process.env.MODEL_IMAGE_FALLBACK ?? "gemini-3.1-flash-image,gemini-nano-banana-2.1,gemini-3-pro-image").split(",").map((m) => m.trim()).filter(Boolean)])];
/** The gateway has no working channel for this model right now: retrying it is pointless, try the next one. */
const channelDown = (status, body) => status === 404 || /no available channel|model_not_found|不在当前供应目录/i.test(body);
const OPENAI_MODEL = process.env.MODEL_IMAGE ?? "gemini-nano-banana-2.1";
const OPENAI_DEFAULT = OPENAI_MODEL;

// ---------- args ----------
const argv = process.argv.slice(2);
const cmd = argv[0] ?? "list";
const dry = argv.includes("--dry");
const via = argv.includes("--via") ? argv[argv.indexOf("--via") + 1] : "gemini";
const perJob = argv.includes("--n") ? Math.max(1, parseInt(argv[argv.indexOf("--n") + 1], 10) || 2) : 2;
// --ref <path> (repeatable): extra reference images appended to the job's own, e.g. a candidate that already looks right.
const extraRefs = argv.flatMap((a, i) => (a === "--ref" && argv[i + 1] ? [resolve(process.cwd(), argv[i + 1])] : []));
// --note "<text>": an extra instruction appended to the prompt for this run only.
const runNote = argv.includes("--note") ? argv[argv.indexOf("--note") + 1] : "";
// Likeness gate (tools/face_score.py, OpenCV SFace, runs locally and free):
// --min 0.5 keeps generating (up to --tries) until a candidate of a real person scores at least that.
const minScore = argv.includes("--min") ? Number(argv[argv.indexOf("--min") + 1]) : null;
const maxTries = argv.includes("--tries") ? Math.max(1, parseInt(argv[argv.indexOf("--tries") + 1], 10) || 4) : 4;

// ---------- prompt extraction ----------
const md = readFileSync(PROMPTS, "utf8").split(/\r?\n/);

/** First fenced code block after the first line matching `label`, searched from the first line matching `section`. */
function block(section, label) {
  const s = md.findIndex((l) => l.startsWith(section));
  if (s < 0) throw new Error(`section not found: ${section}`);
  let i = label ? md.findIndex((l, k) => k > s && l.startsWith(label)) : s;
  if (i < 0) throw new Error(`label not found under ${section}: ${label}`);
  while (i < md.length && !md[i].startsWith("```")) i++;
  const start = ++i;
  while (i < md.length && !md[i].startsWith("```")) i++;
  return md.slice(start, i).join("\n").trim();
}

const STYLE_FULL = block("## 1. The Style Bible");
// Images do not need the video-only motion block.
const STYLE = STYLE_FULL.replace(/=== MOTION[^\n]*\n[\s\S]*?(?=\n=== )/, "").replace(/\n{3,}/g, "\n\n").trim();
const FRAME = block("## 3. Characters");

function assemble(raw, extra = "") {
  return (raw.replace("[Reference sheet frame]", FRAME).replace("[Style Bible]", STYLE) + (extra ? `\n${extra}` : "")).trim();
}

// ---------- jobs ----------
const C = (id) => join(ROOT, "characters", id);
const P = (id) => join(ROOT, "assets", "plates", id);

/** @type {{id:string, group:string, dir:string, approved:string, prompt:()=>string, refs:string[]}[]} */
const jobs = [];
function character(id, section, sheetLabel, portraitLabel, sheetRefs = []) {
  jobs.push({ id: `${id}-sheet`, group: "sheets", dir: join(C(id), "candidates"), approved: join(C(id), "sheet.png"), prompt: () => assemble(block(section, sheetLabel)), refs: sheetRefs });
  jobs.push({ id: `${id}-portrait`, group: "portraits", dir: join(C(id), "candidates"), approved: join(C(id), "portrait.png"), prompt: () => assemble(block(section, portraitLabel)), refs: [join(C(id), "sheet.png")] });
}

// Charmaine's four most consistent face crops (see tools/face_score.py); they lead every Aurie image.
const AURIE_FACES = ["face-4.jpg", "face-6.jpg", "face-5.jpg", "face.jpg"].map((f) => join(C("dream"), f));
character("aurie", "### 3.1", "**Reference sheet, Aurie", "**Hero portrait, your wife as Dream", AURIE_FACES);
{ const p = jobs.find((j) => j.id === "aurie-portrait"); p.refs = [...AURIE_FACES, ...p.refs]; }
character("burgess", "### 3.2", "**Reference sheet:**", "**Hero portrait");
character("alex-young", "### 3.3", "**Reference sheet", "**Hero portrait", [join(C("alex"), "photo.jpg"), join(C("alex"), "photo-2.jpg")]);
character("alex-old", "### 3.4", "**Reference sheet", "**Hero portrait", [join(C("alex"), "photo.jpg"), join(C("alex"), "photo-2.jpg")]);
character("paul", "### 3.5", "**Reference sheet:**", "**Hero portrait");
character("lucienne", "### 3.6", "**Reference sheet:**", "**Hero portrait");
character("guard", "### 3.7", "**Reference sheet:**", "**Hero portrait");
// Episode 2 cast: reference sheets only (they appear in keyframes and stills, never in a portrait gallery).
for (const [id, section] of [["fates", "### 3.8"], ["johanna", "### 3.9"], ["rachel", "### 3.10"], ["lucifer", "### 3.11"], ["choronzon", "### 3.12"], ["dee", "### 3.13"], ["death", "### 3.14"], ["destiny", "### 3.15"], ["desire", "### 3.16"], ["despair", "### 3.17"], ["delirium", "### 3.18"], ["norse", "### 3.19"], ["azazel", "### 3.20"], ["faerie", "### 3.21"], ["angels", "### 3.22"], ["calliope", "### 3.23"], ["madoc", "### 3.24"], ["corinthian", "### 3.25"], ["rose", "### 3.26"], ["hob", "### 3.27"], ["unity", "### 3.28"], ["lyta", "### 3.29"], ["hector", "### 3.30"], ["destruction", "### 3.31"], ["barnabas", "### 3.32"], ["matthew", "### 3.33"], ["orpheus", "### 3.34"], ["thessaly", "### 3.35"], ["daniel", "### 3.36"], ["daniel-dream", "### 3.37"], ["kindly", "### 3.38"], ["alex-child", "### 3.39"]]) {
  const refs = id === "unity" ? [join(ROOT, "assets", "keyframes", "sandman", "1.3d", "keyframe.png")]
    : id === "kindly" ? [join(C("fates"), "sheet.png")]
    : id === "daniel" ? [join(C("lyta"), "sheet.png"), join(C("hector"), "sheet.png")]
    : id === "daniel-dream" ? [join(C("daniel"), "sheet.png")] : [];
  jobs.push({ id: `${id}-sheet`, group: "sheets", dir: join(C(id), "candidates"), approved: join(C(id), "sheet.png"), prompt: () => assemble(block(section, "**Reference sheet")), refs });
}

// Neverwhere cast (character-prompts.md §3n): its own groups (nw-sheets, nw-angles) so a Sandman run never touches it.
// Tier A: head angles + turnaround; tier B: one of them; tier C: the sheet only.
const AURIE_NOW = [...AURIE_FACES, ...["photo-18.jpg", "photo-11.jpg", "photo-14.jpg"].map((f) => join(C("dream"), f))];
// Her real smiles and laugh (owner's photos, 2026-10-24): attached whenever a picture of her smiles or laughs, so the
// model copies her own smile (teeth, cheeks, eyes) instead of inventing one. Each scores 0.56 to 0.72 against her set;
// photo-24 (heavy makeup, 0.48) and photo-26 (looking up) are kept on disk but left out so the face does not blur.
const AURIE_SOFT_SMILE = ["photo-23.jpg"].map((f) => join(C("dream"), f));
const AURIE_SMILE = ["photo-9.jpg", "photo-13.jpg", "photo-25.jpg", "photo-27.jpg"].map((f) => join(C("dream"), f));
const AURIE_LAUGH = ["photo-28.jpg", "photo-20.jpg"].map((f) => join(C("dream"), f));
const NW_CAST = [
  ["aurie-mayhew", "N01", "A"], ["door", "N02", "A"], ["marquis", "N03", "A"], ["hunter", "N04", "A"], ["croup", "N05", "A"],
  ["vandemar", "N06", "A"], ["islington", "N07", "A"], ["lamia", "N08", "A"], ["anaesthesia", "N09", "A"], ["oldbailey", "N10", "A"],
  ["abbot", "N11", "A"], ["jessica", "N12", "A"], ["earl", "N13", "A"], ["ratspeaker", "N14", "turnaround"], ["varney", "N15", "turnaround"],
  ["sable", "N16", "turnaround"], ["beast", "N17", "turnaround"], ["gary", "N18", "heads"], ["oldwoman", "N19", "C"], ["tooley", "N20", "C"],
  ["iliaster", "N21", "C"], ["ross", "N22", "C"], ["lear", "N23", "C"], ["serpentine", "N24", "C"], ["hammersmith", "N25", "C"],
  ["fuliginous", "N26", "C"], ["portico", "N27", "C"], ["rat", "N28", "C"], ["nw-props", "N29", "C"],
  ["arch-family", "N30", "C"], ["compgirl", "N31", "heads"], ["stockton", "N32", "C"], ["weasel", "N33", "C"], ["misswhiskers", "N34", "C"], ["ruislip", "N35", "C"],
];
for (const [id, n] of NW_CAST) {
  const refs = id === "aurie-mayhew" ? AURIE_NOW : id === "portico" || id === "arch-family" ? [join(C("door"), "sheet.png")] : [];
  jobs.push({ id: `${id}-sheet`, group: "nw-sheets", dir: join(C(id), "candidates"), approved: join(C(id), "sheet.png"), prompt: () => assemble(block(`### ${n}`, id === "nw-props" ? "**Prop sheet" : id === "arch-family" ? "**Group sheet" : "**Reference sheet")), refs });
}

// Coraline cast (character-prompts.md section 3a-C, C03 on): its own group, cr-sheets. A copy waits for the sheet of
// the person it copies (the young Spink and Forcible, the other Mr Bobo), and the real parents are drawn from the
// approved other parents, who were copied from them.
const CR = (id) => [join(C(id), "sheet.png"), join(C(id), "sheet.jpg")].find((f) => existsSync(f)) ?? join(C(id), "sheet.png");
const CR_CAST = [
  ["aurie-coraline", "C03", "**Reference sheet", () => AURIE_NOW],
  ["mother", "C04", "**Reference sheet", () => [CR("other-mother")]],
  ["father", "C05", "**Reference sheet", () => [CR("other-father")]],
  ["cat", "C06", "**Reference sheet", () => []],
  ["spink", "C07", "**Reference sheet", () => []],
  ["forcible", "C08", "**Reference sheet", () => []],
  ["other-spink-forcible", "C09", "**Group sheet", () => [CR("spink"), CR("forcible")]],
  ["bobo", "C10", "**Reference sheet", () => []],
  ["other-bobo", "C11", "**Reference sheet", () => [CR("bobo")]],
  ["dogs", "C12", "**Reference sheet", () => [1, 2, 4, 5, 3].map((n) => join(C("dogs"), `photo-${n}.jpg`))], // the owner's own dog
  ["rats", "C13", "**Group sheet", () => []],
  // Part Two (plan-coraline-part-two.md, 2026-11-24): the ghosts behind the mirror, grown people; her father young.
  ["ghosts", "C14", "**Group sheet", () => []],
  ["young-father", "C15", "**Reference sheet", () => [CR("father")]],
];
for (const [id, n, label, refs] of CR_CAST) {
  jobs.push({ id: `${id}-sheet`, group: "cr-sheets", dir: join(C(id), "candidates"), approved: join(C(id), "sheet.png"), prompt: () => assemble(block(`### ${n}`, label)), get refs() { return refs(); } });
}

// Places (owner's rules 15 and 16): one empty reference plate per environment, built from a book's cast record (its
// locked look and size anchors), so every still and clip set there shows the same place at the same scale. Neverwhere
// (`nw-places`) and Coraline (`cr-places`) share this; the jobs are `<key>-place-<id>` in assets/plates/<key>-<id>/.
const NW_CAST_FILE = join(ROOT, "production", "neverwhere-cast.json");
const CR_CAST_FILE = join(ROOT, "production", "coraline-cast.json");
function placeJobs(key, castFile, title) {
  if (!existsSync(castFile)) return;
  const places = JSON.parse(readFileSync(castFile, "utf8")).places ?? {};
  for (const [id, pl] of Object.entries(places)) {
    if (pl.reuse) continue; // a plate from an earlier book (or a picture already in the game), approved there
    // `like` (Coraline, story map pillar 3): a room and the other mother's copy of it are one room, so the plate of
    // one is drawn with the other's plate as its reference; it waits until that plate exists.
    const like = pl.like && places[pl.like] ? join(ROOT, places[pl.like].plate ?? `assets/plates/${key}-${pl.like}/plate.png`) : null;
    jobs.push({
      id: `${key}-place-${id}`, group: `${key}-places`, dir: join(P(`${key}-${id}`), "candidates"), approved: join(P(`${key}-${id}`), "plate.png"),
      prompt: () => `${like ? `Reference image: the plate of ${places[pl.like].name}. This is the SAME place: keep its architecture, its furniture and where everything stands exactly, and change only what the description below says is different.\n` : ""}Location reference plate for an illustrated film of ${title}: ${pl.name}. A wide establishing shot of the empty set, no people and no animals, camera at a standing adult's eye level (about 1.6 m), so the set's true size reads at once.
${pl.look}
SCALE (critical): ${pl.scale} Doors, steps, railings and furniture at real-world sizes for adult people.
One single cinematic photograph in 16:9, never a collage, grid or split screen, no text.
${STYLE}`,
      refs: like ? [like] : [],
    });
  }
}
placeJobs("nw", NW_CAST_FILE, "Neverwhere");
placeJobs("cr", CR_CAST_FILE, "Coraline");

// Keyframes and stills, one job group per batch (Neverwhere: nw-A = Prologue to 3, nw-B = 4 to 6, ...; Coraline: cr-A
// to cr-D). Every prompt is assembled from the book's cast record and shot list: the approved sheet and lock text of
// each person in frame (Aurie's real face photographs first), her look for that scene, the approved place plate, the
// shot's composition, the place's locked look and its scale line. A shot whose place or people are not approved yet has
// a missing reference, so it waits instead of running. A shot with "model" set is drawn by that model through the
// images route (Coraline: Miss Forcible, whose gown the usual model refuses); every other shot goes the usual way.
//   key: the job prefix ("nw", "cr") · book: the book's folder · batchOf: scene id -> batch letter
//   sameLook: when given, two shots are in the same outfit if this says so (Coraline names each shot's look, because
//   she is in and out of her coat within one chapter); Neverwhere keeps its scene ranges.
const ordOf = (s) => s.split(".").map(Number);
const cmp = (a, b) => { const [x1, y1] = ordOf(a), [x2, y2] = ordOf(b); return x1 - x2 || y1 - y2; };
function shotJobs({ key, book, castFile, batchOf, sameLook }) {
  const shotsFile = join(ROOT, "app", "src", "content", "books", book, "shots.json");
  if (!existsSync(castFile) || !existsSync(shotsFile)) return;
  const rec = JSON.parse(readFileSync(castFile, "utf8"));
  const shots = JSON.parse(readFileSync(shotsFile, "utf8")).shots;
  const K = (id) => join(ROOT, "assets", "keyframes", book, id);
  const sheetOf = (w) => join(ROOT, rec.characters[w].sheet);
  for (const [id, sh] of Object.entries(shots)) {
    if (sh.reuse || sh.made || !sh.keyframe || !sh.place) continue;
    const people = sh.cast.filter((w) => rec.characters[w]);
    const aurie = people.includes("aurie"), dream = people.includes("aurie-dream");
    const smiling = aurie && /Aurie[^.;]*\b(smil|grin|laugh)/i.test(sh.keyframe);
    // Her face photos and sheet, but never her head-angle sheet: with it her likeness fell to 0.01-0.07 (batch B, 2026-10-25).
    // A shot may name its look (`lookKey`) when it falls before the change inside its own scene (4.1 morning: the
    // coat is whole until the Tube tears it later in the same scene).
    const look = aurie ? (rec.characters.aurie.looks ?? []).find((l) => sh.lookKey ? l.key === sh.lookKey : cmp(sh.scene, l.from) >= 0 && cmp(sh.scene, l.to) <= 0) : null;
    const faces = aurie ? [...AURIE_NOW, ...(smiling ? AURIE_SMILE.slice(0, 2) : [])] : dream ? AURIE_FACES : [];
    const plate = join(ROOT, rec.places[sh.place].plate ?? `assets/plates/${key}-${sh.place}/plate.png`);
    // Each person's approved sheet, plus their head-angle sheet when it exists (shots of up to three people), so a face
    // seen from any side is copied, not invented.
    const label = new Map();
    for (const w of people) {
      label.set(sheetOf(w), `the approved sheet for ${rec.characters[w].name}`);
      const heads = join(dirname(sheetOf(w)), "heads.png");
      // Head angles only in shots without Aurie (up to three people): attached with her, they pulled her face away.
      if (!(aurie || dream) && people.length <= 3 && existsSync(heads)) label.set(heads, `head angles of ${rec.characters[w].name} (the same face from six sides)`);
    }
    // Costume continuity (owner, 2026-10-25: her coat and hair changed between two shots of one night): the earliest
    // approved picture of Aurie in this same look goes in too, so every later shot copies the same clothes and hair.
    if (aurie && look) {
      const inLook = (s) => s.cast?.includes("aurie") && (sameLook ? sameLook(s, look) : cmp(s.scene, look.from) >= 0 && cmp(s.scene, look.to) <= 0);
      const earlier = Object.entries(shots).filter(([oid, s]) => oid !== id && inLook(s) && !s.reuse && existsSync(join(K(oid), "keyframe.png")))
        .sort(([, x], [, y]) => cmp(x.scene, y.scene))[0];
      if (earlier) label.set(join(K(earlier[0]), "keyframe.png"), "an approved earlier picture of Aurie in this same outfit: copy her clothes, coat, shoes and hair exactly from it (not the setting)");
    }
    let refs = [...faces, ...label.keys(), plate];
    if (sh.model) {
      // A model named on the shot takes three pictures at most on its images route (qwen: "supports 0~3 image content
      // items. Got 11", 2026-11-13). It gets the sheets it was chosen for first (Miss Forcible, the young doubles), then
      // the place plate, then another person's sheet. Aurie's photographs are left out: her face is put right afterwards
      // by the face-restoring pass (tools/refine_shots.py), which uses them.
      const sheets = [...label.keys()];
      const first = sheets.filter((f) => people.some((w) => rec.characters[w].model && sheetOf(w) === f));
      const hers = sheets.filter((f) => people.some((w) => w === "aurie" && sheetOf(w) === f));
      const rest = sheets.filter((f) => !first.includes(f) && !hers.includes(f));
      refs = [...new Set([...first, plate, ...rest, ...hers])].slice(0, 3);
    }
    const guide = refs.map((r, i) => `(${i + 1}) ${faces.includes(r) ? "a real photograph of Aurie (her face)" : r === plate ? "the location plate: match its architecture, light and colours exactly, take no people from it" : label.get(r)}`).join("; ");
    // A character whose look changes in the story (Door washed from 3.3, the marquis after his death from 15.2) gets only
    // the look for this shot: one text naming both made the model blend them (picture review, 2026-10-26).
    const lockAt = (w) => [...(rec.characters[w].phases ?? [])].filter((p) => cmp(sh.scene, p.from) >= 0).sort((x, y) => cmp(y.from, x.from))[0]?.lock ?? rec.characters[w].lock;
    const locks = people.map((w) => lockAt(w) + (w === "aurie" && look ? ` In this scene she wears ${look.look}.` : "")).join("\n");
    // No face check when her face is not in the picture: from behind, POV through her eyes, or her face hidden.
    // The staging counts too: "face out of view" there once let the gate reject three good back views (0.3 train).
    const faceVisible = !/from behind|backs? to (the )?camera|seen from behind|^POV|\bPOV from|faces? (is |are )?hidden|faces? not seen|no faces?\b|face (buried|pressed|turned away|out of view)|back of (her|his) head/i.test(`${sh.keyframe} ${sh.staging ?? ""}`);
    jobs.push({
      id: `${key}-kf-${id}`, group: `${key}-${batchOf(sh.scene)}`, dir: join(K(id), "candidates"), approved: join(K(id), "keyframe.png"),
      ...(sh.model ? { model: sh.model } : {}),
      who: aurie || dream ? "aurie" : null,
      // A shot that says her face is hidden still gets scored: if a face shows anyway in a shot where she is the only
      // person, it must be hers and pass (0.3 window, 2026-10-28: "seen from behind" yet her profile showed, 0.15).
      hidden: !faceVisible, solo: people.length === 1 && !/\b(friends|crowd|guests|passengers|commuters|people|spectators|drinkers|customers|strangers|others|passers-by)\b/i.test(`${sh.keyframe} ${sh.staging ?? ""}`),
      prompt: () => `Reference images, in order: ${guide}.
${locks}
Scene${sh.kind === "loop" ? " (the first frame of a talking loop)" : sh.kind === "clip" ? " (the first frame of a video clip)" : ""}: ${sh.keyframe}
${sh.staging ? `Staging: ${sh.staging}` : ""}
Location: ${sh.location}
${sh.scale}
All people must match their reference images exactly: same faces, hair, costumes and builds; never give one person another person's face.${aurie || dream ? " Aurie's face is the real woman of the photographs, a little slimmer in the face as in her sheet, instantly recognisable." : ""}
One single cinematic photograph in 16:9, never a collage, grid or split screen, no text except signs the scene names.
${STYLE}`,
      refs,
    });
  }
}
shotJobs({ key: "nw", book: "neverwhere", castFile: NW_CAST_FILE, batchOf: (s) => "AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(ordOf(s)[0], 23)] });
// Coraline Part One: cr-A the library, the small door and chapter 1; cr-B chapter 2; cr-C 2.1 to the first cutaway;
// cr-D the cat, the theatre and the buttons.
shotJobs({ key: "cr", book: "coraline", castFile: CR_CAST_FILE, sameLook: (s, look) => s.lookKey === look.key,
  batchOf: (s) => (/^(0\.|L\.)/.test(s) || s === "1.1" || s === "1.2" ? "A" : s.startsWith("1.") ? "B" : ["2.1", "2.2", "2.3", "2.31", "2.32"].includes(s) ? "C" : "D") });

// The ¥15 video test (plan decision 3): two real 21.3 first frames on the approved Westminster plate.
if (existsSync(NW_CAST_FILE)) {
  const nw = JSON.parse(readFileSync(NW_CAST_FILE, "utf8"));
  const pl = nw.places.westminster, ch = nw.characters;
  const shot = (who, scale, body) => `One single cinematic photograph in 16:9, never a collage, grid or split screen, no text. Reference images: the person's approved sheet first${who === "aurie" ? " and her real face photographs" : ""}, the location plate last: match the plate's grass, river, hill and dawn light exactly.
${body}
Location: ${pl.look}
Scale: ${scale} ${pl.scale} True adult proportions, camera at adult eye level.
${STYLE}`;
  jobs.push({ id: "nw-test-door-talk", group: "nw-test", dir: join(ROOT, "assets", "keyframes", "neverwhere", "talk-door-21.3"), approved: join(ROOT, "assets", "keyframes", "neverwhere", "talk-door-21.3", "keyframe.png"),
    prompt: () => shot("door", `Door is ${ch.door.height} m, petite.`, `First frame of a talking loop. Medium shot, waist up: ${ch.door.phases.at(-1).lock} She stands at the top of the frosted hill with the dawn behind her and to one side, facing the camera at a slight three-quarter angle, eyes on someone just beside the lens, calm and a little sad, mouth closed, hands relaxed. Her cheeks are dry.`),
    refs: [join(C("door"), "sheet.png"), join(P("nw-westminster"), "plate.png")] });
  jobs.push({ id: "nw-test-aurie-21.3", group: "nw-test", dir: join(ROOT, "assets", "keyframes", "neverwhere", "still-aurie-21.3"), approved: join(ROOT, "assets", "keyframes", "neverwhere", "still-aurie-21.3", "keyframe.png"),
    prompt: () => shot("aurie", `Aurie is ${ch.aurie.height} m.`, `Medium shot, waist up, of Aurie listening: ${ch.aurie.lock} Her look in this scene: ${ch.aurie.looks.find((l) => l.key === "friar's robe").look}. She stands on the frosted grass at dawn, turned three-quarters toward the camera, eyes on someone just beside the lens, calm, the faint warmth she always has, mouth closed.`),
    refs: [...AURIE_NOW, join(C("aurie-mayhew"), "sheet.png"), join(P("nw-westminster"), "plate.png")] });
}

// Aurie Mayhew's expressions, with her real smile and laugh as references (needs her approved sheet).
jobs.push({
  id: "aurie-mayhew-expressions", group: "nw-angles", dir: join(C("aurie-mayhew"), "candidates"), approved: join(C("aurie-mayhew"), "expressions.png"),
  prompt: () => `${block("## 3b.", "Expression frame")}
Reference images, in order: (1) her approved reference sheet (face, hair, styling); (2) a real photograph of her soft closed-mouth smile; (3 to 6) real photographs of her smiling with teeth; (7 and 8) real photographs of her laughing. Her face in every frame is the woman of the sheet, a little slimmer in the face than in the photographs, exactly as in the sheet. 1 calm and open, the faint warmth she always has. 2 her soft closed-mouth smile exactly as in photograph 2. 3 her own warm smile exactly as in photographs 3 to 6: the same teeth, the same rounded cheeks lifting, the same crinkle at the eyes. 4 laughing out loud exactly as in photographs 7 and 8, mouth open, eyes almost closed, head tipped a little back. 5 frightened, eyes wide, lips parted, a hand half raised. 6 sorrow, eyes wet, looking down and away.
${STYLE}`,
  refs: [join(C("aurie-mayhew"), "sheet.png"), ...AURIE_SOFT_SMILE, ...AURIE_SMILE, ...AURIE_LAUGH],
});

// Aurie Mayhew's outfit sheet: every look the story puts her in (cast record `looks`), full length, one lineup,
// so stills and clips keep each outfit identical from scene to scene.
if (existsSync(NW_CAST_FILE)) {
  const looks = JSON.parse(readFileSync(NW_CAST_FILE, "utf8")).characters.aurie.looks ?? [];
  jobs.push({
    id: "aurie-mayhew-looks", group: "nw-angles", dir: join(C("aurie-mayhew"), "candidates"), approved: join(C("aurie-mayhew"), "looks.png"),
    prompt: () => `Costume lineup sheet on a seamless matte charcoal studio backdrop: the same woman shown ${looks.length} times side by side, full length, standing, front view, the same soft octabox light, a small plain caption number under each figure (1 to ${looks.length}). Reference images: real photographs of her face first, then her approved reference sheet. Her face, hair, curvy figure and slightly long legs are identical in every figure, exactly as in the sheet; only the clothes change:
${looks.map((l, i) => `${i + 1}. ${l.look}`).join("\n")}
Always clothed. One single image, a clean lineup, no other text.
${STYLE}`,
    refs: [...AURIE_NOW, join(C("aurie-mayhew"), "sheet.png")],
  });
}

// Angle sheets (character-prompts.md §3c): every side of the face and body, so stills and video never have to invent one.
const TURN_FRAME = block("## 3c.", "Turnaround frame");
const HEAD_FRAME = block("## 3c.", "Head-angle frame");
const AURIE_MAYHEW_LOCK = "Her face is an exact likeness of the real woman in the first photographs: a full, round, soft face, wider than it is long, full cheeks and a soft rounded jaw; straight thick dark brows set fairly low; almond eyes with subtle single eyelids; a broad nose with a soft rounded tip; a small mouth with a fuller lower lip; her face a little slimmer than in the photographs and her legs slightly long, exactly as in the reference sheet (the owner's refinement), never reshaped further. Styling exactly as in the reference sheet: her own natural skin and long dark hair, the black cable-knit sweater, black jeans and black sneakers; a curvy, full figure.";
for (const [id, , tier] of NW_CAST) {
  for (const kind of tier === "A" ? ["heads", "turnaround"] : tier === "heads" || tier === "turnaround" ? [tier] : []) {
    const creature = id === "beast";
    const frame = kind === "heads" ? HEAD_FRAME : creature ? TURN_FRAME.replace(/identical person/g, "identical animal").replace("Neutral standing pose, arms relaxed.", "Standing pose.") : TURN_FRAME;
    jobs.push({
      id: `${id}-${kind}`, group: "nw-angles", dir: join(C(id), "candidates"), approved: join(C(id), `${kind}.png`),
      prompt: () => `${frame}\n${id === "aurie-mayhew" ? AURIE_MAYHEW_LOCK : ""}\n${STYLE}`.trim(),
      refs: [...(id === "aurie-mayhew" ? AURIE_NOW : []), join(C(id), "sheet.png")],
    });
  }
}
const ANGLE_LOCK = {
  aurie: "Her face is an exact likeness of the real woman in the first four photographs: a full, round, soft face, wider than it is long, full cheeks and a soft rounded jaw; straight thick dark brows set fairly low; almond eyes with subtle single eyelids; a broad nose with a soft rounded tip; a small mouth with a fuller lower lip. Do not slim, narrow or beautify her. Styling (pale skin, black hair, black gown) as in the reference sheet.",
  "alex-young": "His face is an exact likeness of the real man in the first two photographs: a very broad, round, full face, heavy cheeks and a wide soft jaw; narrow single-lidded eyes behind rectangular matte-black glasses; a broad nose with a rounded tip; full lips; prominent ears. Do not slim or reshape him. Costume as in the reference sheet.",
  "alex-old": "His face is the real man in the first two photographs, aged to his early seventies exactly as in the reference sheet: the same very broad, round, full face, heavy cheeks and wide soft jaw, narrow single-lidded eyes, broad nose, full lips and prominent ears, with age added only as wrinkles, grey hair and softer skin. Do not slim or reshape him. Costume as in the reference sheet.",
};
const ANGLE_FACES = { aurie: AURIE_FACES, "alex-young": [join(C("alex"), "photo.jpg"), join(C("alex"), "photo-2.jpg")], "alex-old": [join(C("alex"), "photo.jpg"), join(C("alex"), "photo-2.jpg")] };
// Group sheets (fates, norse, faerie, angels) hold several people and need splitting first; Azazel has no head to turn.
const TURNAROUND_ONLY = ["azazel"];
for (const id of ["aurie", "alex-young", "alex-old", "burgess", "paul", "guard", "lucienne", "death", "johanna", "rachel", "lucifer", "choronzon", "dee", "destiny", "desire", "despair", "delirium", "azazel", "calliope", "madoc", "corinthian", "rose", "hob", "unity", "lyta", "destruction", "orpheus", "thessaly"]) {
  for (const [kind, frame] of [["turnaround", TURN_FRAME], ["heads", HEAD_FRAME]].filter(([k]) => k === "turnaround" || !TURNAROUND_ONLY.includes(id))) {
    jobs.push({
      id: `${id}-${kind}`, group: "angles", dir: join(C(id), "candidates"), approved: join(C(id), `${kind}.png`),
      prompt: () => `${frame}
${ANGLE_LOCK[id] ?? ""}
${STYLE}`.trim(),
      refs: [...(ANGLE_FACES[id] ?? []), join(C(id), "sheet.png")],
    });
  }
}
/** A character sheet among the refs pulls in that character's angle sheets, when they exist. */
function withAngles(refs) {
  const out = [];
  for (const r of refs) {
    out.push(r);
    const m = r.replace(/\\/g, "/").match(/characters\/([^/]+)\/sheet\.png$/);
    if (m) for (const k of ["heads", "turnaround"]) { const f = join(C(m[1]), `${k}.png`); if (existsSync(f)) out.push(f); }
  }
  return [...new Set(out)].slice(0, 14);
}

// Movement library (character-prompts.md §3b): expression and pose sheets, built from the approved reference sheet.
const EXPR_FRAME = block("## 3b.", "Expression frame");
const POSE_FRAME = block("## 3b.", "Pose frame");
for (const id of ["aurie", "burgess", "alex-young", "alex-old", "lucienne", "paul"]) {
  for (const [kind, frame] of [["expressions", EXPR_FRAME], ["poses", POSE_FRAME]]) {
    jobs.push({
      id: `${id}-${kind}`,
      group: kind,
      dir: join(C(id), "candidates"),
      approved: join(C(id), `${kind}.png`),
      prompt: () => `${frame}\n${block("## 3b.", `**${id} ${kind}**`)}\n${STYLE}`,
      refs: [join(C(id), "sheet.png")],
    });
  }
}

// Keyframes (production/ep1-shots.json): the exact first frame of each clip, composed from approved images.
const SHOTS_FILE = join(ROOT, "production", "ep1-shots.json");
if (existsSync(SHOTS_FILE)) {
  const shots = JSON.parse(readFileSync(SHOTS_FILE, "utf8"));
  const K = (id) => join(ROOT, "assets", "keyframes", "sandman", id);
  const single = "One single cinematic photograph in 16:9, never a collage, grid or split screen, no text.";
  // Identity locks (likeness of real people): their photo refs go FIRST and their lock text leads the prompt.
  const ids = shots.identities ?? {};
  const lockRefs = (names) => [...new Set(names.flatMap((n) => ids[n]?.refs ?? []))];
  const lockText = (names) => names.map((n) => ids[n]?.lock).filter(Boolean).join("\n");
  const withLock = (names, refs) => withAngles([...new Set([...lockRefs(names), ...refs])].map((r) => join(ROOT, r)));
  // Say what each reference image is, so the model never mixes two people up.
  const describe = (p) => {
    const f = p.replace(/\\/g, "/");
    const who = { dream: "Aurie", aurie: "Aurie", hob: "Hob Gadling", rose: "Rose Walker", madoc: "Richard Madoc", unity: "Unity Kincaid", lyta: "Lyta Hall", hector: "Hector Hall", destruction: "Destruction", orpheus: "Orphea", thessaly: "Thessaly", daniel: "Daniel as a child", "daniel-dream": "Daniel as the new Dream", kindly: "the Kindly Ones", barnabas: "Barnabas the dog", matthew: "Matthew the raven", corinthian: "the Corinthian", calliope: "Calliope", "alex-young": "Alex", "alex-child": "Alex as a boy", "alex-old": "Alex (aged)", alex: "Alex", burgess: "Roderick Burgess (a different man)", paul: "Paul McGuire (a different man)", lucienne: "Lucienne", guard: "the sleeping guard" };
    const m = f.match(/characters\/([^/]+)\/([^/.]+)/);
    if (m) {
      const name = who[m[1]] ?? m[1];
      if (/^photo-\d+$/.test(m[2]) && AURIE_SMILE.some((p) => p.replace(/\\/g, "/").endsWith(`${m[2]}.jpg`))) return `real photograph of ${name} smiling: copy her own smile`;
      const kind = { face: "close-up photograph of the real face of", photo: "real photograph of", "photo-2": "second real photograph of", sheet: "costume and styling sheet for", portrait: "approved still of", poses: "pose reference for", expressions: "expression reference for", heads: "head angles (same face from six camera angles) of", turnaround: "turnaround (front, side and back) of" }[m[2]] ?? "reference for";
      return `${kind} ${name}`;
    }
    if (f.endsWith(sphere?.ref ?? "\0")) return "the sphere: its exact size against a standing man, and Aurie kneeling inside at true adult size";
    const plate = f.match(/plates\/([^/]+)/);
    if (plate) return `the location (${plate[1]}), no faces to copy from it`;
    return "scene reference";
  };
  // Owner rule 2026-10-23, repeated 2026-11-04: every shot that shows Aurie's sphere attaches the sphere
  // reference and states its one size and place (shots.sphere); a shot can set `sphere: false` (e.g. a view from inside).
  const sphere = shots.sphere;
  const showsSphere = (s) => Boolean(sphere) && (s.sphere ?? /\bsphere\b/i.test(s.keyframe.prompt));
  const refGuide = (paths) => `Reference images, in order: ${paths.map((p, i) => `(${i + 1}) ${describe(p)}`).join("; ")}.`;
  for (const s of shots.shots) {
    if (!s.keyframe?.prompt) continue; // shots that `use` an approved image need no keyframe
    const names = s.identity ?? [];
    const withSphere = showsSphere(s);
    // her real smile photos, as for Neverwhere, whenever Aurie smiles or laughs in the shot
    const smiling = names.includes("aurie") && /Aurie[^.;]*\b(smil|grin|laugh)/i.test(s.keyframe.prompt);
    const refs = [...withLock(names, withSphere ? [...s.keyframe.refs, sphere.ref] : s.keyframe.refs), ...(smiling ? AURIE_SMILE.slice(0, 2) : [])];
    jobs.push({
      sphere: withSphere,
      id: `kf-${s.id}`, group: "keyframes", dir: join(K(s.id), "candidates"), approved: join(K(s.id), "keyframe.png"),
      // every face it must carry: Aurie, and Alex under any of his age locks (alex-1970s, alex-1988). Until 2026-11-04
      // this looked for the name "alex", which no lock has, so no Alex picture was ever scored.
      who: [...new Set(names.map((n) => (n === "aurie" ? "aurie" : /^alex-(?!child)/.test(n) ? "alex" : null)).filter(Boolean))],
      // a shot that shows Aurie must carry her face lock (still-1988-flash came out with a stranger's face, 2026-11-04)
      prompt: () => {
        if (!names.includes("aurie") && /\bAurie\b(?!'s (palace|realm|prison|throne|sphere))/.test(s.keyframe.prompt))
          throw new Error(`${s.id} shows Aurie but its "identity" does not list "aurie": add it so her face lock applies`);
        // the same for Alex as a man (still-paul-sings had no lock at all and came out a stranger, 2026-11-04)
        if (!names.some((n) => /^alex-(?!child)/.test(n)) && /\bAlex\b/.test(s.keyframe.prompt) && !s.keyframe.refs.some((r) => r.includes("alex-child")))
          throw new Error(`${s.id} shows Alex but its "identity" lists no Alex lock: add "alex-1970s" or "alex-1988" so his face lock applies`);
        return `${refGuide(refs)}\n${lockText(names)}\n${s.keyframe.prompt}\n${withSphere ? sphere.lock + "\n" : ""}All people must match their reference images exactly: same faces, hair, spectacles, costumes and builds. Never give one person another person's face.\n${single}\n${STYLE}`.trim();
      },
      refs,
    });
  }
  for (const [who, c] of Object.entries(shots.react.characters)) {
    // Once a base frame exists (assets/keyframes/sandman/react-<who>-base.png), every mood is an EDIT of it,
    // so all seven loops share one framing and the player can cross-fade between them invisibly.
    const base = join(ROOT, "assets", "keyframes", "sandman", `react-${who}-base.png`);
    const expr = c.refs.find((r) => r.includes("expressions"));
    for (const [mood, feel] of Object.entries(shots.react.moods).filter(([m]) => !c.moods || c.moods.includes(m))) {
      const id = `react-${who}-${mood}`;
      const hasBase = existsSync(base);
      const lock = c.identity ? [c.identity] : [];
      const face = lockRefs(lock)[0];
      jobs.push({
        id: `kf-${id}`, group: "react-keyframes", dir: join(K(id), "candidates"), approved: join(K(id), "keyframe.png"),
        prompt: () => hasBase
          ? `Edit the first attached photograph. Keep it exactly the same: identical framing, camera position, lens, lighting, background, pose, hands, clothing and props, pixel for pixel wherever possible. Change ONLY the facial expression of the person to: ${feel}. The expression is carried by the whole face (eyes, brows, mouth, jaw), subtle and real, never a caricature.${face ? " The face must remain an exact likeness of the real person in the second image; do not slim or reshape it." : " The second image shows how this person's face expresses emotions."}\n${STYLE}`
          : `${lockText(lock)}\n${c.setting} Expression: ${feel}, carried by the whole face, never a caricature. The person is exactly the one in the reference images.\n${single}\n${STYLE}`.trim(),
        refs: hasBase ? [base, ...(face ? [join(ROOT, face)] : expr ? [join(ROOT, expr)] : [])] : withLock(lock, c.refs),
      });
    }
  }
}

const plates = [
  ["cellar-1916", "**4.1 "],
  ["cellar-1970s", "**4.2 "],
  ["cellar-1988", "**4.3 "],
  ["sphere-pov", "**4.4 "],
  ["palace-crumbling", "**4.5 "],
  ["gates-ruined", "**4.6 ", "Render only the RUINED version described above."],
  ["gates-strained", "**4.6 ", "Render only the STRAINED version described above."],
  ["guard-dream", "**4.7 "],
  ["library-hub", "**4.8 "],
  ["throne-room", "**4.9 "],
  ["crossroads", "**4.10 "],
  ["london-rain", "**4.11 "],
  ["rachel-room", "**4.12 "],
  ["hell-gates", "**4.13 "],
  ["hell-arena", "**4.14 "],
  ["diner", "**4.15 "],
  ["park", "**4.16 "],
  ["destiny-garden", "**4.17 "],
  ["convocation", "**4.18 "],
  ["hell-empty", "**4.19 "],
  ["suitors-hall", "**4.20 "],
  ["white-room", "**4.21 "],
  ["madoc-room", "**4.22 "],
  ["convention", "**4.23 "],
  ["boarding-house", "**4.24 "],
  ["vortex", "**4.25 "],
  ["tavern-1389", "**4.26 "],
  ["tavern-1989", "**4.27 "],
  ["false-house", "**4.28 "],
  ["destruction-island", "**4.29 "],
  ["orpheus-shrine", "**4.30 "],
  ["dream-stream", "**4.31 "],
  ["desert-road", "**4.32 "],
  ["lyta-nursery", "**4.33 "],
  ["witch-crossroads", "**4.34 "],
  ["dreaming-siege", "**4.35 "],
  ["faerie-glade", "**4.36 "],
  ["litharge", "**4.37 "],
];
// The cellar plates show the sphere with no one beside it, so they too carry the sphere reference and lock (2026-11-04).
const SPHERE_PLATES = new Set(["cellar-1916", "cellar-1970s", "cellar-1988"]);
const sphereSpec = existsSync(SHOTS_FILE) ? JSON.parse(readFileSync(SHOTS_FILE, "utf8")).sphere : null;
for (const [id, label, extra] of plates) {
  const sphere = Boolean(sphereSpec) && SPHERE_PLATES.has(id);
  const lock = sphere ? `${sphereSpec.lock} Take only the sphere's size and its cradle from the sphere reference image; this plate has no people in it.` : "";
  jobs.push({ id, group: "plates", dir: join(P(id), "candidates"), approved: join(P(id), "plate.png"), sphere,
    prompt: () => assemble(block("## 4. Location plates", label), [extra, lock].filter(Boolean).join(" ")), refs: sphere ? [join(ROOT, sphereSpec.ref)] : [] });
}

// ---------- gateway calls ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mimeOf = (f) => ({ ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" })[extname(f).toLowerCase()] ?? "image/png";
const extOf = (mime) => ({ "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" })[mime] ?? ".png";

async function post(url, init, label) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    let res;
    try {
      // JSON requests (the image model) may legitimately take over 5 minutes; form uploads use plain fetch.
      res = await (typeof init.body === "string" ? slowFetch : fetch)(url, { ...init, headers: { Authorization: `Bearer ${KEY}`, ...(init.headers ?? {}) } });
    } catch (netErr) {
      // A model that stays silent is treated like one that is down: move to the next backup model, do not wait again.
      if (netErr.silent) throw Object.assign(new Error(`${label}: ${netErr.message}`), { channelDown: true });
      // A dropped connection: retry like a 5xx.
      if (attempt < 4) {
        const wait = 5000 * attempt;
        console.log(`   ${label}: network error (${netErr.cause?.code ?? netErr.message}), retrying in ${wait / 1000}s`);
        await sleep(wait);
        continue;
      }
      throw netErr;
    }
    if (res.ok) return res;
    const body = (await res.text()).slice(0, 400);
    if (channelDown(res.status, body)) throw Object.assign(new Error(`${label}: channel down (${res.status})`), { status: res.status, channelDown: true });
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      const wait = 5000 * attempt;
      console.log(`   ${label}: ${res.status}, retrying in ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    const err = new Error(`${label}: HTTP ${res.status} ${body}`);
    err.status = res.status;
    // Still failing on the server's side after every retry (2026-11-07: a 502 on every try): move to the next backup model.
    err.channelDown = res.status >= 500;
    throw err;
  }
}

async function viaGemini(prompt, refs) {
  let last;
  for (const model of GEMINI_MODELS) {
    try {
      const out = await viaGeminiModel(model, prompt, refs);
      if (model !== GEMINI_MODEL) console.log(`   (made with backup model ${model})`);
      return out;
    } catch (e) {
      if (!e.channelDown) throw e;
      console.log(`   ${model} is down or silent (${e.message}), trying the next model`);
      last = e;
    }
  }
  throw last;
}

async function viaGeminiModel(GEMINI_MODEL, prompt, refs) {
  const parts = refs.map((f) => ({ inlineData: { mimeType: mimeOf(f), data: readFileSync(f).toString("base64") } }));
  parts.push({ text: prompt });
  const url = `${ORIGIN}/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
  const body = (withAspect) => JSON.stringify({
    contents: [{ role: "user", parts }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"], ...(withAspect ? { imageConfig: { aspectRatio: "16:9" } } : {}) },
  });
  let res;
  try {
    res = await post(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body(true) }, GEMINI_MODEL);
  } catch (e) {
    if (e.status !== 400) throw e;
    console.log("   aspect setting rejected, retrying without it (prompt still asks for 16:9)");
    res = await post(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body(false) }, GEMINI_MODEL);
  }
  const j = await res.json();
  const out = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!out) {
    const text = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).map((p) => p.text).filter(Boolean).join(" ");
    const reason = j.candidates?.[0]?.finishReason ?? j.promptFeedback?.blockReason ?? "no image returned";
    throw new Error(`${GEMINI_MODEL}: ${reason}${text ? ` (model said: ${text.slice(0, 200)})` : ""}`);
  }
  const d = out.inlineData ?? out.inline_data;
  return { buf: Buffer.from(d.data, "base64"), mime: d.mimeType ?? d.mime_type ?? "image/png" };
}

async function viaOpenAI(prompt, refs, OPENAI_MODEL = OPENAI_DEFAULT) {
  let res;
  if (refs.length) {
    const fd = new FormData();
    fd.append("model", OPENAI_MODEL);
    fd.append("prompt", prompt);
    for (const f of refs) fd.append("image", new Blob([readFileSync(f)], { type: mimeOf(f) }), f.split(/[\\/]/).pop());
    res = await post(`${BASE}/images/edits`, { method: "POST", body: fd }, OPENAI_MODEL);
  } else {
    res = await post(`${BASE}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: OPENAI_MODEL, prompt, n: 1, size: "1792x1024", response_format: "b64_json" }),
    }, OPENAI_MODEL);
  }
  const j = await res.json();
  const d = j.data?.[0];
  if (d?.b64_json) return { buf: Buffer.from(d.b64_json, "base64"), mime: "image/png" };
  if (d?.url) {
    const img = await fetch(d.url);
    return { buf: Buffer.from(await img.arrayBuffer()), mime: img.headers.get("content-type") ?? "image/png" };
  }
  throw new Error(`${OPENAI_MODEL}: no image in response`);
}

// ---------- sphere scale (tools/check_sphere.py: compares with the approved sphere reference) ----------
function sphereCheck(file) {
  try {
    execFileSync("python", ["-I", join(ROOT, "tools", "check_sphere.py"), file], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return "sphere scale: ok";
  } catch (e) {
    const line = String(e.stdout ?? "").split("\n").find((l) => l.startsWith("FAIL"));
    return line ? `sphere scale: ${line.replace(/^FAIL \S+ \| /, "FAILS: ")}` : "sphere scale: check could not run";
  }
}

// ---------- likeness ----------
// Which real person (if any) a job must look like, from its id.
const identityOf = (id) => (/(^|-)aurie-|kf-(0\.0a|0\.0c|1\.1a|1\.1b|1\.2b-A|1\.2b-B|1\.5b|5\.3a)(-v\d+)?$/.test(id) ? "aurie"
  : /(^|-)alex-|kf-(1\.4a|1\.4b-[ABC]|1\.5c|1\.5d-[AB])$/.test(id) ? "alex" : null);
function scoreFace(identity, file) {
  try {
    const out = execFileSync("python", ["-I", join(ROOT, "tools", "face_score.py"), identity, file, "--json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const r = JSON.parse(out.slice(out.indexOf("[")))[0];
    return r.score;
  } catch {
    return null; // scorer unavailable: never block generation on it
  }
}

// ---------- runner ----------
function nextVersion(dir, id) {
  // Count rejected candidates too, so a rejected file never shares (and overwrites) a version number.
  const names = [dir, join(dir, "rejected")].filter(existsSync).flatMap((d) => readdirSync(d));
  const used = names.map((f) => f.match(new RegExp(`^${id}-v(\\d+)\\.`))?.[1]).filter(Boolean).map(Number);
  return used.length ? Math.max(...used) + 1 : 1;
}

function readiness(job) {
  const missing = job.refs.filter((f) => !existsSync(f));
  return missing.length ? `waiting for ${missing.map((f) => f.replace(ROOT, "").replace(/^[\\/]/, "")).join(", ")}` : "ready";
}

async function run(job) {
  if (extraRefs.length) job = { ...job, refs: [...job.refs, ...extraRefs] };
  const prompt = runNote ? `${job.prompt()}\n${runNote}` : job.prompt();
  const state = readiness(job);
  const rel = (f) => f.replace(ROOT, "").replace(/^[\\/]/, "");
  console.log(`\n▶ ${job.id}  (${job.refs.length ? `${job.refs.length} reference image(s)` : "text only"})`);
  if (state !== "ready") {
    console.log(`   skipped: ${state}`);
    return;
  }
  if (dry) {
    console.log(`   would make ${perJob} candidate(s) in ${rel(job.dir)}${job.model ? `  (through the images route with ${job.model})` : ""}`);
    console.log(`   prompt: ${prompt.length} chars. First line: ${prompt.split("\n")[0].slice(0, 110)}…`);
    return;
  }
  mkdirSync(job.dir, { recursive: true });
  const whos = job.who !== undefined ? [].concat(job.who ?? []) : [identityOf(job.id)].filter(Boolean);
  const who = whos.length ? whos.join("+") : null;
  let kept = 0;
  const budgetTries = minScore != null && who ? Math.max(perJob, maxTries) : perJob;
  for (let attempt = 0; attempt < budgetTries && kept < perJob; attempt++) {
    const v = nextVersion(job.dir, job.id);
    try {
      // A job that names its model (a Coraline shot with Miss Forcible) is drawn by it through the images route.
      const { buf, mime } = job.model ? await viaOpenAI(prompt, job.refs, job.model) : via === "openai" ? await viaOpenAI(prompt, job.refs) : await viaGemini(prompt, job.refs);
      const file = join(job.dir, `${job.id}-v${v}${extOf(mime)}`);
      writeFileSync(file, buf);
      // the weakest face decides: a picture of Aurie and Alex passes only when both look like themselves
      const each = whos.map((w) => [w, scoreFace(w, file)]);
      const score = !each.length || each.some(([, v]) => v == null) ? null : Math.min(...each.map(([, v]) => v));
      const tag = !each.length ? "" : `  likeness ${each.map(([w, v]) => `${w} ${v == null ? "n/a" : v.toFixed(3)}`).join(", ")}${score != null && score < 0.4 ? "  ✗ under 0.40" : ""}`;
      const gated = !job.hidden || (score != null && job.solo);
      if (job.hidden && score != null && !job.solo) console.log(`   note v${v}: a face shows in a hidden-face shot (${score.toFixed(3)} if it is hers): check at full size`);
      if (minScore != null && who && gated && (score == null || score < minScore)) {
        const rejected = join(job.dir, "rejected");
        mkdirSync(rejected, { recursive: true });
        renameSync(file, join(rejected, file.split(/[\\/]/).pop()));
        console.log(`   rejected v${v}${tag} (below ${minScore})`);
        continue;
      }
      kept++;
      console.log(`   saved ${rel(file)}  (${Math.round(buf.length / 1024)} KB)${tag}`);
      if (job.sphere) console.log(`   ${sphereCheck(file)}`);
    } catch (e) {
      console.log(`   FAILED: ${e.message}`);
      return;
    }
  }
  if (minScore != null && who && kept < perJob) console.log(`   only ${kept} of ${perJob} passed the likeness gate in ${budgetTries} tries`);
}

// Face refine: keep a composed scene image, replace ONLY the face with the real person's face.
// npm run gen -- refine <image> <aurie|alex> [--n 2]   (saves <image>-face-vN.png next to it, scored)
const FACE_REFS = {
  aurie: ["face-4.jpg", "face-6.jpg", "face-5.jpg", "face.jpg"].map((f) => join(C("dream"), f)),
  alex: [join(C("alex"), "face.jpg"), join(C("alex"), "photo-2.jpg")],
};
const FACE_TEXT = {
  aurie: "a full, round, soft face, wider than it is long, full cheeks and a soft rounded jaw; straight thick dark brows set fairly low; almond eyes with subtle single eyelids and slightly downturned outer corners; a broad nose with a soft rounded tip; a small mouth with a fuller lower lip",
  alex: "a very broad, round, full face, heavy cheeks and a wide soft jaw; narrow single-lidded eyes behind rectangular matte-black glasses; a broad nose with a rounded tip; full lips with a prominent upper lip; prominent ears",
};
async function refine(file, who) {
  const src = resolve(process.cwd(), file);
  const refs = [src, ...FACE_REFS[who]];
  const prompt = `Edit the FIRST image only. Keep it identical in every way: composition, framing, camera angle, lighting and its colour and direction, pose, hands, hair styling, costume, props, background, film grain. Change ONLY the face of the ${who === "aurie" ? "woman" : "man"} so that it is an exact likeness of the real person in images 2 to ${refs.length}: ${FACE_TEXT[who]}. Match the scene's lighting on the new face so it blends perfectly, same skin texture and grain. Do not slim, narrow, beautify or age the face. Do not change anything else.`;
  for (let n = 0; n < perJob; n++) {
    const base = src.replace(/\.(png|jpg|jpeg|webp)$/i, "");
    let v = 1; while (existsSync(`${base}-face-v${v}.png`)) v++;
    const { buf } = await viaGemini(prompt, refs);
    const out = `${base}-face-v${v}.png`;
    writeFileSync(out, buf);
    const score = scoreFace(who, out);
    console.log(`   refined ${out.replace(ROOT, "").replace(/^[\\/]/, "")}  likeness ${score == null ? "n/a" : score.toFixed(3)}`);
  }
}

async function main() {
  if (cmd === "refine") {
    if (!KEY) { console.error("No INFISTAR_API_KEY found."); process.exit(1); }
    return refine(argv[1], argv[2] ?? "aurie");
  }
  if (cmd === "list") {
    for (const j of jobs) {
      const done = existsSync(j.approved) ? "approved" : readiness(j);
      console.log(`${j.group.padEnd(9)} ${j.id.padEnd(20)} ${done}`);
    }
    console.log(`\nApproved files go here, e.g. ${jobs[0].approved.replace(ROOT, "").replace(/^[\\/]/, "")}`);
    return;
  }
  // Every job as one line of JSON (its folders, references and a fingerprint of its prompt): compare two runs of this
  // to prove a change to this script left the existing jobs exactly as they were. Sends nothing.
  if (cmd === "dump") {
    const { createHash } = await import("node:crypto");
    const short = (f) => String(f).replace(ROOT, "").split("\\").join("/");
    for (const j of jobs) {
      let prompt; try { prompt = createHash("sha1").update(j.prompt()).digest("hex").slice(0, 12); } catch (e) { prompt = `error: ${e.message}`; }
      console.log(JSON.stringify({ id: j.id, group: j.group, dir: short(j.dir), approved: short(j.approved), who: j.who, hidden: j.hidden, solo: j.solo, sphere: j.sphere, model: j.model, refs: j.refs.map(short), prompt }));
    }
    return;
  }
  if (!KEY && !dry) {
    console.error("No INFISTAR_API_KEY found in the project .env. Nothing was sent.");
    process.exit(1);
  }
  // `one` takes one or more job ids: one door-sheet marquis-sheet
  const selected = cmd === "one" ? jobs.filter((j) => argv.slice(1).includes(j.id)) : jobs.filter((j) => j.group === cmd);
  if (!selected.length) {
    console.error(`Nothing matches "${argv.slice(0, 2).join(" ")}". Try: list, sheets, portraits, plates, one <job-id>.`);
    process.exit(1);
  }
  console.log(`${dry ? "DRY RUN, nothing sent. " : ""}${selected.length} job(s), ${perJob} candidate(s) each, via ${via === "openai" ? `/v1/images (${OPENAI_MODEL})` : `Gemini generateContent (${GEMINI_MODEL})`}`);
  for (const j of selected) await run(j);
  console.log("\nDone. Review the candidates, then copy the one you like to its approved path (see `npm run gen -- list`).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
