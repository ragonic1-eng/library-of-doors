import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-27: "Its confusing so how many pictures I can generate. I want to cap with image instead max 1 day can
// generate 125 images." One rule: 125 pictures SHOWN a day, from any service; nothing else stops a picture.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the only picture limit is 125 shown a day', () => {
  const budget = read('src/lib/server/budget.ts'), route = read('src/app/api/picture/route.ts');
  assert.ok(budget.includes('const PCAP_DAY = Number(process.env.PICTURE_CAP_DAY ?? 125);'));
  assert.ok(route.includes('const allowed = await pictureAllowed();'));
  assert.equal(route.split('after(() => countPicture());').length - 1, 3, 'counted at each of the three places a picture is shown');
  assert.ok(!route.includes('charge("picture")') && !route.includes('await spend()'), 'pictures no longer count against the story budget');
  assert.ok(!/^\s*await charge\("venice"\);/m.test(budget), 'nor do Venice tries');
  assert.ok(budget.includes('VENICE_CAP_DAY ?? 375'), "Venice's own count is a safety ceiling above the rule");
  assert.ok(read('src/components/Imagine.tsx').includes('export const PICTURES = Number.POSITIVE_INFINITY;'), 'no count per book');
});
