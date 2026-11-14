import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProfile, recallLine, recallOf, restartBook, witness } from '../src/lib/state/profile.ts';

// A memory for each character (owner, 2026-11-14: "what she answers, later in the game the game doesn't remember there
// is a pre-context. Make sure each character had their own memory").
const book = JSON.parse(readFileSync(new URL('../src/content/books/coraline/book.json', import.meta.url), 'utf8'));
const S = book.scenes;

test('each character remembers only what she said where they were; the storyteller has all of it', () => {
  let p = witness(newProfile(), 'coraline', S['1.1'], ['spink', 'forcible'], 'My grandmother kept *bees*.', 'Miss Forcible answered: Bees are honest.');
  p = witness(p, 'coraline', S['2.2'], ['other-mother', 'other-father'], 'My real mother burns the toast.');
  assert.equal(recallOf(p, 'coraline').length, 2);
  assert.deepEqual(recallOf(p, 'coraline', 'forcible').map((r) => r.her), ['My grandmother kept bees.']);
  assert.deepEqual(recallOf(p, 'coraline', 'other-mother').map((r) => r.her), ['My real mother burns the toast.']);
  assert.equal(recallOf(p, 'coraline', 'cat').length, 0, 'the cat was at neither');
  assert.equal(recallLine(recallOf(p, 'coraline')[0]), '- In the garden of the real house, she said or did: "My grandmother kept bees." (Miss Forcible answered: Bees are honest.)', 'filed under the place in plain words, not a scene title');
  assert.equal(witness(p, 'coraline', S['1.1'], ['spink'], '  ').recall.coraline.length, 2, 'silence is not a memory');
});

test('a book started again forgets what was said in it, and only in it', () => {
  let p = witness(newProfile(), 'coraline', S['1.1'], ['spink'], 'Hello.');
  p = witness(p, 'neverwhere', { id: '1.1', title: 'A bridge' }, ['door'], 'I will come.');
  const again = restartBook(p, 'coraline', '0.1');
  assert.equal(recallOf(again, 'coraline').length, 0);
  assert.equal(recallOf(again, 'neverwhere').length, 1);
});

test('every Coraline scene where she speaks or acts names its place, and the right people are listening', () => {
  for (const s of Object.values(S)) if (s.imagine || s.conversation) assert.ok(s.where, `${s.id} has a place for its memories`);
  assert.deepEqual(S['1.5'].conversation.watchers, ['spink', 'forcible'], 'the joint talk is remembered by each actress, and reads what each was told');
  assert.ok(S['2.5'].imagine.watchers.includes('other-mother'), 'the other mother knows what happens in her house');
  assert.ok(!(S['2.4'].conversation.watchers ?? []).includes('other-mother'), 'the cat is not hers');
});

test('the writers are told: a memory per person, their looks, and a dead end takes its memories back', () => {
  const steer = readFileSync(new URL('../src/app/api/imagine/route.ts', import.meta.url), 'utf8');
  assert.match(steer, /REMEMBERS OF HER \(was there for it\)/);
  assert.match(steer, /Looks, always: \$\{c\.look\}/);
  assert.match(steer, /may speak ONLY of what is listed under their own name/);
  assert.doesNotMatch(steer, /HER STORY SO FAR/, 'the storyteller is not handed everything she said: a person in the room repeated what only someone elsewhere had heard');
  const talk = readFileSync(new URL('../src/app/api/dialogue/route.ts', import.meta.url), 'utf8');
  assert.match(talk, /YOUR OWN MEMORY OF HER\./);
  assert.match(talk, /r\.by\.some\(\(who\) => mine\.includes\(who\)\)/);
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /recall: \[\.\.\.\(p\.recall\?\.\[book\.id\] \?\? \[\]\)\]/, 'kept at each checkpoint');
  assert.match(player, /cp\.recall \? \{ recall:/, 'and put back when the story rolls back');
});
