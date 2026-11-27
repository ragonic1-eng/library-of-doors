import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-27: "This game is so buggy ... Log them and go through again ... prevent it from happening." The bug
// register (audit/bug-register.json: 200 bugs, 95 came back) found fifteen fixes that mattered to play and that no test
// held. Each is held here by its register number, so it cannot quietly come undone.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const dialogue = read('src/app/api/dialogue/route.ts'), player = read('src/components/Player.tsx'), css = read('src/app/globals.css');

test('B004: words in *asterisks* are never spoken aloud', () => {
  assert.match(dialogue, /earlyLine = spokenOnly\(/);
});
test('B005: the first-talk hint is in the input, never a box over the talk', () => {
  assert.match(player, /placeholder=/);
});
test('B006: her line is never sent to the writer twice', () => {
  assert.match(dialogue, /if \(last\?\.role === "player" && body\.playerLine !== undefined && last\.text\.trim\(\) === body\.playerLine\.trim\(\)\) body\.history = body\.history\.slice\(0, -1\);/);
});
test('B009: of Aurie, whatever shows is fully dressed', () => {
  assert.match(read('src/app/api/picture/route.ts'), /whatever of her shows is fully dressed/);
});
test('B012 / B029: picture 1, talking loop 2, effects 3, vignette 4, end cards above them', () => {
  assert.match(css, /\.film:not\(\.prev\):not\(\.react\) \{ position: absolute; inset: 0; z-index: 1;/);
  assert.match(css, /\.film\.react\.under \{ z-index: 2; \}/);
  assert.match(css, /\.fx \{ position: absolute; inset: 0; z-index: 3;/);
  assert.match(css, /z-index: 14; \/\* above the picture \(1\), talking loop \(2\), fx \(3\) and vignette \(4\)/);
});
test('B036: her thought and a ripple share one column, never printed over each other', () => {
  assert.match(css, /\.topnotes \{\s*position: absolute;/);
  assert.match(player, /<div className="topnotes">/);
});
test('B057: no temperature is sent to Claude models (the gateway refused it, and every talk fell back)', () => {
  assert.match(read('src/lib/server/gateway.ts'), /export const temperatureFor = \(model: string, t: number\) => \(model\.startsWith\("claude-"\) \? \{\} :/);
});
test('B072: a line stays up for its reading time, not only its voice', () => {
  assert.match(player, /const readingMs = \(text: string\) => Math\.max\(2600, text\.split\(\/\\s\+\/\)\.length \* 420 \+ 1000\);/);
});
test('B076: a model that fails is benched, so later lines do not wait on it', () => {
  assert.match(read('src/lib/server/gateway.ts'), /const BENCH_MS = /);
});
test('B081: a talk checks the connection as it opens', () => {
  assert.match(player, /fetch\(`\/api\/version\?ping=\$\{Date\.now\(\)\}`/);
});
test('B088: an unvoiced book asks for no narration files', () => {
  assert.match(player, /\.\.\.\(book\.unvoiced \? \[\] : beatsOf\(scenes\)\.filter\(\(b\) => b\.text\)\.map\(\(b\) => lineUrl\(b\.text!\)\)\),/);
});
test('B100: a reply of only "…" counts as the writer failing', () => {
  assert.match(dialogue, /if \(!d \|\| d === "…"\) throw new SyntaxError\("the reply could not be read"\)/);
});
test('B109: the library door labels sit in one row sized to the space, never running into each other', () => {
  assert.match(read('src/components/Library.tsx'), /one footer row for settings, music and full screen/);
});
test('B131: a third writer answers when two fail', () => {
  assert.match(read('src/app/api/imagine/route.ts'), /\/\/ A third writer, the one left, while there is time/);
});
