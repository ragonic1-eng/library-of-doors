import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bookOpenFor, eraseProfile, finishedBook, loadProfile, markVisited, newProfile, placeIn, restartBook, withPlace } from '../src/lib/state/profile.ts';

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

test('playing an old book again leaves what a newer book earned her untouched', () => {
  // owner, 2026-11-26. The Sandman was opened first; Neverwhere was begun after it and earned her mercy and a relic.
  const zero = { traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 }, relics: [], flags: {}, vars: {}, relations: {}, echoes: [], journal: [] };
  let p = withPlace(markVisited(newProfile(), 'sandman', 'end-A'), 'sandman', 'end-A');
  p = withPlace(markVisited(p, 'neverwhere', '3.1'), 'neverwhere', '3.1');
  p = { ...p, traits: { ...p.traits, mercy: 3 }, relics: ['helm', 'bead'], memory: ['Door trusts her'], flags: { sandman: { KEPT: true }, neverwhere: { DOOR: true } },
    journal: [{ scene: '1.1', book: 'sandman', recap: 's' }, { scene: '1.1', book: 'neverwhere', recap: 'n' }],
    checkpoints: { 'sandman:1.1': zero, 'neverwhere:0.1': { ...zero, relics: ['helm'] } } };
  const r = restartBook(p, 'sandman', '1.1');
  assert.equal(r.traits.mercy, 3, 'not rolled back to how she stood before the Sandman');
  assert.deepEqual(r.relics, ['helm', 'bead']);
  assert.deepEqual(r.memory, ['Door trusts her']);
  assert.deepEqual(r.journal.map((j) => j.recap), ['n'], 'only the pages of the Sandman are forgotten');
  assert.deepEqual(r.flags, { neverwhere: { DOOR: true } });
  assert.equal(placeIn(r, 'neverwhere'), '3.1');
  // and once the Sandman has been started again, a second "start over" goes back to that fresh start, which already holds Neverwhere's gains
  const again = { ...r, traits: { ...r.traits, mercy: 5 }, checkpoints: { ...r.checkpoints, 'sandman:1.1': { ...zero, traits: { ...zero.traits, mercy: 3 }, relics: ['helm', 'bead'] } } };
  assert.equal(restartBook(again, 'sandman', '1.1').traits.mercy, 3);
  // a save from before checkpoints: another book in play is reason enough to keep what she is
  assert.equal(restartBook({ ...p, checkpoints: undefined }, 'sandman', '1.1').traits.mercy, 3);
});

test('with no connection a door opens the book kept on the phone, never the home page again', () => {
  const page = readFileSync(new URL('../src/app/page.tsx', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const lib = readFileSync(new URL('../src/components/Library.tsx', import.meta.url), 'utf8');
  assert.match(page, /data-books=\{open\.map/, 'the home page names the book pages');
  assert.match(sw, /data-books="\(\[\^"\]\*\)"/, 'the worker reads them and keeps those pages');
  assert.doesNotMatch(sw, /cache\.match\(path\)\) \|\| \(await cache\.match\("\/"\)\)/, 'the home page is never served under a book address');
  assert.match(lib, /fetch\("\/api\/version"/, 'the door asks whether the game can be reached');
  assert.match(sw, /const media = /, 'the worker keeps the library picture and lantern clip');
  assert.match(lib, /const b = room\(\);\s*setLantern/, 'the doors are laid out even when the picture could not load');
  assert.doesNotMatch(lib, /navigator\.onLine \? router\.push/, 'navigator.onLine alone does not decide how a book is opened');
});

test('erasing everything removes the save and the first-visit marks, and keeps her settings', () => {
  const store = (init) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), has: (k) => m.has(k) }; };
  globalThis.window = { localStorage: store({ 'library-of-doors.profile.v1': '{"name":"Aurie"}', 'lod.dedication': 'seen', 'lod.volVoice': '0.8' }), sessionStorage: store({ 'lod.enter': 'sandman' }) };
  eraseProfile();
  assert.equal(window.localStorage.has('library-of-doors.profile.v1'), false);
  assert.equal(window.localStorage.has('lod.dedication'), false);
  assert.equal(window.sessionStorage.has('lod.enter'), false);
  assert.equal(window.localStorage.getItem('lod.volVoice'), '0.8');
  assert.deepEqual(loadProfile().places ?? {}, {});
  delete globalThis.window;
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /Erase all my progress/, 'the menu offers it');
});

test('the books open in order: Book Two after Book One is finished, a started book stays open', () => {
  const before = { id: 'sandman', ends: ['fin-credits', 'end-A', 'end-B'] };
  let p = newProfile();
  assert.equal(bookOpenFor(p, 'sandman'), true, 'Book One is always open');
  assert.equal(bookOpenFor(p, 'neverwhere', before), false, 'a fresh save: Book Two is shut');
  p = withPlace(markVisited(p, 'sandman', '3.1'), 'sandman', '3.1');
  assert.equal(bookOpenFor(p, 'neverwhere', before), false, 'Book One half-read: still shut');
  p = withPlace(markVisited(p, 'sandman', 'end-B'), 'sandman', 'end-B');
  assert.equal(finishedBook(p, 'sandman', before.ends), true);
  assert.equal(bookOpenFor(p, 'neverwhere', before), true, 'an ending reached: Book Two opens');
  const started = withPlace(markVisited(newProfile(), 'neverwhere', '2.1'), 'neverwhere', '2.1');
  assert.equal(bookOpenFor(started, 'neverwhere', before), true, 'a save already inside Book Two is not locked out');
  assert.equal(bookOpenFor({ ...newProfile(), readings: { sandman: { key: 'k' } } }, 'neverwhere', before), true, 'a Reading written: finished');
});

test('the skip-scene button is the developer\'s alone', () => {
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /\{devOn && !menu && started && \(\s*<div className="dev-strip"/, 'the Developer bar is shown only while the Developer menu is unlocked');
  assert.match(player, /setDevOn\(sessionStorage\.getItem\("lod\.devUnlocked"\) === "1"\)/, 'the same lock as the Developer menu');
  assert.doesNotMatch(player, /useState\(true\);\s*\/\/ devOn/, 'never on by default');
});

test('the library is reset every time it is shown again, and every way back to it is a link inside the app', () => {
  const lib = readFileSync(new URL('../src/components/Library.tsx', import.meta.url), 'utf8');
  assert.match(lib, /const t = setTimeout\(\(\) => \{\s*whole\(\);/, 'reset when the kept-alive page is shown again');
  assert.match(lib, /addEventListener\("pageshow", whole\)/, 'reset when the browser brings the page back');
  assert.match(lib, /setTimeout\(whole, STUCK_MS\)/, 'the doors come back if a book never opens');
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(player, /<a href="\/"/, 'a plain link reloads the app and puts the lantern out');
});
