import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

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

test('and every card names the heritage its picture lock gives (live pictures are drawn from the card words)', () => {
  const cards = read('src/content/characters/coraline.json'), cast = read('../production/coraline-cast.json').characters;
  for (const [key, c] of Object.entries(cast)) {
    const named = [...new Set(c?.lock?.match(HERITAGE) ?? [])];
    if (!cards[key]?.look) continue;
    for (const h of named) assert.match(cards[key].look, new RegExp(h), `${key}: the picture lock says ${h}, the card's look does not`);
  }
  // Lucienne's Coraline card said "pale skin, dark hair"; her approved sheet is a Black woman with silver hair.
  assert.match(cards.lucienne.look, /Black woman of great age with deep warm brown skin, silver-grey hair/);
  assert.doesNotMatch(cards.lucienne.look, /pale skin/);
});

// The character research (production/profiles, 2026-11-27) found more words that would draw someone else.
test('the Sandman and Neverwhere look words are true to the approved sheets', () => {
  const L = read('src/content/looks.json');
  assert.match(L.sandman.matthew, /a large common raven/, 'Matthew\'s words were Orphea\'s: a picture with the raven drew a woman');
  assert.doesNotMatch(L.sandman['lyta-door'], /pregnant\b(?! *[,.])|heavily pregnant|eight months/i, 'Lyta at the door has lost her son; her still is not pregnant');
  assert.match(L.sandman['lyta-door'], /NOT pregnant/);
  for (const k of ['alex', 'alex-old', 'alex-child', 'alex-1947', 'alex-freer']) assert.match(L.sandman[k], /Chinese/, `${k}: Alex's heritage`);
  for (const k of ['ratspeaker', 'earl', 'oldwoman', 'iliaster', 'oldbailey']) assert.match(L.neverwhere[k], /\bwhite\b/, `${k}: no heritage named`);
  assert.match(L.neverwhere.lucienne, /Black woman/);
  // the media files are not in git: checked where they were cut (a deploy worktree has no public/clips)
  for (const b of ['sandman', 'neverwhere']) for (const f of existsSync(new URL(`../public/clips/${b}/sheets`, import.meta.url)) ? readdirSync(new URL(`../public/clips/${b}/sheets`, import.meta.url)) : []) {
    const k = f.replace(/\.jpg$/, ''), card = read(`src/content/characters/${b}.json`)[k];
    if (card?.speakers) continue; // a group card's sheet is its people's approved sheets side by side (2026-11-27)
    assert.ok(L[b][k], `${b}/${k} has a sheet but no look words`);
  }
});

test('the actresses are drawn with Japanese faces, however small in the frame', () => {
  const cast = read('../production/coraline-cast.json').characters;
  assert.match(cast.forcible.lock, /British Japanese actress of about thirty-eight with a Japanese face \(never a European one, however small or far off she is in the frame\)/);
  assert.match(cast.spink.lock, /British Japanese retired leading lady/);
  assert.match(cast['young-spink'].lock, /her same British Japanese face/);
  assert.match(cast['young-forcible'].lock, /her same Japanese face/);
});
