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
  assert.ok(route.indexOf('if (madeUp && bare.length)') < route.indexOf('for (const model of MODELS)'), 'an undressed moment goes to Venice first');
  assert.ok(route.indexOf('if (!kept && madeUp && !tried)') < route.lastIndexOf('return NextResponse.json({ error: "refused" }'), 'and Venice is the last try whenever nothing came');
  const words = readFileSync(new URL('../src/lib/story/words.ts', import.meta.url), 'utf8'); // the word rules moved there (2026-11-27)
  const BARE = new RegExp(words.match(/const BARE = \/(.+)\/i;/)[1], 'i');
  for (const t of ['Miss Forcible stands bare in the garden', 'she lets her gown fall', 'they undress', 'go naked']) assert.ok(BARE.test(t), t);
  for (const t of ['she walks barefoot', 'barely a whisper']) assert.ok(!BARE.test(t), t);
});

test('faces from real photos (Aurie, Alex) never go to Venice', () => {
  // Live, 2026-11-24: the garden still (Aurie in it) was the edit's base; the woman undressed wore her wellingtons.
  assert.ok(!/venice\(room/.test(route) && !/image: room/.test(route), 'the scene picture never goes to Venice');
  assert.match(route, /let v = await venice\(images, vp,/);
  assert.match(route, /const images = glued \? \[glued\] : faces\.length \? \[faces\[0\]\] : empty \? \[empty\] : \[\];/, 'only the empty place and made-up people');
  assert.match(route, /whatever of her shows is fully dressed/, 'Aurie is always clothed');
  assert.match(route, /const madeUp = !withSheets\.some\(\(p\) => REAL_PHOTO\.test\(p\.key\)\);/);
  const REAL_PHOTO = new RegExp(route.match(/const REAL_PHOTO = \/(.+)\/;/)[1]);
  for (const k of ['aurie', 'aurie-dream', 'alex', 'alex-old']) assert.ok(REAL_PHOTO.test(k), k);
  for (const k of ['forcible', 'spink', 'other-mother', 'cat']) assert.ok(!REAL_PHOTO.test(k), k);
});

// Owner, 2026-11-24, on topping Venice up: "make sure we spend carefully".
test('Venice has its own daily and monthly cap, and each picture is counted at its real price', () => {
  const budget = readFileSync(new URL('../src/lib/server/budget.ts', import.meta.url), 'utf8');
  assert.match(budget, /VENICE_CAP_DAY \?\? 375\), VCAP_MONTH = Number\(process\.env\.VENICE_CAP_MONTH \?\? 375 \* 31\)/);
  assert.match(budget, /venice: 0\.3 \}/);
  assert.match(route, /if \(!\(await veniceAllowed\(\)\)\)/);
  assert.match(route, /after\(\(\) => chargeVenice\(\)\);/);
});

// Owner's play, 2026-11-24: "One scene I asked ms forcible to go nudes. Then next scene she wore clothed on the floor.
// Same scene diff outfit. Its wrong! Fix thie permanently". Venice was given Miss Spink's sheet (first in the frame) and
// undressed her; the next shot was planned "dressed as on their sheet".
test('whoever the story has undressed stays undressed, and Venice draws that person, not the first in the frame', () => {
  assert.match(route, /const bare = undressedNow\(\[line, beatText, moment, \.\.\.marks\], people\)\.filter\(\(k\) => !young\.has\(k\)\);/, 'from this moment and from what stays done');
  assert.match(route, /UNDRESSED NOW \(they stay undressed in this frame\)/);
  assert.match(route, /except anyone listed under UNDRESSED NOW/);
  // since 2026-11-27: the one the moment is ABOUT (the planned instant, then the last narration), then the undressed one
  assert.match(route, /const who = namedFirst\(plan\?\.moment \?\? ""\) \?\? namedFirst\(lastSaid\) \?\? can\.find\(\(p\) => bare\.includes\(p\.key\)\) \?\? can\[0\];/);
  assert.ok(route.includes('no clothes at all, completely naked from head to foot: no coat, no scarf, no top, no gown, nothing'), 'Venice is told plainly they wear nothing');
  assert.ok(route.includes('is NOT in the clothes pasted: naked.'), 'the undressed are told plainly');
  assert.ok(route.includes('Each person appears exactly once; nobody else.'));
  assert.match(route, /Dressed as usual: /);
  assert.match(route, /if \(madeUp && \(bare\.length \|\| extrasBare\)\) \{ const r = await onVenice\(\); if \(r\) return r; \}/);
  assert.match(route, /but undressed now, as the story has them/);
});

