import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

// Owner, 2026-11-22: "Another aurie face caught inconsistent". The still after "I switch on the light"
// (cor-1.3-door-ajar) showed her with her hair in a bun, another woman to the eye, though the likeness audit passed it
// at 0.44: that audit measures her face against her photographs and never looks at her hair. Three more stills had her
// hair tied back, brown or wavy. The rule is in the cast record ("long, straight and black, worn loose"); now a tool
// holds every made still to it, and check-story refuses a still that fails.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const tool = read('../tools/audit_look.py');
const story = read('scripts/check-story.mjs');
const shots = read('scripts/coraline-shots.mjs');

test('the look audit asks about her hair, and her face where it shows', () => {
  for (const q of ['hair_loose', 'hair_long', 'hair_black', 'hair_straight', 'east_asian_woman', 'adult_in_thirties']) assert.match(tool, new RegExp(`"${q}":`), q);
  assert.match(tool, /a ponytail, a bun, a plait, pinned or clipped up/, 'tied hair is named');
  assert.match(tool, /Look ONLY at her \(never at another woman in the picture\)/, 'the other women in a picture are not judged');
  assert.match(tool, /when in doubt between true and false, answer false/, 'strict');
});

test('a ranked line of judges, two to fail a question, and answers kept by the file\'s stamp', () => {
  assert.match(tool, /MODELS = \[m\.strip\(\) for m in os\.environ\.get\("MODEL_LOOK", "gemini-3\.5-flash,gemini-3\.8-flash,gemini-3\.1-flash-lite"\)/);
  assert.doesNotMatch(tool, /"gemini-3-flash"\)/, 'not the model that left the gateway');
  assert.match(tool, /judges\(picture, who, skip=\(m1,\)\)/, 'the second judge is a different model');
  assert.match(tool, /both = \[k for k in f1 if k in failed\(v2\)\]/, 'a question fails only when both say false');
  assert.match(tool, /was\.get\("stamp"\) == stamp/, 'an unchanged picture is not asked again');
  assert.match(tool, /f"\{sid\}:aurie-look"/, 'the owner can accept one in the waivers file');
  assert.match(tool, /sys\.exit\(1 if bad or waiting else 0\)/);
});

test('check-story refuses a Coraline still that failed, changed, or was never looked at', () => {
  assert.match(story, /const f = join\(ROOT_DIR, "audit", `look-\$\{id\}\.json`\);/);
  assert.match(story, /never passed the look audit/);
  assert.match(story, /changed since the look audit/);
  assert.match(story, /shows Aurie with the wrong look/);
});

test('the one source says her hair plainly in every look', () => {
  assert.match(shots, /never tied back, never in a bun or a ponytail/);
  const cast = JSON.parse(read('../production/coraline-cast.json'));
  for (const l of cast.characters.aurie.looks) assert.match(l.look, /long, straight black hair worn loose/, `the "${l.key}" look (${l.from}) says her hair`);
});

test('every made still of her has an answer on record', { skip: !existsSync(new URL('../../audit/look-coraline.json', import.meta.url)) }, () => {
  const a = JSON.parse(read('../audit/look-coraline.json'));
  assert.equal(a.pictures.filter((r) => r.verdict === 'FAIL').length, 0, 'no still fails her look');
});
