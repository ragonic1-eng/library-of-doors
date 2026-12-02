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
