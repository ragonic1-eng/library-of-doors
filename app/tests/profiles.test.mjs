import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-27: "you didnt research in depth enough for each and every character in this story including the
// sandman etc all books to know how the AI should think, react, reply, sound/voice, look like. which is the main catch of
// this game. take your time to research and profile the character again." Research: production/profiles (brief,
// per-book findings with sources); merged by scripts/merge-profiles.mjs; given to the writers by lib/story/profile.ts.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const cards = (b) => JSON.parse(read(`src/content/characters/${b}.json`));

test('every character of every book has a researched profile', () => {
  for (const b of ['sandman', 'neverwhere', 'coraline']) for (const [k, c] of Object.entries(cards(b))) {
    if (!c?.name || k === 'narrator') continue;
    for (const f of ['mind', 'speech', 'bonds']) assert.ok(c[f]?.length > 40, `${b}/${k}: no ${f}`);
    assert.ok(c.reacts && Object.keys(c.reacts).length >= 5, `${b}/${k}: how they meet her`);
    assert.ok(c.sayLike?.length >= 2, `${b}/${k}: lines in their voice`);
    for (const [label, s] of Object.entries(c.speakers ?? {})) assert.ok(s.mind && s.speech && s.reacts, `${b}/${k}/${label}: speaker profile`);
  }
});

test('a card that is several people keeps the label format its replies are split by', () => {
  const sf = cards('coraline')['spink-forcible'];
  assert.match(sf.voice, /each starting with the speaker's label, exactly like: 'SPINK: \.\.\. FORCIBLE: \.\.\.'/, 'the researched voice dropped it once, and a parlour reply came back unlabelled');
  assert.match(read('scripts/merge-profiles.mjs'), /const voice = card\.speakers \? card\.voice : /);
});

test('the young stay young, and the writers get the profiles', () => {
  const young = Object.entries({ ...cards('sandman') }).filter(([, c]) => c?.young).map(([k]) => k).sort();
  assert.deepEqual(young, ['alex-child', 'delirium', 'delirium-lost', 'unity']);
  const dialogue = read('src/app/api/dialogue/route.ts'), imagine = read('src/app/api/imagine/route.ts'), picture = read('src/app/api/picture/route.ts');
  assert.match(dialogue, /`CHARACTER VOICE: \$\{card\.voice\}`,\n\s*\.\.\.profileSections\(card\),/);
  assert.match(imagine, /\$\{profileIn\(c, !roam\.length \|\| withHer\.includes\(key\)\)\}/, 'full for those with her, speech for the rest');
  assert.match(dialogue, /!card\.young && !YOUNG\.test/);
  assert.match(imagine, /c\.young \|\| YOUNG\.test/);
  assert.match(picture, /p\.card\.young \|\| YOUNG\.test/);
  const prof = read('src/lib/story/profile.ts');
  assert.match(prof, /Lines in this voice, for the sound only, never to be repeated/);
  assert.match(prof, /HOW YOU MEET HER \(in your own way, never a flat no to her request\)/);
});
