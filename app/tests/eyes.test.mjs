import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-18: "the scene was already lighted up before I need to click and hold to open aurie eyes".
const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');

test('an eyes-open hold: dark first, the picture waits behind it, the words come after she opens them', () => {
  assert.match(player, /if \(revealFirst\) \{ clearTimeout\(eyesTimer\.current\); setEyesSlow\(false\); setEyes\(0\);/, 'the dark comes first');
  assert.match(player, /const layer = show\(b, revealFirst\);/, 'the clip waits on its first frame');
  assert.match(player, /if \(!revealFirst\) await say\(skipped\);/, 'the line is not said before the hold');
  assert.match(player, /if \(revealFirst\) \{\s*if \(b\.clip\) show\(b\);[\s\S]{0,200}await say\(again\);/, 'after the hold the clip moves and the line is said');
});

test('the start screen never shows the picture she opens her eyes on', () => {
  // Owner, 2026-11-19: "Player already saw aurie scene before eye open?!" (Sandman's start screen showed 0.0-eyes).
  assert.match(player, /return b\.gesture\?\.reveal \? null : b\.still \? stillUrl\(b\.still\) : posterUrl\(b\.clip!\);/);
  const sandman = JSON.parse(readFileSync(new URL('../src/content/books/sandman/book.json', import.meta.url), 'utf8'));
  const first = sandman.scenes[sandman.start].beats.find((b) => b.still || b.clip);
  assert.ok(first.gesture?.reveal, 'Sandman opens on an eyes-open hold, so its start screen is dark');
});

test('a hold that keeps her eyes shut: dark from the line, dark after, and a new scene never opens behind shut eyes', () => {
  assert.match(player, /b\.gesture\?\.eyes === "closed"\) \{ clearTimeout\(eyesTimer\.current\); setEyesSlow\(true\); setEyes\(1\);.*setEyes\(0\.1\)/, 'the picture darkens while "You close your eyes" is said');
  assert.match(player, /setEyes\(next\?\.gesture\?\.reveal \? 0 : 0\.1\); eyesClosed\.current = true;/, 'black before the hold that opens them');
  assert.match(player, /a new scene never opens behind shut eyes/);
  const book = JSON.parse(readFileSync(new URL('../src/content/books/coraline/book.json', import.meta.url), 'utf8'));
  const holds = Object.values(book.scenes).flatMap((s) => [...s.beats, ...(s.choices ?? []).flatMap((c) => c.aftermath ?? [])]).filter((b) => b.gesture?.kind === 'hold');
  const shut = holds.filter((b) => /close your eyes|shut your eyes|eyes shut|keep them closed/i.test(`${b.text} ${b.gesture.prompt}`));
  assert.equal(shut.length, 3);
  assert.ok(shut.every((b) => b.gesture.eyes === 'closed'));
});
