// What the play-as-her test found (audit/playtest-her-2026-12-02.md), each kept fixed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const player = readFileSync("src/components/Player.tsx", "utf8");
const css = readFileSync("src/app/globals.css", "utf8");
const picture = readFileSync("src/app/api/picture/route.ts", "utf8");

test("a picture's second try is a quick model, never the one cut off at its time limit every time", () => {
  const live = picture.match(/process\.env\.MODEL_IMAGE_LIVE \?\? "([^"]+)"/)?.[1] ?? "";
  assert.ok(live.split(",").length >= 2, "two tries inside her wait");
  assert.doesNotMatch(live, /gemini-3\.1-flash-image/, "gemini-3.1-flash-image was aborted at 35 s on every try (2026-12-02)");
});

test("the talk stops below the round buttons and its lines scroll", () => {
  assert.match(css, /\n\.talk \{ max-height: calc\(100dvh - 2\.5dvh - 64px - env\(safe-area-inset-top\)\)/, "the talk and free play alike");
  assert.match(css, /\n\.talk > \.transcript \{[^}]*overflow-y: auto/);
  assert.match(css, /@media \(orientation: portrait\) \{ \.talk, \.choose \{ padding-left: max\(2\.6rem/, "upright, the drawer tab never covers a name");
  assert.match(player, /<div className="transcript" ref=\{transcriptRef\}>/);
});

test("one wait note at a time: no 'about to speak' while a picture draws", () => {
  assert.match(player, /!busy && voiceWait && phase === "talk" && drawingTalk === null &&/);
});

test("coming back to a scene: a heard lead-in plays only its last lines, and the talk comes back", () => {
  assert.match(player, /if \(always\.length && always\.every\(\(b\) => kept\.has\(lineId\(b\.text!\)\)\)\) retried\.current = here;/);
  assert.match(player, /localStorage\.setItem\(`lod\.talk\.\$\{book\.id\}`/);
  assert.match(player, /if \(back\) \{ setHistory\(back\); return; \}/);
  assert.match(player, /keptTalk\.current = null; \/\/ a kept talk is only for the scene she came back to/);
});

test("free play comes back as she left it, and is let go when it ends or she leaves the scene", () => {
  const im = readFileSync("src/components/Imagine.tsx", "utf8");
  assert.match(im, /export const KEEP = "lod\.stretch\.";/);
  assert.match(im, /k\?\.scene === scene\.id && k\.paras\?\.length \? k : null/);
  assert.match(im, /localStorage\.setItem\(`\$\{KEEP\}\$\{book\.id\}`/);
  assert.match(im, /const finish = [^\n]*localStorage\.removeItem\(`\$\{KEEP\}\$\{book\.id\}`\)/);
  assert.match(player, /localStorage\.removeItem\(`\$\{STRETCH_KEPT\}\$\{book\.id\}`\)/);
});

test("playthrough C20, C26, C19 rain: Unity sleeps seventy years; the tracing pad is bigger and off the faces; no rain indoors", () => {
  assert.doesNotMatch(readFileSync("src/content/books/sandman/book.json", "utf8"), /Unity[^"]{0,60}sixty years/);
  assert.match(css, /\.gesture\.trace \{ align-self: flex-end;/);
  assert.match(css, /\.trace-pad \{ width: min\(62vh, 40vw, 18rem\)/);
  const cor = JSON.parse(readFileSync("src/content/books/coraline/book.json", "utf8"));
  assert.equal(cor.scenes["L.1"].beats.find((b) => b.clip === "cor-L.1-arrival-v").fx, "dust", "the drawing room after the door: no rain");
  assert.equal(cor.scenes["1.2"].beats.find((b) => b.still === "cor-1.2-study").fx, "dust", "rain only at the window");
});

test("the her-player times requests by their network id", () => {
  assert.match(readFileSync("scripts/robot/her.mjs", "utf8"), /sent\.set\(e\.networkId \?\? e\.requestId/);
});

test("the writers: a deed is shown done first; Lucienne knows the earlier books; in Neverwhere she is Aurie Mayhew", () => {
  const imagine = readFileSync("src/app/api/imagine/route.ts", "utf8"), dialogue = readFileSync("src/app/api/dialogue/route.ts", "utf8");
  assert.match(imagine, /the first paragraph is the narrator's, showing it DONE, as she said it, at once/);
  assert.match(imagine, /nobody warns her off or asks her not to do what she is already doing/);
  assert.match(dialogue, /const books = charKey === "lucienne" \? \[\.\.\.new Set\(\(p\.journal \?\? \[\]\)\.filter\(\(j\) => j\.book !== body\.bookId\)/);
  assert.match(dialogue, /const known = \[\.\.\.\(p\.echoes \?\? \[\]\)[^\n]*\.\.\.books\]/);
  assert.match(dialogue, /const mayhew = \/Mayhew\/\.test\(getBook\(body\.bookId\)\?\.hero \?\? ""\) && charKey !== "lucienne";/);
  assert.match(dialogue, /mayhew \? "an ordinary Londoner: polite, bewildered, wry, braver than she thinks; never a queen/);
});

test("C25 duels: another answer that holds her ground also wins, and losing is said in the foe's voice", () => {
  const g = readFileSync("src/components/Gestures.tsx", "utf8");
  assert.match(g, /if \(i !== r\.answer && !\(r\.also \?\? \[\]\)\.includes\(i\)\) \{ wrong\(\); return; \}/);
  assert.doesNotMatch(g, /Wrong\. Again, from the start\./);
  for (const bk of ["sandman", "neverwhere", "coraline"]) {
    const b = JSON.parse(readFileSync(`src/content/books/${bk}/book.json`, "utf8"));
    for (const s of Object.values(b.scenes)) for (const x of [...s.beats, ...(s.choices ?? []).flatMap((c) => c.aftermath ?? [])]) for (const r of x.gesture?.kind === "duel" ? x.gesture.rounds : [])
      for (const k of r.also ?? []) assert.ok(k !== r.answer && k >= 0 && k < r.options.length, `${bk}: "${r.line}" also ${k}`);
  }
});

test("Lucienne never invents a name she was not given", () => {
  for (const bk of ["sandman", "neverwhere"]) assert.match(JSON.parse(readFileSync(`src/content/characters/${bk}.json`, "utf8")).lucienne.voice, /never (supplies|invents) one she (has not|does not)/);
});

test("C24 kite: a talk in a dream is remembered where it happened, and old saves are moved there", async () => {
  const b = JSON.parse(readFileSync("src/content/books/sandman/book.json", "utf8"));
  assert.match(b.scenes["1.3a"].conversation.where ?? "", /dream of the walled garden/);
  const prof = readFileSync("src/lib/state/profile.ts", "utf8");
  assert.match(prof, /at: sc\.conversation\?\.where \?\? sc\.where \?\? sc\.title/);
  assert.match(player, /const p = refile\(loadProfile\(\), book\);/);
});

test("the theatre picture (owner's play, 2026-12-02): every one-place Coraline scene with a plate on disk names it, and tie-breakers are asked at once", () => {
  const plates = JSON.parse(readFileSync("src/content/plates.json", "utf8")).coraline;
  assert.equal(plates["2.5"], "theatre-stage", "with no empty place Venice was given her dressed figure alone and kept the gown on");
  for (const id of ["1.3", "1.31", "2.4", "3.12"]) assert.ok(plates[id], `${id} has its place`);
  assert.ok(picture.includes("Promise.any(GATE_TIE.map((m) => look(m, Math.min(20_000, ms))))"), "asked at once, from the start (picture-guards)");
  assert.match(picture, /third \? third\.includes\(f\) : f !== "heroine_pov"/);
});

test("the theatre picture, 2: the check is told who is undressed, never the fixed pose; small flaws show at once; names inside names; majority", () => {
  assert.match(picture, /const seenAs = leadBare && who \? `[^`]*The exact pose, and anything the story has put in their hands or beside them, do not matter\.` : doing;/);
  assert.match(picture, /if \(v && first\.length && first\.every\(\(f\) => SMALL\.includes\(f\)\)\) console\.log/);
  assert.match(picture, /\.filter\(\(k\) => ofScene\.includes\(k\) \|\| !ofScene\.some\(/);
});
