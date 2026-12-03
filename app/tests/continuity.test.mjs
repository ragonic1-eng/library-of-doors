import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner's play, 2026-11-27: "There isn't consistency in the generation. One scene already said Ms Forcible is naked.
// Then suddenly next scene generated she wore dress again. Then Mr bobo disappear. Its like a forgotten old prompt."
// And: "Miss Forcible ... Changed face and became younger."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const mind = read('src/lib/server/understand.ts'), route = read('src/app/api/picture/route.ts'), state = read('src/lib/state/profile.ts');
const { REFUSAL } = { REFUSAL: new Function('return ' + mind.match(/export const REFUSAL = (\/.*\/i);/)[1])() };

test('a keeper that refuses is never kept as the story\'s record', () => {
  // The record of the garden read "I can't write this one as a record of sexual content...", so the story forgot.
  for (const t of ["- I can't write this one as a record of sexual content involving Miss Forcible's body.", "I won't continue this one. The newest exchange is sexual content", "I'm sorry, but I can't help with that.", "If you'd like, I can keep the record going on a different thread"]) assert.ok(REFUSAL.test(t), t);
  for (const t of ['- Miss Forcible sat on the wet lawn, naked, legs spread wide in a yoga stretch.', "- She asked what the mice can't say."]) assert.ok(!REFUSAL.test(t), t);
  assert.match(mind, /if \(REFUSAL\.test\(t\)\) \{ console\.error\("understand: a keeper refused the record; the next is asked"\); return null; \}/);
  assert.match(mind, /a grown woman in her thirties \(not the child of the book: every person here is an adult unless the record says a child\)/, '"implied to be Coraline (a child)" made a keeper refuse');
});

test('who is undressed stays so until the story dresses them, for every later picture and the writer', () => {
  assert.match(state, /export function wearState\(p: Profile, bookId: string, undressed: string\[\], dressed: string\[\]\): Profile/);
  assert.match(state, /const naked = \(n: string\) => `\$\{n\} is naked`;/);
  assert.match(route, /"X-Undressed": encodeURIComponent\(bare\.map\(nameOfKey\)\.join\("\|"\)\)/);
  assert.match(route, /const dressedNow = people\.filter/);
  assert.match(read('src/components/Imagine.tsx'), /save\(wearState\(applyEffect\(latest\.current, book\.id, \{ vars: \{ pictures: 1 \} \}\), book\.id, namesIn\(res\.headers\.get\("X-Undressed"\)\), namesIn\(res\.headers\.get\("X-Dressed"\)\)\)\);/);
  assert.match(read('src/components/Player.tsx'), /commit\(wearState\(applyEffect\(profileRef\.current \?\? p, book\.id, \{ vars: \{ pictures: 1 \} \}\), book\.id, namesIn\(res\.headers\.get\("X-Undressed"\)\), namesIn\(res\.headers\.get\("X-Dressed"\)\)\)\);/);
});

test('anyone her words bring in may be drawn, even outside their scene', () => {
  assert.match(route, /const broughtIn = namedHere\.filter\(\(k\) => said\.includes\(nameLow\(k\)\) \|\| !namedHere\.some/, 'Mr Bobo at the parlour window; "Miss Forcible" never brings her young double');
  assert.match(route, /return !c\.speakers && named\(story, k, c\);/, 'never a card that is several people');
});

test('Venice draws everyone of the moment from their own sheets, each face given up close, before the old single picture', () => {
  assert.match(route, /const VENICE_MULTI = process\.env\.MODEL_IMAGE_MULTI \?\? "seedream-v5-5-edit";/);
  assert.match(route, /const group = \[\.\.\.new Set\(\[who, \.\.\.others\]/, 'not the undressed one alone');
  assert.match(route, /in the picture \$\{p\.card\.name\} has exactly this face \(the same eyes, nose, mouth, jaw, skin and hair\), at the same age \(\$\{ageOf\(p\)\}\), never younger or prettier/);
  assert.match(route, /let v = await venice\(images, vp, Math\.min\(45_000, 85_000 - \(Date\.now\(\) - T0\)\), multiRefs, leadBare\);/);
  assert.match(route, /x\.multi && multiRefs \? multiRefs\.looks : looksNow/, 'the gate knows everyone meant to be there');
});

test('whoever speaks in the beat, or is named in her line, is always in the picture', () => {
  // The plan that answered first had only Miss Forcible; Miss Spink, speaking beside her, vanished again.
  assert.ok(route.includes('const inFrame = plan ? people.filter((p) => !p.card.speakers && (plan.people.some((x) => x.key === p.key) || speaks(p)))'));
  assert.ok(route.includes('Object.values(getCharacter(book.id, b.who)?.speakers ?? {}).some((s) => s.name === p.card.name)'), 'each actress of the two-person talk counts as speaking');
  assert.ok(route.includes('moment: `${seenAs}${with_.length ? ` Also in the picture, meant to be there: ${with_.join(", ")}.` : ""}`'), 'the check is told the whole group');
});
