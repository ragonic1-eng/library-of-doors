import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-22, with a screenshot of "The story could not follow you there just now. It carries on.": "This error
// totally make open imagination impossible!" The gateway was down (every writer answered 502), and one beat that could
// not be written ended her whole part of the scene.
const src = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
const lost = src.slice(src.indexOf('if (!got.length) {'), src.indexOf('// The checked beat'));

test('a beat that cannot be written leaves her part open', () => {
  assert.doesNotMatch(lost, /finish\(\)/, 'the stretch is not ended');
  assert.match(lost, /setBusy\(false\); setMine\(true\);/, 'it is her turn again');
  assert.match(lost, /lost\.current = line; setInput\(line\);/, 'her words are back in the box');
  assert.match(lost, /setHer\(was\.her\); setParas\(was\.paras\); setShown\(was\.shown\);/, 'the beat before is back on screen');
  assert.match(lost, /before\.current = was\.before; memoWas\.current = was\.memoWas;/, 'a rewrite still starts from before that beat');
  assert.match(lost, /over = true; more\(\);/, 'the telling that waited for paragraphs is let go');
});

test('she is told plainly, and her words tried again are journalled once', () => {
  assert.match(lost, /Your words are kept: try again\./);
  assert.match(lost, /tap Walk on and the written story carries you\./, 'a second miss in a row names the way on');
  assert.match(src, /if \(lost\.current !== line\) logLine\("You", line\); lost\.current = null;/);
  assert.match(src, /misses\.current = 0;/, 'a beat that comes clears the count');
});
