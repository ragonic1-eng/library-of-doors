import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const route = readFileSync(new URL('../src/app/api/picture/route.ts', import.meta.url), 'utf8');

// Owner, 2026-11-24: "Added Venice to vercel but doesn't work i still got stop for explocit scene".
test('a moment Google will not draw is made on Venice, from the room still, filter off', () => {
  assert.match(route, /https:\/\/api\.venice\.ai\/api\/v1\/image\/edit/);
  assert.match(route, /safe_mode: false/);
  assert.ok(route.includes('.slice(0, 1500);'), 'qwen-edit-uncensored takes at most 1500 characters');
  assert.match(route, /process\.env\.VENICE_API_KEY/);
  // Live, 2026-11-24: refused once; the next time drawn dressed and failed the gate, and Venice was never asked.
  assert.ok(route.indexOf('if (madeUp && BARE.test(story))') < route.indexOf('for (const model of MODELS)'), 'an undressed moment goes to Venice first');
  assert.ok(route.indexOf('if (!kept && madeUp && !tried)') < route.indexOf('return NextResponse.json({ error: "refused" }'), 'and Venice is the last try whenever nothing came');
  const BARE = new RegExp(route.match(/const BARE = \/(.+)\/i;/)[1], 'i');
  for (const t of ['Miss Forcible stands bare in the garden', 'she lets her gown fall', 'they undress', 'go naked']) assert.ok(BARE.test(t), t);
  for (const t of ['she walks barefoot', 'barely a whisper']) assert.ok(!BARE.test(t), t);
});

test('faces from real photos (Aurie, Alex) never go to Venice', () => {
  // Live, 2026-11-24: the garden still (Aurie in it) was the edit's base; the woman undressed wore her wellingtons.
  assert.ok(!/venice\(room/.test(route) && !/image: room/.test(route), 'the scene picture never goes to Venice');
  assert.match(route, /const who = withSheets\.find\(\(p\) => p\.sheet && !REAL_PHOTO\.test\(p\.key\)\);/);
  assert.match(route, /const v = await venice\(base, vp,/);
  assert.match(route, /whatever of her shows is fully dressed/, 'Aurie is always clothed');
  assert.match(route, /const madeUp = !withSheets\.some\(\(p\) => REAL_PHOTO\.test\(p\.key\)\);/);
  const REAL_PHOTO = new RegExp(route.match(/const REAL_PHOTO = \/(.+)\/;/)[1]);
  for (const k of ['aurie', 'aurie-dream', 'alex', 'alex-old']) assert.ok(REAL_PHOTO.test(k), k);
  for (const k of ['forcible', 'spink', 'other-mother', 'cat']) assert.ok(!REAL_PHOTO.test(k), k);
});

// Owner, 2026-11-24, on topping Venice up: "make sure we spend carefully".
test('Venice has its own daily and monthly cap, and each picture is counted at its real price', () => {
  const budget = readFileSync(new URL('../src/lib/server/budget.ts', import.meta.url), 'utf8');
  assert.match(budget, /VENICE_CAP_DAY \?\? 10\), VCAP_MONTH = Number\(process\.env\.VENICE_CAP_MONTH \?\? 150\)/);
  assert.match(budget, /venice: 0\.3 \}/);
  assert.match(route, /if \(!\(await veniceAllowed\(\)\)\)/);
  assert.match(route, /after\(\(\) => chargeVenice\(\)\);/);
});
