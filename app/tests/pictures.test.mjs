import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Owner, 2026-11-21: test scene generation for "image accuracy to user prompt; game understanding of game context and
// history event; image style relevancy to the game; image issue: character look different, extra finger, wrong body
// build, wrong body proportions, glitch pose, hand arm pass through wall like ghost. When user key in their input you
// are to study how the scene would look like."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const route = read('src/app/api/picture/route.ts'), panel = read('src/components/Imagine.tsx');

test('the shot is studied before it is drawn, from the whole moment and its history', () => {
  assert.match(route, /async function planShot\(/);
  assert.match(route, /const PLANNERS = \(process\.env\.MODEL_PICTURE_PLAN \?\? "gpt-5\.4-mini,gemini-3\.6-flash,gpt-4\.1-mini"\)/);
  assert.match(route, /faceOnly\(p\.card\.look\)/, 'the planner is never sent clothes (a content filter refused five plans in eight)');
  assert.match(route, /Keep every detail of what she said she does exactly/);
  assert.match(route, /What she does, in her own words/);
  assert.match(route, /WHAT STAYS DONE IN THIS HOUSE/, 'her lasting marks reach the planner');
  assert.match(panel, /line: line \?\? undefined, beat: list\.map\(\(\{ who, text \}\) => \(\{ who, text \}\)\), memo: memo\.current \|\| undefined, marks,/, 'the phone sends her act, the whole beat, the record and the marks');
});

test('everyone in the moment is drawn from their sheet, at their true height, in the right room', () => {
  assert.match(route, /const keys = pool\.filter\(\(k\) => near\.includes\(k\) \|\| beat\.some/, 'whoever speaks or is named comes with their sheet');
  assert.match(route, /const still = place\?\.still \?\? /, 'the room is where the stretch began, not the scene\'s last still');
  assert.match(route, /import HEIGHTS from "@\/content\/heights\.json"/);
  assert.match(route, /long, straight black hair loose well past her shoulders/, 'her look as the cast record locks it');
  // The heights are the cast record's own.
  const heights = JSON.parse(read('src/content/heights.json'));
  for (const f of readdirSync(new URL('../../production/', import.meta.url)).filter((f) => f.endsWith('-cast.json'))) {
    const book = f.replace('-cast.json', ''), cast = JSON.parse(readFileSync(new URL(`../../production/${f}`, import.meta.url), 'utf8'));
    for (const [k, v] of Object.entries(cast.characters ?? {})) if (typeof v.height === 'number') assert.equal(heights[book]?.[k], v.height, `${book} ${k}: heights.json differs from the cast record`);
  }
});

test('bodies, contact and the thing she named are guarded in the prompt and by the gate', () => {
  assert.match(route, /Every hand has five fingers and a thumb/);
  assert.match(route, /nothing passes through anything/);
  for (const k of ['anatomy', 'no_clipping', 'each_once', 'people_match', 'shows_moment', 'heroine_look', 'same_room', 'photographic', 'no_stray_parts'])
    assert.match(route, new RegExp(`"${k}": `), `the gate asks ${k}`);
  assert.match(route, /a dog lead with no dog on it is false/);
  assert.match(route, /THE LAST TRY OF THIS PICTURE FAILED THESE CHECKS/, 'a second try is told what failed');
  assert.match(route, /const MINOR = new Set\(\["same_light", "shows_moment", "heroine_clothes"\]\)/);
  assert.match(route, /WHAT SHE DID IS SHOWN AS IT IS: nothing softened/);
  assert.match(panel, /signal: AbortSignal\.timeout\(95_000\)/);
});
