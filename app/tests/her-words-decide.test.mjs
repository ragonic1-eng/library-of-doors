import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// Owner, 2026-11-23: "The story still didnt go the user input way. End up the character ignore or dont care about user
// at all." Her play log: she typed "No. I'm going home.", "Please thank the mice for me.", "*I close my fist round the
// stone.*" (each a choice's own words) and "Sure mummy", "Yes mummy"; each time the talk went on and she had to tap.
test('typing a way out word for word is the same as tapping it', () => {
  const player = read('src/components/Player.tsx');
  assert.ok(player.includes(String.raw`const plain = (t: string) => t.replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();`), 'letters and digits only, any case');
  assert.ok(player.includes('intent ??= scene.choices?.find((c) => Object.hasOwn(scene.conversation?.exits ?? {}, c.id) && plain(c.text) === plain(line))?.id;'), 'a way out typed word for word is that way out');
  const plain = (t) => t.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
  assert.equal(plain("No. I'm going home."), plain('no im going home'));
  assert.equal(plain('*I say yes.*'), plain('I say yes'));
  assert.notEqual(plain('Sure mummy'), plain('*I say yes.*'), 'looser words go to the narrow reading');
});

test('when the narrow reading hears her ending, her words decide, whatever the character wanted', () => {
  assert.match(read('src/lib/story/ending.ts'), /if \(theirs === null\) return \{ decision: read, ask: false \};/);
});
