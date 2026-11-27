import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { echoes } from '../src/lib/story/echo.ts';

// Owner's play, 2026-11-22: "The reply get repetitive. Check my history of chat with the bot. It always ended up
// default same answer." "I kept getting stuck at the father. Natter what I say the image scene doesn't change much."
// Replayed that day in the hall (1.3): every beat brought back "dust and cardboard", "the hum of the bathroom light"
// and "from the drawing-room end comes the dry t-t-t-t again"; her father stood in the kitchen doorway with his glass
// while she turned demonic, bled on the wall and broke the windows; and the sprite that possessed HER changed "the
// thing in the hall" instead.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const route = read('src/app/api/imagine/route.ts');
const check = read('scripts/check-replies.mjs');
const book = JSON.parse(read('src/content/books/coraline/book.json'));

test('the measure finds what a beat says again, and lets a place be named', () => {
  const one = 'Dust and cardboard stir. In the kitchen doorway your father stills with the glass halfway up. The hum of the bathroom light sits behind you.';
  const two = 'The hum of the bathroom light turns thin. From the drawing room end comes the dry t-t-t-t again. In the drawing room something moves.';
  const three = 'From the drawing room end, by the corner, comes the dry t-t-t-t again, small and quick. You are in the drawing room now.';
  assert.deepEqual(echoes([one], two), ['the hum of the bathroom light']);
  assert.deepEqual(echoes([one, two], three), ['from the drawing room end', 'comes the dry tttt again']);
  assert.deepEqual(echoes(['Then a quick t-t-t-t in the dark.'], 'Under the stairs: t-t-t-t.'), [], 'the story\'s own sound may come again');
  assert.deepEqual(echoes([two], 'You go and stand in the drawing room.'), [], 'a place named again is not an echo');
  assert.deepEqual(echoes([], one), []);
  assert.deepEqual(echoes(['Miss Spink says it is so.'], 'Miss Spink says it is so.', ['Miss Spink']), [], 'names come again freely');
});

test('the writer is given only the senses not yet used, and told to bring nothing back', () => {
  assert.match(route, /const worn = im\.senses\.filter\(/);
  assert.match(route, /5\. THE SENSES\. Only when it belongs to what is happening and is new, at most one, never as the opening and never the same one twice in this stretch; most beats need none\. If one is wanted, from these: \$\{fresh\.join\("; "\)\}\./);
  assert.match(route, /Every sense listed for this place has been used in this stretch/);
  assert.match(route, /NOTHING TWICE: read your earlier beats below before you write, and bring nothing of them back/);
  assert.match(route, /SOMETHING CHANGES: each beat leaves the place, the people or the trouble different/);
  assert.match(route, /people do not stay where the place first put them/);
  assert.match(route, /many beats need none\), through something physical the narrator notices, never one already used in this stretch: not twice a hand or a glass that stops/);
  assert.match(route, /told: body\.turns\.filter\(\(t\) => t\.role === "story"\)\.map\(\(t\) => t\.text\)/, 'from the beats her phone sends');
});

test('people answer the size of what she did, and what happens to her happens to her', () => {
  assert.match(route, /They answer the SIZE of it: a small thing gets a small answer; a great one/);
  assert.match(route, /that shows in what they DO \(they run to her, back away, shout, weep, snatch something up, come out of their room, leave\)/);
  assert.match(route, /it happens to HER, in her words, not to some other thing in the room/);
  assert.match(route, /they answer the size of what she did, in what they do;/, 'and in the reminder read last');
});

test('no scene fixes a person in one spot for every beat', () => {
  const hall = book.scenes['1.3'].imagine.place;
  assert.doesNotMatch(hall, /In every beat he says something to her/);
  assert.match(hall, /He does not stay there: he answers what she does/);
  assert.match(hall, /she calls out, and comes out when something alarms her/);
  assert.match(book.scenes['1.2'].imagine.place, /that is only how it begins/);
  assert.match(book.scenes['2.1'].imagine.place, /a different way each time/);
});

test('the reply check fails a beat that says two things again', () => {
  assert.match(check, /import \{ echoes \} from "\.\.\/src\/lib\/story\/echo\.ts";/);
  assert.match(check, /const e = echoes\(told\.slice\(-4\), text, NAMES\);/);
  assert.match(check, /if \(e\.length >= 2\) fail\(where, `says again what an earlier beat said/);
  assert.equal(check.split('again(').length - 1, 3, 'in the beats in a row and in the long walk (and its own definition)');
});
