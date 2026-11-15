import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProfile } from '../src/lib/state/profile.ts';
import { threadsOf } from '../src/lib/story/threads.ts';

const book = JSON.parse(readFileSync(new URL('../src/content/books/sandman/book.json', import.meta.url), 'utf8'));
const nameOf = (c) => { const n = c.split('-')[0]; return n[0].toUpperCase() + n.slice(1); }; // as the player names them: alex-old is Alex

test('the end-of-part card lists this part\'s decisions with the roads not taken, and nothing from earlier parts', () => {
  // A save as the game really keeps it: the journal never holds an end-of-part card (it has no recap), and does hold
  // a dead end (it has one). The scenes she has been to, in order, say where the part began.
  const p = newProfile();
  p.journal = [
    { scene: '1.2', recap: 'Burgess', choice: book.scenes['1.2'].choices[0].text },
    { scene: '2.2', recap: 'The Three', choice: book.scenes['2.2'].choices[0].text },
    { scene: 'end-2.4-fail', recap: 'Too fast' }, // a dead end met on the way, then gone back from
    { scene: '2.3', recap: 'Johanna' }, // played, no decision logged
    { scene: '2.4', recap: 'Rachel', choice: book.scenes['2.4'].choices[1].text },
  ];
  const visited = ['0.0', '1.1', '1.2', '2.1', 'end-ep1', '2.2', 'end-2.4-fail', '2.3', '2.4', 'end-2a'];
  const { threads } = threadsOf(book, p, 'end-2a', nameOf, visited);
  assert.deepEqual(threads.map((t) => t.scene), ['2.2', '2.4'], 'this part only: nothing from Part One, and the dead end does not cut the list short');
  assert.equal(book.scenes['end-ep1'].recap, undefined, 'an end-of-part card has no recap, so the journal never holds it');
  assert.deepEqual(threadsOf(book, p, 'end-ep1', nameOf, ['0.0', '1.1', '1.2', '2.1', 'end-ep1']).threads.map((t) => t.scene), ['1.2'], 'the first card lists Part One');
  assert.equal(threads[0].chose, book.scenes['2.2'].choices[0].text);
  assert.deepEqual(threads[0].others, book.scenes['2.2'].choices.slice(1).map((c) => c.text));
  assert.ok(threads[0].others.length >= 1, 'the Three now offer more than one way to leave');
});

test('standing names only the people she met this part, in words, and only when it is marked', () => {
  const p = newProfile();
  p.journal = [{ scene: '2.3', recap: 'Johanna' }, { scene: '2.4', recap: 'Rachel', choice: 'x' }];
  p.relations = { johanna: { trust: 2, fear: 0 }, burgess: { trust: -5, fear: 3 }, dream: { trust: 1, fear: 0 } };
  const { standing } = threadsOf(book, p, 'end-2a', nameOf, ['2.3', '2.4', 'end-2a']);
  assert.deepEqual(standing, ['Johanna trusts you.']);
});

test('one person is named once, however many ages she met them at', () => {
  const p = newProfile();
  p.journal = ['1.3a', '1.4z', '1.4m', '1.5'].map((scene) => ({ scene, recap: 'Alex' }));
  p.relations = { 'alex-child': { trust: 3, fear: 0 }, 'alex-1947': { trust: 2, fear: 0 }, alex: { trust: 2, fear: 0 }, 'alex-old': { trust: 4, fear: 0 } };
  const { standing } = threadsOf(book, p, 'end-ep1', nameOf, ['1.3a', '1.4z', '1.4m', '1.5', 'end-ep1']);
  assert.deepEqual(standing, ['Alex trusts you.']);
});

test('no scene closes on a single button any more', () => {
  const single = Object.values(book.scenes).filter((s) => (s.choices ?? []).length === 1).map((s) => s.id);
  assert.deepEqual(single, []);
});
