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
  // (The rule "HER STORY SO FAR STEERS", 2026-11-22, is a rule about the stretch's own turns, not that list.)
  assert.doesNotMatch(steer, /HER STORY SO FAR(?! STEERS)/, 'the storyteller is not handed everything she said: a person in the room repeated what only someone elsewhere had heard');
  const talk = readFileSync(new URL('../src/app/api/dialogue/route.ts', import.meta.url), 'utf8');
  assert.match(talk, /YOUR OWN MEMORY OF HER\./);
  assert.match(talk, /mine\.has\(personOf\(body\.bookId, who\)\)/, 'the same person at another age shares the memory');
  assert.match(talk, /two \|\| kept\.length/, 'every book gets its own memory once she has said something in it');
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /recall: \[\.\.\.\(p\.recall\?\.\[book\.id\] \?\? \[\]\)\]/, 'kept at each checkpoint');
  assert.match(player, /cp\.recall \? \{ recall:/, 'and put back when the story rolls back');
});

// Books One and Two (owner, 2026-11-14: "Add memory for sandman and neverwhere").
const cast = (b) => JSON.parse(readFileSync(new URL(`../src/content/characters/${b}.json`, import.meta.url), 'utf8'));
const other = (b) => JSON.parse(readFileSync(new URL(`../src/content/books/${b}/book.json`, import.meta.url), 'utf8')).scenes;

test('in Sandman and Neverwhere every talk names its place, and its listeners have cards', () => {
  for (const b of ['sandman', 'neverwhere']) {
    const sc = other(b), cards = cast(b);
    for (const s of Object.values(sc)) if (s.conversation) {
      assert.ok(s.where, `${b} ${s.id} has a place for its memories`);
      for (const w of s.conversation.watchers ?? []) assert.ok(cards[w], `${b} ${s.id}: ${w} has a card`);
    }
  }
  assert.deepEqual(other('neverwhere')['9.4'].conversation.watchers, ['door', 'marquis', 'hunter'], "the earl's court is heard by the whole party");
  assert.ok(!other('neverwhere')['16.3'].conversation.watchers, "Lamia's kiss is private: she let the others go ahead");
});

test('Alex at eight, at thirty-one and at seventy is one man with one memory of her', () => {
  const cards = cast('sandman');
  for (const k of ['alex-child', 'alex-1947', 'alex-freer', 'alex-old']) assert.equal(cards[k].person, 'alex');
  assert.equal(cards['hob-1889'].person, 'hob');
  assert.equal(cards['death-end'].person, 'death');
  const p = witness(newProfile(), 'sandman', other('sandman')['1.3a'], ['alex-child'], 'Your father keeps the key in the clock.');
  const person = (k) => cards[k]?.person ?? k;
  assert.equal(recallOf(p, 'sandman').filter((r) => r.by.some((w) => person(w) === person('alex-old'))).length, 1);
  assert.equal(recallLine(recallOf(p, 'sandman')[0]).startsWith("- In Alex's dream of the walled garden"), true); // where it happened, not the scene's room (C24, the kite)
});
