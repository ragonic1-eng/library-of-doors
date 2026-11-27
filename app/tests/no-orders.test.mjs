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
  assert.match(route, /const kept = spoken && cast\[who\]\.noOrders \? withoutOrders\(said\) : said;/, 'the writer\'s beat is filtered');
});

test('her act gains no feeling, her hands stay hers, and walking away is never a yes', () => {
  assert.match(route, /with no feeling or manner added \(she grins: "you grin", never "you grin, pleased with yourself"\)/);
  assert.match(route, /nothing she carries moves, sounds or rests anywhere unless she said so/);
  assert.match(route, /A question, a kindness, a silence or her walking away is never agreement, not even as a joke/);
  assert.match(route, /nobody takes her going away as a yes; leave her something to answer, not the same kind of ending as before\.\]/);
  assert.match(cards.forcible.redLines[0], /never backs her up or repeats her point/);
});

// The fourth full check, 2026-11-21 (25 in 371): the other mother said "in this house, nothing burns unless I wish it";
// the talk writer put her hand on a cold plate; twice both writers sent a beat that could not be read.
const talk = read('src/app/api/dialogue/route.ts');

test('nobody claims her act happened by their leave, and the narrator never tames it', () => {
  assert.match(route, /Nobody may claim it happened only by their leave, or that it has no power here \(no "nothing burns unless I wish it"\), and the narrator never shows it smaller, briefer or tamer than she said\./);
  assert.match(talk, /you may not claim it happened only by your leave or has no power here \(no "nothing burns unless I wish it"\)/);
});

test('in talks too, the room never says where her hands are', () => {
  assert.match(talk, /from the room itself: never where her hands or feet are, how she moves, or what she holds or touches, unless she said so/);
});

// The fifth full check, 2026-11-21 (30 in 374): the rats bid her "Say more, then." and "Dance then, her. Shake your
// pink feet"; gravel crunched under her wellingtons when she had only said "No."; Mr Bobo heard her "stomping".
test('the rats\' orders are cut whatever the verb, and their questions stay', () => {
  assert.equal(withoutOrders('Say more, then. We like pretty words. What do you think is waiting in that lit room for her?'),
    'We like pretty words. What do you think is waiting in that lit room for her?');
  assert.equal(withoutOrders('Dance then, her. Shake your pink feet and show your yellow-toothed friend. Shall we march closer and see whether it bites?'),
    'Shall we march closer and see whether it bites?');
  const q = 'Do you praise dreams often, or only when they remember your face?';
  assert.equal(withoutOrders(q), q, 'a question that opens on "Do" stays');
});

test('nobody moves her feet or says how she moves unless she said so', () => {
  assert.match(route, /nobody, narrator or person, moves her feet or says how she moves unless she said so \(no "gravel crunches under your wellingtons" when she only spoke, no "you are stomping"\)/);
  assert.match(route, /add nothing she did not do, say or feel, and move nothing of hers \(not her feet, not what she carries\);/);
});

test('a third writer answers when two fail, while her phone still waits', () => {
  assert.match(route, /const order = asked \? \[asked\] : \[\.\.\.two, \.\.\.line\.filter\(\(m\) => !two\.includes\(m\)\)\]\.slice\(0, 3\);/);
  assert.match(route, /const more = \(i: number\) => i < order\.length - 1 && \(i === 0 \|\| 50_000 - \(Date\.now\(\) - T_REQ\) >= 12_000\);/);
  assert.match(route, /if \(i > 1 && !more\(i - 1\)\) break;/);
  assert.match(route, /< 20\) && more\(i\)\) throw new Error\("no paragraphs"\);/, 'a short beat is kept when no one else can be asked');
});
