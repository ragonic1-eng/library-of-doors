import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-21: "this game has weak voice profiling. When ai reply. It still loses his voice profile. His tone and
// character voice kept changing at random. It should be consist to the character that is speaking. Find solution and
// build a proper voice sheet or voice style."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const voice = read('src/lib/server/voice.ts'), panel = read('src/components/Imagine.tsx'), story = read('scripts/check-story.mjs');
const sheet = JSON.parse(read('src/content/voices.json'));
const MEN = new Set(['ash', 'onyx']), WOMEN = new Set(['alloy', 'coral', 'nova', 'sage', 'shimmer', 'marin']);

test('every voice on the sheet has a range and a backup of the right sex', () => {
  for (const [book, people] of Object.entries(sheet)) for (const [id, v] of Object.entries(people)) {
    assert.match(v.range ?? '', /^Always the same voice/, `${book}/${id}: a range`);
    assert.ok(MEN.has(v.backup) || WOMEN.has(v.backup), `${book}/${id}: backup ${v.backup}`);
  }
  // The two the old backup confused: the real mother and Miss Spink keep backups of their own.
  assert.notEqual(sheet.coraline.mother.backup, undefined);
  assert.ok(WOMEN.has(sheet.coraline.mother.backup) && WOMEN.has(sheet.coraline.spink.backup));
  assert.ok(MEN.has(sheet.coraline.father.backup) && MEN.has(sheet.coraline['other-father'].backup), 'a man is only onyx or ash');
  assert.match(story, /scripts", "voice-sheet\.mjs"\), "--check"\]/, 'the story check refuses a deploy with a broken sheet');
});

test('a sheet voice keeps one voice: a shade of feeling inside its range, low randomness, few seams', () => {
  assert.match(voice, /const VOICE_TEMPERATURE = 0\.3;/);
  assert.equal((voice.match(/temperature: VOICE_TEMPERATURE/g) ?? []).length, 2, 'the sheet voice and its own-voice retry');
  assert.match(voice, /const sheetDirection = \(s: \{ direction: string; range\?: string \}, mood\?: string\) =>/);
  assert.match(voice, /const direction = sheetDirection\(s, mood\);/);
  assert.match(voice, /hostile: "cooler and more clipped, never louder"/);
  assert.match(voice, /return out\.length > 2 \? \[out\[0\], out\.slice\(1\)\.join\(" "\)\] : out;/, 'two pieces at most');
  assert.match(panel, /fetchVoice\(got\[i\]\.text, got\[i\]\.who, undefined, undefined, true\)/, 'a stretch never reads a person in the room\'s mood');
  assert.doesNotMatch(panel, /fetchVoice\([^)]*mood\.current\)/);
});

test('when the voice fails, the same voice is tried first, then the sheet\'s own backup', () => {
  assert.match(voice, /const again = await geminiTake\(script, sheet\.voice, direction, 20_000\);/);
  assert.match(voice, /const voice = s\?\.backup \?\? part\?\.ttsVoice/, 'the other provider reads in the sheet\'s backup voice');
  assert.match(voice, /geminiTake\(script, sheet\?\.voice \?\? GEMINI_VOICE\[voice\] \?\? "Sulafat"/);
});
