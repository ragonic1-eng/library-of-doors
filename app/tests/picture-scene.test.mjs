import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner's play, 2026-11-27 (three screenshots: "More bug. Image not generating again? Can you fix the wiring?").
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const route = read('src/app/api/picture/route.ts'), plan = read('src/lib/server/plan.ts'), player = read('src/components/Player.tsx');

test('a sexual act only in her words does not stop the scene being drawn; one in the scene does', () => {
  // "I saw you masturbating..." refused the fog where Miss Forcible only stood with her gown's slit open.
  assert.match(route, /if \(SEX_ACT\.test\(\[beatText, moment\]\.join\(" "\)\)\) \{ console\.log\("picture: not drawn, a sexual act"\)/);
  assert.match(route, /if \(line && SEX_ACT\.test\(line\)\) \{ console\.log\("picture: her words name a sexual act: the scene is drawn without them"\); line = ""; if \(meant\) meant = null; \}/, 'her words and the reader\'s note of them stay out of the plan');
  assert.match(route, /"no_sex_act"/, 'the gate still fails any sexual act it sees');
});

test('figures the moment calls for (her magic\'s creatures, a crowd) are planned, drawn and allowed by the gate', () => {
  // The demon women she conjured round Burgess were left out of the plan, strangers were drawn, and the gate failed them.
  assert.match(plan, /contact: string; light: string; extras: string\[\] \}/);
  assert.match(plan, /extras: planList\(o\.extras\)/);
  assert.match(route, /"contact", "light", "extras"\]/);
  assert.match(route, /- "extras": figures the moment itself calls for who are none of the people listed/);
  assert.match(route, /plan\.extras\.length \? `- Also in the frame, as the moment calls for \(none of the people above\): /, 'the Gemini painter');
  assert.match(route, /plan\?\.extras\.length \? ` Also there, as the moment calls for: /, 'the Venice painter');
  assert.match(route, /Also meant to be there \(no one in particular, as the moment calls for\)/, 'the gate is told of them');
  assert.match(route, /and who is none of the figures just named/, 'a stranger who is none of them still fails');
});

test('in a talk, the world\'s answer joins the talk instead of floating over the words', () => {
  // "Burgess orders the wards doubled" was drawn over Burgess's own line.
  assert.match(player, /if \(c\.ripple\) \{ const said = c\.ripple; setHistory\(\(h\) => \[\.\.\.h, \{ role: "narration", text: said \}\]\); \}/);
});
