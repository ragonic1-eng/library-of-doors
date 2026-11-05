import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProfile } from '../src/lib/state/profile.ts';
import { threadsOf } from '../src/lib/story/threads.ts';

const book = JSON.parse(readFileSync(new URL('../src/content/books/sandman/book.json', import.meta.url), 'utf8'));
const nameOf = (c) => c[0].toUpperCase() + c.slice(1);

test('the end-of-part card lists this part\'s decisions with the roads not taken, and nothing from earlier parts', () => {
  const p = newProfile();
  p.journal = [
    { scene: '1.2', recap: 'Burgess', choice: book.scenes['1.2'].choices[0].text },
    { scene: 'end-ep1', recap: 'end' },
    { scene: '2.2', recap: 'The Three', choice: book.scenes['2.2'].choices[0].text },
    { scene: '2.3', recap: 'Johanna' }, // played, no decision logged
    { scene: '2.4', recap: 'Rachel', choice: book.scenes['2.4'].choices[1].text },
  ];
  const { threads } = threadsOf(book, p, 'end-2a', nameOf);
  assert.deepEqual(threads.map((t) => t.scene), ['2.2', '2.4']);
  assert.equal(threads[0].chose, book.scenes['2.2'].choices[0].text);
  assert.deepEqual(threads[0].others, book.scenes['2.2'].choices.slice(1).map((c) => c.text));
  assert.ok(threads[0].others.length >= 1, 'the Three now offer more than one way to leave');
});

test('standing names only the people she met this part, in words, and only when it is marked', () => {
  const p = newProfile();
  p.journal = [{ scene: '2.3', recap: 'Johanna' }, { scene: '2.4', recap: 'Rachel', choice: 'x' }];
  p.relations = { johanna: { trust: 2, fear: 0 }, burgess: { trust: -5, fear: 3 }, dream: { trust: 1, fear: 0 } };
  const { standing } = threadsOf(book, p, 'end-2a', nameOf);
  assert.deepEqual(standing, ['Johanna trusts you.']);
});

test('no scene closes on a single button any more', () => {
  const single = Object.values(book.scenes).filter((s) => (s.choices ?? []).length === 1).map((s) => s.id);
  assert.deepEqual(single, []);
});
