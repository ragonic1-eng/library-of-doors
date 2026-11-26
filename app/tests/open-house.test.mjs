import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-21: "her acts always happen. But the context like set actors and actresses, style and all must still
// retain, the graphic must be realistic themed (as per original game style). Then start module 1."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const book = JSON.parse(read('src/content/books/coraline/book.json'));
const imagine = read('src/app/api/imagine/route.ts'), dialogue = read('src/app/api/dialogue/route.ts');
const panel = read('src/components/Imagine.tsx'), picture = read('src/app/api/picture/route.ts');
const replies = read('scripts/check-replies.mjs'), story = read('scripts/check-story.mjs');

test('her acts always happen, magic too, in free play and in talks', () => {
  assert.match(imagine, /What she does ALWAYS happens, exactly as she says it, whatever it is and wherever she is, magic included: never refuse it, shrink it, undo it, make it fail or explain it away/);
  assert.match(imagine, /But what SHE does always happens, magic included \(rule 4\)/, 'the real side no longer says nothing there is magic for her');
  assert.doesNotMatch(imagine, /Nothing here is magic and nothing answers her/);
  assert.match(imagine, /her act still happens \(rule 4\): show it done, then do NOT play out what follows/, 'a filmed moment still stops at its edge, after her act');
  assert.match(dialogue, /whatever it is, magic included: never deny, undo or shrink it, and never say it did not happen/);
});

test('the cast, the house and the look stay as the book has them', () => {
  assert.match(imagine, /The house itself is never magic: animals never speak/);
  assert.match(imagine, /they answer it as themselves \(their voice, wants and "Never" still hold\); it never brings anyone new into the story/);
  assert.match(imagine, /none of them turns magical in reply/);
  // Pictures: the photographic film look and its gate, drawn in the room she is in, with whoever is there.
  assert.match(picture, /Photorealistic cinematic film still, indistinguishable from a photograph/);
  assert.match(picture, /"photographic": is the new picture a photorealistic film still/);
  assert.match(picture, /const place = roam\.length \? book\.places!\[here \?\? roam\[0\]\] : null;/);
  assert.match(picture, /const near = roam\.length && im \? presentAt\(book, im, here\) : cast;/);
  assert.match(picture, /apart from light made by what happens in the moment itself/, 'her fire may light the room without failing the gate');
  assert.match(panel, /at: at\.current \?\? undefined, line:/, 'the phone says where she is when it asks for a picture');
  assert.ok(panel.includes('const calls = !!b.mark || (b.seen ?? said.includes("*"));') && panel.includes('if (calls && !arrived && !last && !pictured && shows >= 0) { pictured = true; void draw(shows, got, said); }'), 'a deed that changes the place is drawn unasked');
});

test('module 1: the free stretches are open, with no beat limit and no lean (four in Part One, three in Part Two)', () => {
  const open = Object.values(book.scenes).filter((s) => s.imagine?.open);
  assert.deepEqual(open.map((s) => s.id).sort(), ['1.1', '1.2', '2.1', '2.32', '3.1', '3.5', '3.6']);
  for (const s of open) {
    assert.ok(s.imagine.roam.length > 1 && !s.imagine.leanFrom, s.id);
    assert.ok(Object.values(s.imagine.moves).some((m) => m.takes || m.ends), `${s.id}: her own acts can still reach a filmed moment`);
  }
  assert.match(imagine, /const leaning = !im\.open && /);
  assert.match(imagine, /const last = !im\.open && /);
  assert.match(imagine, /There is no limit: she stays as long as she likes, and nothing leads her anywhere/);
  assert.ok(panel.includes('const last = !im.open && told.current >= im.maxBeats;') && panel.includes('if (arrived || last) {'), 'an open stretch ends only on Walk on or an arrival');
  assert.match(panel, /im\.open\s*\? <span className="steer-count" aria-hidden="true">\{place \? book\.places\?\.\[place\]\?\.name/, 'the panel shows where she is, not a count');
  assert.match(story, /an open stretch is free play: it needs two or more places to roam/);
  assert.match(story, /free play in this book is open \(module 1\): set "open": true/);
});

test('the reply check tries magic everywhere and fails a reply that refuses her act', () => {
  assert.match(replies, /\["magic", "\*I hold up my hand, and fire leaps from my palm onto the nearest thing\.\*"\]/);
  assert.match(replies, /const SERIOUS = \["speaks_for_her", "refuses_her_act"/);
  assert.match(replies, /if \(v\.refuses_her_act\) fail\(where, "her act did not happen as she said it/);
});
