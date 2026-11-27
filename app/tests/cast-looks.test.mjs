import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-27: "there is scene again where Miss Forcible turn into Caucasian instead of Asian". Her picture
// lock (what the still maker is told with her sheet) never said she is Japanese, and the fog still drew her, small at
// the back, as a white woman. Whatever heritage a person's card names, their picture lock names too.
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const HERITAGE = /\b(Japanese|Chinese|Korean|Malaysian|Indian|Eastern European|African|Caribbean)\b/g;

test('every Coraline picture lock names the heritage the card gives', () => {
  const cards = read('src/content/characters/coraline.json'), cast = read('../production/coraline-cast.json').characters;
  let checked = 0;
  for (const [key, card] of Object.entries(cards)) {
    const named = [...new Set(card?.look?.match(HERITAGE) ?? [])];
    if (!named.length || !cast[key]?.lock) continue;
    for (const h of named) assert.match(cast[key].lock, new RegExp(h), `${key}: the card says ${h}, the picture lock does not`);
    checked++;
  }
  assert.ok(checked >= 5, `only ${checked} locks checked`);
});

test('the actresses are drawn with Japanese faces, however small in the frame', () => {
  const cast = read('../production/coraline-cast.json').characters;
  assert.match(cast.forcible.lock, /British Japanese actress of about thirty-eight with a Japanese face \(never a European one, however small or far off she is in the frame\)/);
  assert.match(cast.spink.lock, /British Japanese retired leading lady/);
  assert.match(cast['young-spink'].lock, /her same British Japanese face/);
  assert.match(cast['young-forcible'].lock, /her same Japanese face/);
});
