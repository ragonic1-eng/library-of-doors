import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linesOf, sameButPerson } from '../scripts/you-lines.mjs';

// "You" everywhere (owner, 2026-11-16): the narrator speaks to her. The rewrite may change the person and nothing else.
test('a rewritten line passes only when nothing but the person changed', () => {
  const ok = [
    ['Aurie kneels. There is blood on her fingertips.', 'You kneel. There is blood on your fingertips.'],
    ['She walked away from the Dreaming years ago, and has a life now.', 'You walked away from the Dreaming years ago, and have a life now.'],
    ['Aurie lifts her. She is surprisingly light.', 'You lift her. She is surprisingly light.'], // the girl stays "her"
    ["She's not sure. Aurie's hands are cold.", "You're not sure. Your hands are cold."],
    ['She does not answer. She was never his.', 'You do not answer. You were never his.'],
    ['She watches, and she carries it herself.', 'You watch, and you carry it yourself.'],
  ];
  for (const [a, b] of ok) assert.equal(sameButPerson(a, b), null, `${a} -> ${b}`);
  assert.match(sameButPerson('Aurie kneels beside the girl.', 'You kneel down beside the girl.'), /other words changed .*new: down/);
  assert.match(sameButPerson('She runs home to change.', 'You run home, to change.'), /punctuation/);
  assert.match(sameButPerson('Aurie forgot. Aurie ran.', 'You forgot. Aurie ran.'), /still names Aurie/);
  assert.equal(sameButPerson('Ahead of them, a door opens.', 'Ahead of you, a door opens.'), null, 'a "them" that includes her becomes "you"');
  assert.equal(sameButPerson('They drink. Hob talks, and you listen.', 'You drink. Hob talks, and you listen.'), null);
  assert.match(sameButPerson('Now they stand face to face, and neither of them looks away.', 'Now you stand face to face, and neither looks away.'), /other words changed/);
  assert.match(sameButPerson('The Dreaming kept her anyway.', 'She kept you anyway.'), /other words changed/);
});

test('the lines offered for rewriting are the narrator\'s and the screen\'s, never what somebody says', () => {
  const book = JSON.parse(readFileSync(new URL('../src/content/books/neverwhere/book.json', import.meta.url), 'utf8'));
  const lines = linesOf(book, '1.2');
  assert.ok(lines.some((l) => l.kind === 'N' && l.path.startsWith('beats.')), 'narrated beats');
  assert.ok(lines.some((l) => l.kind === 'R' && l.path === 'recap'), 'the recap');
  assert.ok(lines.filter((l) => l.path.endsWith('.text') && l.path.startsWith('choices.') && !l.path.includes('aftermath')).every((l) => l.kind === 'S'), 'her own choices are her words: never rewritten');
  for (const l of lines.filter((x) => x.who)) assert.equal(l.kind, 'S', 'a line a character speaks is kept as it is');
  // every path leads back to the same words in the book
  for (const l of lines) { let o = book.scenes['1.2']; for (const k of l.path.split('.')) o = o[k]; assert.equal(o, l.text, l.path); }
});

test('the book is changed only by the apply tool, which refuses doubts, a changed book and missing recordings', () => {
  const apply = readFileSync(new URL('../scripts/you-apply.mjs', import.meta.url), 'utf8');
  assert.match(apply, /lines are still in doubt/);
  assert.match(apply, /the book no longer says/);
  assert.match(apply, /have no narrator recording yet/);
  assert.match(apply, /book\.narrator = "you"/);
  const imagine = readFileSync(new URL('../src/app/api/imagine/route.ts', import.meta.url), 'utf8');
  assert.match(imagine, /book\.narrator === "you" \? `second person, present tense/, 'free play is told the same way as the book');
});
