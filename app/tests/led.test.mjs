import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyConsequence, applyEffect, newProfile, route } from '../src/lib/state/profile.ts';

// Led open play (owner, 2026-11-14: "the game can be leading but the player gets to generate its subsequent scene...
// more endings but fixed ones"). Coraline Part One: long stretches she steers, each leading to a fixed moment.
const book = JSON.parse(readFileSync(new URL('../src/content/books/coraline/book.json', import.meta.url), 'utf8'));
const S = book.scenes;
const stretches = Object.values(S).filter((s) => s.imagine);

/** Walk on from a scene by always taking the first choice (or its branch), until a scene of type "end". */
function walk(from, p) {
  const seen = [];
  let id = from;
  while (id && !seen.includes(id) && seen.length < 40) {
    seen.push(id);
    const sc = S[id];
    if (sc.type === 'end') break;
    const c = (sc.choices ?? [])[0];
    if (c) p = applyEffect(p, 'coraline', c.effects);
    id = route(p, 'coraline', c ?? sc);
  }
  return seen;
}
const after = (sceneId, tag, p = newProfile()) => applyConsequence(p, 'coraline', S[sceneId].imagine.cast[0], tag, S[sceneId].imagine.moves[tag]);

// Mostly hers (owner, 2026-11-18): ten stretches, 80 beats, and the scenes cut back to their fixed moments.
test('most of the book is hers to steer: thirteen stretches (ten in Part One, three in Part Two), each long one says where it leads', () => {
  assert.equal(stretches.length, 13);
  assert.ok(stretches.reduce((n, s) => n + s.imagine.maxBeats, 0) >= 80, 'at least 80 beats of her own');
  for (const s of stretches) if (s.imagine.maxBeats > 3) assert.ok(s.imagine.goal, `${s.id} says where the story is leading her`);
  assert.deepEqual(stretches.filter((s) => s.imagine.where === 'real').map((s) => s.id), ['1.1', '1.2', '1.3', '1.4', '2.1', '3.1'], 'the real house is hers to steer too');
});

test('her own play can arrive at a scene\'s fixed moments: every "takes" names a choice of its scene', () => {
  let n = 0;
  for (const s of stretches) for (const m of Object.values(s.imagine.moves ?? {})) if (m.takes) { n++; assert.ok(s.choices.some((c) => c.id === m.takes), `${s.id}: ${m.takes}`); }
  assert.ok(n >= 10, 'ten or more arrivals');
  const panel = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
  assert.match(panel, /finish\(arrived\?\.takes\)/, 'an arrival ends the stretch and hands its choice on');
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /runTimeline\(sc\.imagine\.back, token\)\)\) return;\s*if \(arrived\) return void choose\(arrived\)/, 'the story calls her back, then the choice plays as if she had picked it');
});

test('exploring the other flat has three ways out, and each leads somewhere different', () => {
  assert.deepEqual(walk('2.31', after('2.32', 'OUT_TO_GARDEN')).slice(0, 3), ['2.31', '2.4', '2.5'], 'the garden: the cat first');
  const theatreFirst = walk('2.31', after('2.32', 'DOWN_TO_LIGHTS'));
  assert.deepEqual(theatreFirst.slice(0, 5), ['2.31', '2.5', '2.51', '2.4', '2.6'], 'the lights: the theatre first, then the cat, then the buttons');
  assert.deepEqual(walk('2.31', after('2.32', 'BACK_THROUGH_DOOR')), ['2.31', '2.98'], 'the passage: home before supper');
});

test('Part One has four fixed endings and a dead end, each with its video', () => {
  const ends = Object.values(S).filter((s) => s.type === 'end' && !s.id.startsWith('3.')); // Part Two closes on 3.99, checked below
  assert.ok(S['3.99'].type === 'end' && S['3.99'].beats.some((b) => b.clip), 'Part Two ends on video too');
  assert.deepEqual(ends.filter((s) => !s.retryFrom).map((s) => s.id).sort(), ['2.96', '2.97', '2.98', '2.99']);
  assert.deepEqual(ends.filter((s) => s.retryFrom).map((s) => s.id), ['2.69']);
  for (const s of ends) assert.ok(s.beats.some((b) => b.clip), `${s.id} plays on video`);
  const from = (p) => route(p, 'coraline', S['2.62']);
  assert.equal(from(newProfile()), '2.99', 'she said no: the door locked');
  assert.equal(from(applyEffect(newProfile(), 'coraline', { flags: { BUTTONS_OPEN: true }, vars: { cat: 2 } })), '2.96', 'she said she would think about it: the plate kept warm');
  assert.equal(from(applyEffect(newProfile(), 'coraline', { vars: { cat: 2 } })), '2.97', 'she said no and the cat is her friend: the cat\'s road');
  const names = ends.filter((s) => !s.retryFrom).map((s) => s.beats.find((b) => b.card?.startsWith('Ending'))?.card);
  assert.equal(new Set(names).size, 4, 'each ending is named on screen');
});
