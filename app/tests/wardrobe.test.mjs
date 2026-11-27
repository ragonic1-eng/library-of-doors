import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wardrobeOf } from '../scripts/wardrobe.mjs';

// Owner, 2026-11-22: "Fix her clithed". A picture made while she played the hall at night drew her in the blue
// raincoat; the story has her in her dressing gown there. And: "Regarding drawing there is no need if the context of
// speech from user is minimal but if it calls for a sccene change or a action you can call for a new scene image."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const picture = read('src/app/api/picture/route.ts');
const panel = read('src/components/Imagine.tsx');
const writer = read('src/app/api/imagine/route.ts');
const wardrobe = JSON.parse(read('src/content/wardrobe.json'));
const book = JSON.parse(read('src/content/books/coraline/book.json'));

test('her clothes in live pictures are the cast record\'s, scene by scene', () => {
  const cast = JSON.parse(read('../production/coraline-cast.json'));
  assert.deepEqual(wardrobe.coraline, wardrobeOf(cast), 'run  node scripts/wardrobe.mjs  after a look changes');
  const order = Object.keys(book.scenes);
  const wears = (id) => wardrobe.coraline.find((w) => order.indexOf(w.from) <= order.indexOf(id) && order.indexOf(id) <= order.indexOf(w.to))?.look ?? '';
  assert.match(wears('1.3'), /dressing gown/, 'the hall at night');
  assert.match(wears('1.31'), /dressing gown/);
  assert.match(wears('1.4'), /raincoat/, 'the fog');
  assert.match(wears('2.32'), /cream jumper/, 'the other flat');
  for (const [id, s] of Object.entries(book.scenes)) if (s.imagine) assert.ok(wears(id), `scene ${id} has open play and no look for her`);
  for (const w of wardrobe.coraline) assert.doesNotMatch(w.look, /\)\s*$/, 'no note for the still-makers reaches the image model');
});

test('the picture route dresses her by the scene and asks the gate about it', () => {
  assert.match(picture, /import WARDROBE from "@\/content\/wardrobe\.json";/);
  assert.match(picture, /const heroine = \(h: number, wears: string\) =>/);
  assert.match(picture, /in the sleeves of exactly this and nothing else \(\$\{wears\}\)/);
  assert.match(picture, /"heroine_clothes": if the viewer's own sleeves show, are they the sleeves of this/);
  assert.match(picture, /const MINOR = new Set\(\["same_light", "shows_moment", "heroine_clothes"\]\);/, 'a second try may stand with it');
});

test('a picture is drawn unasked only for an action or a change to be seen', () => {
  assert.match(writer, /"seen": true when what she did is an ACTION, or the beat brings a change that can be SEEN/);
  assert.match(writer, /false when she only spoke, asked, answered, looked, listened or waited/);
  assert.match(writer, /seen: raw\.seen === true \|\| \(raw\.seen !== false && !!m\),/);
  assert.ok(panel.includes('const calls = !!b.mark || (b.seen ?? said.includes("*"));'), 'the writer\'s word, else an act in asterisks');
  assert.ok(panel.includes('if (calls && !arrived && !last && !pictured && shows >= 0)'), 'never on a beat the story\'s own film follows');
  assert.doesNotMatch(panel, /The first beat of a stretch is drawn unasked/, 'talk alone on the first beat draws nothing');
  assert.match(panel, /const PICTURES = Number\.POSITIVE_INFINITY;/);
});