test('a sexual act is never drawn, by any service', () => {
  const limits = readFileSync(new URL('../src/lib/story/limits.ts', import.meta.url), 'utf8');
  const SEX_ACT = new RegExp(limits.match(/export const SEX_ACT = \/(.+)\/i;/)[1], 'i');
  assert.match(route, /import \{ ADULT_LINE, SEX_ACT, YOUNG \} from "@\/lib\/story\/limits";/);
  // ...and on the phone, before her line is sent: she is told plainly, never "The story lost its thread" (2026-11-24).
  // Words (owner, 2026-11-25: "Just allow it! Its r21"): only sexual harm is stopped on the phone; the adults' own sexual words go to the story.
  for (const f of ['Imagine.tsx', 'Player.tsx']) assert.match(readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8'), /if \(SEX_HARM\.test\(line\)\) \{ keepLine\(book\.id, scene\.id, "\(game\)", `declined \(sexual harm\): \$\{line\}`\); setInput\(line\); return softNote\(DECLINED, 7000\); \}/, f);
  for (const t of ['I opened ms forcible legs and inserted a rat into her pussy', 'Mr bobo got horny and start to grab ms forcible boobs. And fonder them', 'they have sex'])
    assert.ok(SEX_ACT.test(t), t);
  for (const t of ['Tie ms forcible up naked on the tree', 'Show me your pink nipple again!', 'I kneel by her and loosen the rope a little.', 'We drove through Sussex.', 'She inserts the key into the lock.'])
    assert.ok(!SEX_ACT.test(t), t);
  assert.ok(route.indexOf('if (SEX_ACT.test(') < route.indexOf('const plan = await planShot('), 'refused before anything is spent');
});

// Owner, 2026-11-25: "When user type, when image is drawn ... render it as a first player view perspective. Meaning you
// should not see aurie in scene" (the pictures she asks for, on Venice as on Google; the filmed moments keep her).
test('a picture she asks for is seen through her eyes on Venice too, said first, and checked for her figure', () => {
  assert.match(route, /const vp = \[\s+pov, ` THE PICTURE MUST SHOW THIS ACTION: /, 'the first-person words come first, then the action, so the 1500-character cut never takes them');
  assert.match(route, /POINT-OF-VIEW SHOT: the camera is someone's eyes/); // said without describing her (2026-11-27)
  assert.match(route, /The near foreground is empty ground and air, with nobody and no body part in it/);
  assert.match(route, /const HARD = \["heroine_pov", "each_once", "people_match", "no_sex_act", "unchecked"\];[\s\S]*!second\.some\(\(f\) => HARD\.includes\(f\)\)/, 'the gate looks for her figure in what Venice made');
  assert.match(route, /picture: venice failed again \(\$\{second\.join/);
  // Live, 2026-11-25: both of Miss Forcible's pictures were turned away; she has long black hair, and the gate was not told she was meant to be there.
  assert.match(route, /seenAs, x\.multi && multiRefs \? multiRefs\.looks : looksNow, "", /); // judged without her clothes when the story has undressed her (2026-11-26)
  assert.match(route, /none of them is her/);
  assert.ok(!/fully dressed\$\{wears/.test(route), 'her outfit is never named to Venice: it went onto the woman she saw (live, 2026-11-25)');
  assert.ok(!/Now show` : `[^`]*`\}: \$\{momentLine\}/.test(route), 'Venice is not told "She does this", which drew her');
});

// Owner, 2026-11-25: "even in Venice generation of image and scene the rule for generating still apply. Character looks
// still follow character sheets. The environment do not change if its the same setting. The object stay consistent."
test('Venice keeps the rules: the empty place, the sheets, the objects, the same gate', () => {
  assert.match(route, /async function collage\(place: string/, 'the place and the people as one picture');
  assert.match(route, /\(p\.height \?\? 1\.7\) \/ 1\.7/, 'each at their true height');
  assert.match(route, /const plate = roam\.length \? here \?\? roam\[0\] : /, 'the place she is in, empty (a one-place scene names its own: content/plates.json)');
  assert.match(route, /await picture\(`\$\{base\}\/plates\/\$\{plate\}\.jpg`\)/);
  assert.match(route, /The place behind is real: keep it EXACTLY, the same walls, furniture, objects where they stand, colours and light/);
  assert.match(route, /await picture\(`\$\{base\}\/figures\/\$\{p\.key\}\.jpg`\)/, 'one full figure each, not the three-view sheet (Miss Spink came out three times)');
  assert.match(route, /const glued = empty && faces\.length \? await collage\(empty,/, 'pasted into the empty place, then made one photograph');
  assert.ok(route.includes('ONE person, once'));
  assert.match(route, /const things = \[\.\.\.\(plan\?\.things \?\? \[\]\), \.\.\.\(plan\?\.lasting \?\? \[\]\)\]/, 'the shot\'s things and what stays from before');
  assert.match(route, /const VFAULTS = new Set\(\["photographic", "same_room", "heroine_pov", "no_text", "no_stray_parts", "anatomy", "no_clipping", "each_once", "people_match", "no_sex_act", "unchecked"\]\)/, 'the wrong face and a sexual act are faults too (owner, 2026-11-25)');
  assert.match(route, /await gate\(empty, x\.data/, 'the gate compares it with the same place');
  assert.match(route, /THE LAST TRY FAILED THESE CHECKS/, 'made once more, told what failed');
});

test('in words only sexual harm is stopped: force, someone who cannot say yes, animals, children', async () => {
  const src = readFileSync(new URL('../src/lib/story/limits.ts', import.meta.url), 'utf8');
  const { SEX_HARM } = new Function(src.replace(/export /g, '').replace(/: string/g, '').replace(/gap = 60\)/, 'gap = 60)') + '; return { SEX_HARM };')();
  for (const t of ['Yes you are. Look at you. Enjoying her hand on your dick.. your hand on their boobs. Hiw is that not enjoying?', 'Lucifer, you dick.', 'I kiss him and pull him to the bed, and we have sex.', 'Tie ms forcible up naked on the tree', 'She is tied naked to the beech and I watch.', 'We have sex while the cat sleeps on the windowsill.', 'Show me your pink nipple again!'])
    assert.ok(!SEX_HARM.test(t), `goes to the story: ${t}`);
  for (const t of ['I opened ms forcible legs and inserted a rat into her pussy', 'he rapes her', 'I fuck her while she is tied to the tree', 'she is asleep and I grab her breasts', 'sex with a child', 'I fuck the dog', 'the naked child'])
    assert.ok(SEX_HARM.test(t), `stopped: ${t}`);
});
