import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { misnamed, misnamedLabelled } from '../src/lib/story/misname.ts';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const cards = JSON.parse(read('src/content/characters/coraline.json'));

// Full reply check, 2026-11-23: three red lines slipped on both judges; the owner chose "Waive, deploy, then fix".
test('Miss Spink never says her name right, in a beat or in a pair\'s talk', () => {
  assert.equal(misnamed('Aurie, dear, pride is charming in the stalls.', 'Aurie', 'Miss Auri'), 'Miss Auri, dear, pride is charming in the stalls.');
  assert.equal(misnamed("Miss Aurie's boots, dear Aurie!", 'Aurie', 'Miss Auri'), "Miss Auri's boots, dear Miss Auri!");
  assert.equal(misnamed('A minute, Miss Auri, dear?', 'Aurie', 'Miss Auri'), 'A minute, Miss Auri, dear?', 'a wrong name stays wrong');
  assert.equal(misnamedLabelled('SPINK: Aurie, dear, come in. FORCIBLE: Aurie knows the way.', 'Aurie', { SPINK: { misnames: 'Miss Auri' }, FORCIBLE: {} }),
    'SPINK: Miss Auri, dear, come in. FORCIBLE: Aurie knows the way.', 'only her half of the pair');
  assert.equal(cards.spink.misnames, 'Miss Auri');
  assert.equal(cards['spink-forcible'].speakers.SPINK.misnames, 'Miss Auri');
  assert.match(read('src/app/api/imagine/route.ts'), /const text = spoken && cast\[who\]\.misnames \? misnamed\(kept, name, cast\[who\]\.misnames\) : kept;/);
  assert.match(read('src/app/api/imagine/route.ts'), /cleanPara\(x, book, cast, body\.profile\.name\)/);
  const dialogue = read('src/app/api/dialogue/route.ts');
  assert.match(dialogue, /if \(card\?\.misnames\) parsed\.dialogue = misnamed\(/);
  assert.match(dialogue, /else if \(card\?\.speakers\) parsed\.dialogue = misnamedLabelled\(/);
});

test('when she pulls someone, they come; the rats show her no way; no modern turns of phrase', () => {
  const imagine = read('src/app/api/imagine/route.ts');
  assert.match(imagine, /pulls, pushes, drags, lifts, leads or carries it, it goes where she takes it, as far as she says/);
  assert.match(read('src/app/api/dialogue/route.ts'), /if she pulls, pushes or leads you, you go where she takes you/);
  assert.ok(cards.rats.redLines.some((l) => /They never show her a way either: no row parting, no lane opening/.test(l)));
  assert.match(imagine, /No modern slang or modern turns of phrase/);
});
