import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-20: "fix, those screen with button e.g the 3 door entry page. There is no need for camera movement.
// So the button also won't sway and move around."
const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');

test('the library of doors has no camera movement', () => {
  assert.match(css, /\.library \.sway \{ animation: none; \}/);
});

test('in play the camera holds still while she chooses, talks, imagines or uses her hand', () => {
  assert.match(player, /phase === "choose" \|\| phase === "talk" \|\| phase === "imagine" \|\| gesture \? "steady" : ""/);
  // Paused, not removed: the picture must not jump when choosing begins; the handheld shake is paused too.
  assert.match(css, /\.sway\.steady, \.sway\.handheld\.steady, \.sway\.steady > \.film\.held:not\(\.react\) \{ animation-play-state: paused; \}/);
  // The rule comes after the handheld rule, so the handheld shorthand cannot restart it.
  assert.ok(css.indexOf('.sway.handheld.steady') > css.indexOf('.sway.handheld { animation:'));
});
