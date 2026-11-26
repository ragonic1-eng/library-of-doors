import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linesOf } from '../scripts/check-models.mjs';

// Owner's play, 2026-11-22: "There is some part that the game doesn't narrates." "What does the image button means?
// The sound button is to trigger narrating but isn't it already suppose to be default the game should read?"
// And, found in the server's log of the same play: the model that checks each live picture had left the gateway (every
// picture shown unchecked), and the shot planner was cut off (the picture drawn without her words).
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const panel = read('src/components/Imagine.tsx');
const picture = read('src/app/api/picture/route.ts');

test('every paragraph of open play is read aloud unasked, the narrator\'s too', () => {
  assert.doesNotMatch(panel, /const voiced = /, 'no paragraph is left for a tap');
  assert.match(panel, /const ask = \(i: number\) => \{ voices\.current\[i\] \?\?= fetchVoice\(got\[i\]\.text, got\[i\]\.who, undefined, undefined, true\); \};/, 'each voice is asked for once, as it is made');
  assert.match(panel, /ask\(i\);\s+if \(got\[i \+ 1\]\) ask\(i \+ 1\);/, 'this paragraph and the next, not all at once');
  assert.match(panel, /sleep\(Math\.max\(readingMs\(pg\.text\), VOICE_WAIT_MS\)\)/, 'a short paragraph still waits for a slow voice');
});

test('the two small buttons say what they do', () => {
  assert.match(panel, /<span>Hear again<\/span>/);
  assert.match(panel, /<span>\{drawing === i \? "Drawing…" : "Draw this"\}<\/span>/);
  assert.match(read('src/app/globals.css'), /\.beat-tools button \{[^}]*text-transform: uppercase;[^}]*\}/);
});

test('the picture gate is a line of models, and the planner has time on a slow day', () => {
  assert.match(picture, /const GATE_MODELS = \(process\.env\.MODEL_PICTURE_GATE \?\? "claude-haiku-5-5,gemini-3\.1-flash-lite,gemini-3\.8-flash,grok-4\.5,gemini-3\.5-flash"\)/);
  assert.match(picture, /for \(const model of GATE_MODELS\.slice\(2\)\) \{/);
  assert.match(picture, /return Promise\.any\(adultFirst\(PLANNERS, [^)]*\)\.map\(one\)\)\.catch\(\(\) => null\);/, 'the planners at once (2026-11-27)');
  assert.match(picture, /const PLAN_WAIT_MS = 10_000;/);
  assert.ok(picture.includes('gate(room, d.data, mime, momentLine, looks, wears, Math.min(40_000, 84_000 - (Date.now() - T0)))'), 'the gate keeps inside her wait');
});

test('the model check reads each line of models from the source', () => {
  assert.deepEqual(linesOf('x.ts', 'const A = (process.env.MODEL_PICTURE_GATE ?? "gemini-3.5-flash,gemini-3.8-flash").split(",");\nconst R = list(process.env.MODEL_READER, "gpt-4.1-mini,glm-5.3-flash");\nconst B = process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1";'),
    [['x.ts: MODEL_PICTURE_GATE', ['gemini-3.5-flash', 'gemini-3.8-flash']], ['x.ts: MODEL_READER', ['gpt-4.1-mini', 'glm-5.3-flash']]]);
  assert.match(read('package.json'), /check-story\.mjs && node --env-file=\.env\.local scripts\/check-models\.mjs && vercel deploy/, 'it runs before every deploy');
  assert.match(read('src/lib/server/gateway.ts'), /tts: process\.env\.MODEL_TTS \?\? "gpt-audio",/, 'the voice named first is one the gateway serves');
});
