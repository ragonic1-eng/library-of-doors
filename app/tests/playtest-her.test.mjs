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
  assert.match(css, /\.talk:not\(\.imagine\) \{ max-height: calc\(100dvh - 2\.5dvh - 64px - env\(safe-area-inset-top\)\)/);
  assert.match(css, /\.talk:not\(\.imagine\) > \.transcript \{[^}]*overflow-y: auto/);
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
