import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const route = readFileSync(new URL('../src/app/api/picture/route.ts', import.meta.url), 'utf8');

// Owner, 2026-11-24: "Added Venice to vercel but doesn't work i still got stop for explocit scene".
test('a moment Google refuses is made on Venice, from the room still, filter off', () => {
  assert.match(route, /https:\/\/api\.venice\.ai\/api\/v1\/image\/edit/);
  assert.match(route, /safe_mode: false/);
  assert.ok(route.includes(".slice(0, 1500);"), "qwen-edit-uncensored takes at most 1500 characters");
  assert.match(route, /process\.env\.VENICE_API_KEY/);
  assert.match(route, /if \(!kept && refused && !withSheets\.some\(\(p\) => REAL_PHOTO\.test\(p\.key\)\)\) \{/);
  assert.ok(route.indexOf('await venice(') < route.indexOf('return NextResponse.json({ error: "refused" }'), 'Venice is tried before she is told no');
});

test('faces from real photos (Aurie, Alex) never go to Venice', () => {
  const REAL_PHOTO = new RegExp(route.match(/const REAL_PHOTO = \/(.+)\/;/)[1]);
  for (const k of ['aurie', 'aurie-dream', 'alex', 'alex-old']) assert.ok(REAL_PHOTO.test(k), k);
  for (const k of ['forcible', 'spink', 'other-mother', 'cat']) assert.ok(!REAL_PHOTO.test(k), k);
});
