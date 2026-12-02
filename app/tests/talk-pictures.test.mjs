import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// Owner, 2026-11-23, a screenshot of the cat's talk (the cat had become a woman in a white dress, and the picture was
// still the cat): "Look there is no button to generate image nether did you create another image after use input new
// convo!"
test('a talk can be drawn: the picture maker takes a talk scene, with whoever the talk is with', () => {
  const route = read('src/app/api/picture/route.ts');
  assert.match(route, /const im = scene\?\.imagine, cv = scene\?\.conversation;/);
  assert.match(route, /if \(!book \|\| !scene \|\| !\(im \|\| cv\) \|\| !moment\)/);
  assert.match(route, /const cast = im\?\.cast \?\? \[cv!\.character, \.\.\.\(cv!\.watchers \?\? \[\]\)\];/);
  assert.match(route, /const where = im\?\.place \?\? \(\[scene\.where, scene\.summary, cv\?\.canon\?\.\[0\]\]\.filter\(Boolean\)\.join\(". "\) \|\| ""\);/);
  assert.doesNotMatch(route, /\bim\.(cast|place|roam|watchers)\b/, 'nothing assumes free play');
});

test('after each answer a reader decides whether there is something new to see; words alone keep the picture', () => {
  const route = read('src/app/api/picture/route.ts'), player = read('src/components/Player.tsx');
  assert.match(route, /async function worthDrawing\(line: string, beat: string\): Promise<boolean>/);
  assert.match(route, /if \(raw\?\.auto === true && !\(await worthDrawing\(line, beatText\)\)\) return new NextResponse\(null, \{ status: 204 \}\);/);
  assert.match(player, /if \(!c && !freeze && line\?\.trim\(\)\) void drawTalk\(shown, line, !line\.includes\("\*"\)\);/, 'not when the talk ends or freezes; an act in asterisks is always drawn');
  assert.match(route, /Talk, a look, a feeling, or a small gesture made while talking|No only when it is talk, a look, a feeling, or a small gesture made while talking/);
  assert.match(player, /if \(res\.status === 204\) return; \/\/ nothing new to see: the picture stays/);
});

test('every line of a talk has Draw this, counted with free play, and a drawn picture is not hidden by the loop', () => {
  const player = read('src/components/Player.tsx'), panel = read('src/components/Imagine.tsx');
  assert.match(panel, /export const PICTURES = Number\.POSITIVE_INFINITY;/);
  assert.match(player, /import Imagine, \{[^}]*\bPICTURES\b[^}]*\} from "@\/components\/Imagine";/);
  assert.match(player, /onClick=\{\(\) => void drawTalk\(history, lastMine, false, i\)\}/);
  assert.match(player, /<span>\{drawingTalk === i \? "Drawing…" : "Draw this"\}<\/span>/);
  assert.match(player, /commit\(wearState\(applyEffect\(profileRef\.current \?\? p, book\.id, \{ vars: \{ pictures: 1 \} \}\), book\.id, namesIn\(/);
  assert.match(player, /const talker = phase === "talk" && !layers\[layers\.length - 1\]\?\.drawn \? scene\.conversation\?\.character : undefined;/);
});
