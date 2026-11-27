import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyBeat, newProfile, presentAt, relationOf, stretchSent } from '../src/lib/state/profile.ts';

// The research's repairs, before open play (owner, 2026-11-20: "Go with your recommendations then do the repair!").
const book = JSON.parse(readFileSync(new URL('../src/content/books/coraline/book.json', import.meta.url), 'utf8'));
const S = book.scenes;
const route = readFileSync(new URL('../src/app/api/imagine/route.ts', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
const replies = readFileSync(new URL('../scripts/check-replies.mjs', import.meta.url), 'utf8');
const story = readFileSync(new URL('../scripts/check-story.mjs', import.meta.url), 'utf8');
const nameOf = (k) => k;
const beatOf = (moves, who = 'narrator') => ({ paragraphs: [{ who: 'narrator', text: 'The room holds still.' }, { who, text: 'Well.' }], mood: 'wary', mark: null, moves, ambience: null, music: null, sfx: [], offers: [] });

test('the writer is told the true beat number however long the stretch, and what happened before the last four exchanges', () => {
  const turns = [];
  for (let k = 1; k <= 15; k++) turns.push({ role: 'player', text: `*I do thing ${k}.*` }, { role: 'story', text: `What came of thing ${k}.\nMiss Spink: Indeed.` });
  const sent = stretchSent(turns, 15);
  assert.equal(sent.told, 15);
  assert.equal(sent.turns.length, 8, 'the last four exchanges whole');
  assert.equal(sent.before.length, 11, 'every exchange before them, one line each');
  assert.equal(sent.before[0], 'I do thing 1. → What came of thing 1.');
  assert.match(route, /const toldSoFar = body\.told \?\? /, 'the server counts on the phone\'s number');
  assert.match(route, /const earlier = body\.before\?\.length \? body\.before : /);
  assert.match(route, /n: beatNo/, 'the beat number goes back with the beat, for the reply check');
  assert.match(panel, /\.\.\.stretchSent\(turns\.current, told\.current\)/, 'the phone sends it');
});

test('trust and fear go to whoever was with her, not the first of the cast', () => {
  const im = S['1.1'].imagine;
  // Kind to the actresses where they are (the garden, where the stretch begins): both of them feel it.
  let p = applyBeat(newProfile(), book, S['1.1'], im, beatOf(['HEARD_THEM_OUT'], 'forcible'), 'Tell me about the theatre.', null, nameOf);
  assert.equal(relationOf(p, 'spink').trust, 1);
  assert.equal(relationOf(p, 'forcible').trust, 1);
  // The same move tagged where nobody is (the meadow): nobody's trust moves; the move still counts as done.
  p = applyBeat(newProfile(), book, S['1.1'], im, beatOf(['HEARD_THEM_OUT']), 'I was kind.', 'meadow', nameOf);
  assert.deepEqual(p.relations ?? {}, {});
  assert.equal(p.flags.coraline.C_HEARD_THEM_OUT, true);
  // Defying the other mother frightens her, not the other father beside her.
  p = applyBeat(newProfile(), book, S['2.2'], S['2.2'].imagine, beatOf(['DEFIED'], 'other-mother'), 'No.', null, nameOf);
  assert.equal(relationOf(p, 'other-mother').fear, 1);
  assert.equal(relationOf(p, 'other-father').fear, 0);
  assert.deepEqual(presentAt(book, S['1.2'].imagine, 'study'), ['father']);
});

test('who is with her is one reckoning for the writer, her memory and the check (long walk, 2026-11-20)', () => {
  // The actresses belong to no room: they stay in the garden where the stretch began, and do not follow her.
  assert.deepEqual(presentAt(book, S['1.1'].imagine, null), ['spink', 'forcible']);
  assert.deepEqual(presentAt(book, S['1.1'].imagine, 'meadow'), []);
  assert.deepEqual(presentAt(book, S['1.1'].imagine, 'kitchen'), ['mother']);
  // Where the rainy day begins (the kitchen) her father is in his study, as the writer is told.
  assert.deepEqual(presentAt(book, S['1.2'].imagine, null), ['mother']);
  // 2.1: the parents are out, so their rooms are empty, and the actresses and Mr Bobo are in their own flats.
  assert.deepEqual(presentAt(book, S['2.1'].imagine, 'study'), []);
  assert.deepEqual(presentAt(book, S['2.1'].imagine, 'actresses-flat'), ['spink', 'forcible']);
  assert.deepEqual(presentAt(book, S['2.2'].imagine, null), S['2.2'].imagine.cast, 'a stretch with no places: its cast');
  // 2.32 opens on the picture of the other parents watching from the kitchen doorway: they are with her there.
  assert.deepEqual(presentAt(book, S['2.32'].imagine, null), ['other-mother', 'other-father']);
  assert.match(story, /is in the opening picture \(\$\{opening\.still\}\) but not with her where free play begins/);
  // Alone, the voices still hear how she is; and a room with nobody in it is said before she walks there.
  assert.match(route, /still hears how she is \(a bang, a long quiet, a voice that shakes or laughs\) and answers that/);
  assert.match(route, /nobody there: if she goes, at least two paragraphs are still spoken/);
  assert.match(route, /const withHer = presentAt\(book, im, here\)/, 'the writer is told the same');
  assert.match(route, /Not at home this time, whatever the words above say/, 'a room whose person is out says so');
  assert.match(route, /NOBODY IS WITH HER HERE\. Still at least two paragraphs are spoken/, 'alone, she hears the house, never sees anyone walk in');
});

test('the last thing the writer reads before each beat is the rules that slip in long play', () => {
  assert.match(route, /const nudge = `\\n\\n\[The storyteller's reminder, not her words: the one she spoke to answers her FIRST/);
  assert.match(route, /a physical sign or a sense only if it adds something new, never one from an earlier beat; they answer the size of what she did, in what they do; what she says this place or these people are, is so, and they live by it; what she asks of someone \(or says she wants to see of them, clothes off included\), they do something with now, where she can see it, never a flat no, a lecture or a question that hands it back; before anyone speaks, moves or looks, read their "Never" again \(it holds for where they look and what they do, in the narration too\)/);
  assert.match(route, /\+ nudge \}/, 'added to her turn, the last message');
  assert.doesNotMatch(panel, /im\.cast\[0\], tag/, 'the panel no longer gives every move to the first of the cast');
  assert.match(story, /is felt by "\$\{w\}", who is never with her in this stretch/);
});

test('the reply check walks every free stretch to its end, and a ship needs that walk', () => {
  assert.match(replies, /the long walk, all \$\{im\.maxBeats\} beats/);
  assert.match(replies, /stretchSent\(turns, turns\.length \/ 2\)/, 'sent exactly as the phone sends it');
  assert.match(replies, /me = applyBeat\(me, book, sc, im, b, line, at, nameOf\)/, 'her story carried by the game\'s own code');
  assert.match(replies, /the writer was told it is beat/);
  assert.match(replies, /the story did not follow her/);
  assert.match(replies, /walk: walked/);
  assert.match(story, /did not walk the free stretches to their ends/);
  assert.ok(story.includes('rec.walk + rec.fails.filter((f) => / walk, beat \\d+[^:]*: no beat/.test(f)).length >= '), 'a beat that came back empty was walked, and is a fault on record');
});
