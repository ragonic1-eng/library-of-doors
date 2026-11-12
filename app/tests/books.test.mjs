import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markVisited, newProfile, placeIn, restartBook, withPlace } from '../src/lib/state/profile.ts';

// Two books on one save (owner, 2026-11-12: "confusing to have option to sandman then to neverwhere. Messy").

test('each book keeps its own place: going into a second book does not lose the place in the first', () => {
  let p = withPlace(newProfile(), 'sandman', '5.2');
  p = withPlace(p, 'neverwhere', '0.1');
  assert.equal(placeIn(p, 'sandman'), '5.2');
  assert.equal(placeIn(p, 'neverwhere'), '0.1');
  assert.deepEqual(p.position, { book: 'neverwhere', scene: '0.1' }, 'the book she is in now');
  assert.equal(placeIn(p, 'coraline'), null);
});

test('a save from before reads its one place, and finds a book left behind by the last scene reached in it', () => {
  let p = markVisited(markVisited(newProfile(), 'sandman', '1.1'), 'sandman', '5.2');
  p = { ...markVisited(p, 'neverwhere', '0.1'), position: { book: 'neverwhere', scene: '0.1' } };
  assert.equal(placeIn(p, 'neverwhere'), '0.1');
  assert.equal(placeIn(p, 'sandman'), '5.2');
});

test('starting one book again leaves the other book as it was', () => {
  let p = withPlace(markVisited(newProfile(), 'sandman', 'end-A'), 'sandman', 'end-A');
  p = { ...p, flags: { sandman: { KEPT: true }, neverwhere: { DOOR: true } }, readings: { sandman: { key: 'k' } } };
  p = { ...p, checkpoints: { 'sandman:1.1': {}, 'neverwhere:0.1': { traits: { mercy: 2, loyalty: 0, courage: 1, faith: 0 }, relics: ['helm'], flags: {}, vars: {}, relations: {}, echoes: [{ text: 'from the Sandman', knownBy: [] }], journal: [] } } };
  p = withPlace(markVisited(p, 'neverwhere', '3.1'), 'neverwhere', '3.1');
  const r = restartBook(p, 'neverwhere', '0.1');
  assert.equal(placeIn(r, 'neverwhere'), null, 'this book has no place: it opens at its first page');
  assert.equal(placeIn(r, 'sandman'), 'end-A');
  assert.deepEqual(r.visited, ['end-A'], 'the Sandman ending is still remembered, so the bridge opens the same way');
  assert.deepEqual(r.flags, { sandman: { KEPT: true } });
  assert.deepEqual(r.relics, ['helm'], 'what she carried in from the first book');
  assert.equal(r.echoes[0].text, 'from the Sandman');
  assert.deepEqual(Object.keys(r.checkpoints), ['sandman:1.1']);
  assert.ok(r.readings.sandman);
});

test('the library is reset every time it is shown again, and every way back to it is a link inside the app', () => {
  const lib = readFileSync(new URL('../src/components/Library.tsx', import.meta.url), 'utf8');
  assert.match(lib, /setTimeout\(whole, 0\)/, 'reset when the kept-alive page is shown again');
  assert.match(lib, /addEventListener\("pageshow", whole\)/, 'reset when the browser brings the page back');
  assert.match(lib, /setTimeout\(whole, STUCK_MS\)/, 'the doors come back if a book never opens');
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(player, /<a href="\/"/, 'a plain link reloads the app and puts the lantern out');
});
