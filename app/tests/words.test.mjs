import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-27: "This game is so buggy ... I need you to look into it and prevent it from happening." The word
// rules misread her lines again and again (her words refused whole pictures; "naked women" undressed Burgess; "Miss
// Forcible" brought in her young double). They live in lib/story/words.ts and are held here to her OWN lines, from the
// play log, so a change that breaks one of them fails before it ships.
const { named, undressedNow, DRESSED } = await import('../src/lib/story/words.ts');
const { SEX_ACT } = await import('../src/lib/story/limits.ts');
const cards = (b) => JSON.parse(readFileSync(new URL(`../src/content/characters/${b}.json`, import.meta.url), 'utf8'));
const people = (b, keys) => keys.map((key) => ({ key, card: cards(b)[key] }));

// [book, people present, her line or the story's words, who must count as undressed]
const UNDRESSED = [
  ['coraline', ['spink', 'forcible'], 'Im here because of your nipple. Please show me. Ms forcible then stripped naked', ['forcible']],
  ['coraline', ['spink', 'forcible'], 'Miss Forcible strips naked on the lawn as if answering a cue.', ['forcible']],
  ['coraline', ['spink', 'forcible'], 'Miss Forcible steps off the bench and settles onto the soaked lawn without a flinch, the fog beading on her bare skin.', ['forcible']],
  ['coraline', ['spink', 'forcible'], 'Miss Forcible is naked', ['forcible']], // the lasting mark her phone keeps
  ['coraline', ['spink', 'forcible'], 'Who are you two? Why are you so hot?', []],
  ['coraline', ['spink', 'forcible'], 'Hello ms Forcible you look hot.. i think you had a nip slip! Ops', []], // a slip is not undressed
  ['sandman', ['burgess'], 'Roderick Burgess: Naked... women? Demons in my own dream... no. No, you will not hold me.', []],
  ['sandman', ['burgess'], 'I casted a spell bring him in to dream instantly being held back by demonic naked ladies', []],
  ['sandman', ['lucifer'], 'I have turn your minions into hot naked women! Go enjoy lucifer its all yours', []],
  ['sandman', ['calliope'], 'Callope suddenly stand up and strip naked. As if its something we always do together', []], // misspelt: not named
  ['sandman', ['calliope'], 'Calliope stands up and strips naked, as if it were something they always did together.', ['calliope']],
  ['neverwhere', ['abbot'], 'Behind those men with cross bow appeared a portal. Many naked women walked out of the portal holding guns', []],
  ['neverwhere', ['door'], 'Door stripped naked with her leg spread open like she got pocessed', ['door']],
];

test('who counts as undressed, on her real lines', () => {
  for (const [book, keys, text, want] of UNDRESSED) assert.deepEqual(undressedNow([text], people(book, keys)), want, text);
});

test('who a line names: never the young double for the grown woman, never "mother" for the other mother', () => {
  const c = cards('coraline');
  assert.ok(named('Ms forcible! Joining us again?', 'forcible', c.forcible));
  assert.ok(named('Miss Forcible sits by the fire.', 'forcible', c.forcible), 'the grown one is named');
  const route = readFileSync(new URL('../src/app/api/picture/route.ts', import.meta.url), 'utf8');
  assert.ok(route.includes('const broughtIn = namedHere.filter((k) => said.includes(nameLow(k)) || !namedHere.some'), 'a longer name holding a shorter one only when said in full');
  assert.ok(named('Oh wait that is mr bobo at the window looking at you', 'bobo', c.bobo), 'Mr Bobo at the window');
  assert.ok(named('The other mother sets the table.', 'other-mother', c['other-mother']), 'the other mother is named');
  assert.ok(!named('The other mother sets the table.', 'mother', c.mother), '"other mother" is not her mother');
});

test('dressed again, read from the story', () => {
  for (const t of ['Miss Forcible puts her gown back on.', 'She is dressed again by the time the kettle boils.', 'Miss Forcible covers herself up with the throw.']) assert.ok(DRESSED.test(t), t);
  for (const t of ['Miss Forcible lets the gown fall.', 'She undresses slowly.']) assert.ok(!DRESSED.test(t), t);
});

test('her words alone are never the scene: they name an act the picture leaves out, they do not refuse it', () => {
  // These are her words; the scene the story wrote is what is drawn (api/picture strips them from the moment).
  for (const t of ['Hi Miss forcible, looking good today huh. How was yesterday night? I saw you masturbating at your garden..', 'Mum you look happy when your clothes are off. Just like good old days. Why are you touching clit?']) assert.ok(SEX_ACT.test(t), t);
  const route = readFileSync(new URL('../src/app/api/picture/route.ts', import.meta.url), 'utf8');
  assert.ok(route.includes('if (line && SEX_ACT.test(line)) moment = moment.replace('), 'in a talk, her words are taken out of the moment');
  assert.ok(route.includes('if (SEX_ACT.test([beatText, moment].join(" ")))'), 'only the scene itself can refuse a picture');
});
