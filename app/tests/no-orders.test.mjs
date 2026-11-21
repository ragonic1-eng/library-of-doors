import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withoutOrders } from '../src/lib/story/orders.ts';

// Full reply check, 2026-11-21 (26 in 374): the rats told her where to look although their "Never" forbids it; her
// father took her walking off as "guarded approval"; the narrator added "pleased with yourself" to her grin and made
// the key clink in her hand; Miss Forcible backed Miss Spink up.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const route = read('src/app/api/imagine/route.ts');
const cards = JSON.parse(read('src/content/characters/coraline.json'));

test('a person who never gives orders loses every order, and keeps questions and mockery', () => {
  assert.equal(withoutOrders('Not her room. Not theirs. Nearly, nearly. Look at the bed. Look at the walls. Such a clever house.'),
    'Not her room. Not theirs. Nearly, nearly. Such a clever house.');
  assert.equal(withoutOrders('Then go on, open the proper door! Her is so clever.'), 'Her is so clever.');
  assert.equal(withoutOrders('Look under. Sing louder.'), '', 'a paragraph of nothing but orders is dropped');
  const asks = 'Will her wake before the song is done? Will her leave it half-heard?';
  assert.equal(withoutOrders(asks), asks);
  assert.equal(cards.rats.noOrders, true, 'the rats are such people');
  assert.match(route, /const text = spoken && cast\[who\]\.noOrders \? withoutOrders\(said\) : said;/, 'the writer\'s beat is filtered');
});

test('her act gains no feeling, her hands stay hers, and walking away is never a yes', () => {
  assert.match(route, /with no feeling or manner added \(she grins: "you grin", never "you grin, pleased with yourself"\)/);
  assert.match(route, /nothing she carries moves, sounds or rests anywhere unless she said so/);
  assert.match(route, /A question, a kindness, a silence or her walking away is never agreement, not even as a joke/);
  assert.match(route, /nobody takes her going away as a yes; the last paragraph ends on something aimed at her and left open\.\]/);
  assert.match(cards.forcible.redLines[0], /never backs her up or repeats her point/);
});
