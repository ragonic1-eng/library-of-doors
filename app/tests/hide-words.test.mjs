import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// Owner, 2026-11-23 (a screenshot of free play): "I realise I dont get to hide all messages and text. I cant see the
// full scene picture as its covered with text!"
test('one tap hides every word over the picture, and a tap anywhere brings them back', () => {
  const player = read('src/components/Player.tsx'), css = read('src/app/globals.css');
  assert.match(player, /<button className=\{`hud-btn words \$\{bare \? "on" : ""\}`\} aria-pressed=\{bare\} aria-label=\{bare \? "Show the words" : "Hide the words to see the picture"\}/, 'the eye button in the top-right row');
  assert.match(player, /<main className=\{`stage \$\{vp\.touch \? "touch" : ""\} \$\{bare \? "bare" : ""\} \$\{menu \|\| onHold \? "halted" : ""\}`\}/);
  assert.match(player, /<button className="clear-catch" autoFocus aria-label="Show the words again" onClick=\{\(\) => setClearAt\(null\)\}>/, 'a tap anywhere brings them back');
  assert.match(css, /\.stage\.bare > :not\(\.sway\):not\(\.curtain\):not\(\.hud\):not\(\.clear-catch\),\n\.stage\.bare \.hud > :not\(\.words\) \{ opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; \}/, 'everything but the picture and the eye goes');
  assert.match(css, /\.clear-catch:not\(:disabled\):hover,/, 'the catcher is never washed gold like a button');
});

test('the words come back when the story moves on, and never hide when she must answer', () => {
  const player = read('src/components/Player.tsx');
  assert.match(player, /const here = `\$\{scene\.id\}\|\$\{phase\}`;/);
  assert.match(player, /const bare = clearAt === here && !menu && !frozen && phase !== "end";/, 'not in the freeze, the menu or an ending');
  assert.match(player, /\{phase !== "end" && !frozen && \(\n\s+<button className=\{`hud-btn words/, 'no eye button in the freeze');
});
