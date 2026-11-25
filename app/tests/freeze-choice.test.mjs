import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-21: "There is this interesting game mechanic where it make player go into tough situation and then
// pause to give player 2 option what to do before going to next scene ... Im looking to introduce this game mechanic."
// Chosen: "Hesitating is a choice"; first in "Coraline's tense four" (1.3, 2.1, 2.5, 2.6).
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const player = read('src/components/Player.tsx'), pads = read('src/components/Gestures.tsx'), fx = read('src/components/Ambience.tsx');
const story = read('scripts/check-story.mjs'), view = read('scripts/player-view.mjs'), css = read('src/app/globals.css');
const books = Object.fromEntries(['coraline', 'sandman', 'neverwhere'].map((id) => [id, JSON.parse(read(`src/content/books/${id}/book.json`))]));

test('Coraline\'s tense four freeze, each side always shows an answer, and hesitating is one of the scene\'s own roads', () => {
  const S = books.coraline.scenes;
  assert.deepEqual(Object.values(S).filter((s) => s.crisis).map((s) => s.id).sort(), ['1.3', '2.1', '2.5', '2.6']);
  for (const book of Object.values(books)) for (const s of Object.values(book.scenes)) {
    if (!s.crisis) continue;
    const byId = new Map(s.choices.map((c) => [c.id, c]));
    assert.equal(s.crisis.sides.length, 2, `${s.id}: two sides`);
    for (const side of s.crisis.sides) {
      for (const id of side) assert.ok(byId.has(id), `${s.id}: ${id}`);
      assert.equal(byId.get(side.at(-1)).requires, undefined, `${s.id}: a side ends on an answer she can always take`);
    }
    assert.ok(byId.has(s.crisis.late) && !byId.get(s.crisis.late).requires, `${s.id}: hesitating plays an open road`);
    assert.match(s.crisis.froze, /^\*I hesitate[^*]*\*$/, `${s.id}: the hesitation is her act, said plainly`);
  }
  assert.deepEqual(S['2.1'].crisis.sides[0], ['2.1.C', '2.1.A'], 'the stone, when it is still at home, else straight in');
  assert.equal(S['2.6'].crisis.late, '2.6.B', 'at the buttons, hesitating is "think as long as you like"');
});

test('the moment stands still: drained picture, slowed sparks, music under a heartbeat, two thumbs and a line', () => {
  assert.match(player, /const frozen = phase === "choose" && !!crisis && !holdChoice;/);
  assert.match(player, /\$\{frozen \? "frozen" : ""\}/, 'the picture drains');
  assert.match(css, /\.sway\.frozen \.film \{ filter: saturate\(0\.3\)/);
  assert.match(player, /<Ambience fx=\{fx\} frozen=\{frozen\} paused=\{!!menu \|\| onHold\} \/>/);
  assert.match(fx, /\* \(slow\.current \? 0\.05 : 1\)/, 'sparks and mist all but stop');
  assert.match(player, /if \(!frozen\) return;\s+duck\(\);\s+if \(book\.sounds\?\.sfx\?\.heartbeat\) playSfx\("heartbeat"\);\s+return \(\) => unduck\(\);/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.crisis-side/);
});

test('her answer, or her hesitation, is what she did: shown, journalled and remembered as hers', () => {
  assert.match(player, /onPick=\{\(side\) => \{ const c = side === 0 \? crisis\.a : crisis\.b; feel\("jolt"\); void choose\(c, c\.text, true\); \}\}/);
  assert.match(player, /onLate=\{\(\) => \{ feel\("shiver"\); void choose\(crisis\.late, crisis\.froze, true\); \}\}/);
  assert.match(player, /async function choose\(choice: Choice, said = choice\.text, seen = !scene\.conversation\)/);
  assert.match(player, /setChosen\(said\);/);
  assert.match(player, /logJournal\(sceneId, said\);/);
});

test('the clock stops while the menu is open or the phone is put away', () => {
  assert.match(player, /paused=\{!!menu\}/);
  assert.match(pads, /if \(done\.current \|\| still\.current \|\| document\.visibilityState === "hidden"\) return;/);
  assert.match(pads, /<TimeBar ms=\{ms\} paused=\{paused \|\| away\} \/>/);
});

test('in a talk, the freeze comes after her line before the one that must decide, unless her words settled it', () => {
  assert.match(player, /const freeze = !c && !!sc\.crisis && sc\.conversation\.maxTurns > 0 && hist\.filter\(\(t\) => t\.role === "player"\)\.length >= sc\.conversation\.maxTurns - 1;/);
  assert.match(player, /\} else if \(freeze\) \{/);
  assert.equal(books.coraline.scenes['2.6'].conversation.maxTurns, 4);
});

test('the story check guards every freeze, and the readers see it', () => {
  assert.match(story, /a side must end on a choice she can always take/);
  assert.match(story, /\.late "\$\{cr\.late\}" must be one of its choices, open to her always/);
  assert.match(view, /\[FREEZE: \$\{when\}the picture stands still/);
});
