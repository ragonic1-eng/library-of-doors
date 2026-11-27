import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Owner, 2026-11-25, four pictures from Sandman talks: "None of the character generated according to the sheet." Sandman
// and Neverwhere had no sheets, no front views and no written looks in the media store, so the painter got a bare name;
// and the gate on Venice's pictures ran out of time and showed them unchecked (Calliope three times, a sexual pose).
const route = readFileSync(new URL('../src/app/api/picture/route.ts', import.meta.url), 'utf8');
const looks = JSON.parse(readFileSync(new URL('../src/content/looks.json', import.meta.url), 'utf8'));
const src = (route.match(/const REAL_PHOTO = (\/.*\/);/) ?? [])[1];
const REAL = eval(src);
const { YOUNG } = await import('../src/lib/story/limits.ts');

test('every made-up person who can be drawn in Sandman and Neverwhere has a sheet, a front view and a written look', () => {
  // "unity" is the girl of ten, drawn from words; her old self has the approved sheet (owner's choice, 2026-11-27).
  const skip = new Set(['unity', 'hob-1889', 'fates', 'endless', 'suitors', 'croup-vandemar', 'nada', 'nuala']);
  for (const id of ['sandman', 'neverwhere']) {
    const book = JSON.parse(readFileSync(new URL(`../src/content/books/${id}/book.json`, import.meta.url), 'utf8'));
    const keys = new Set();
    for (const s of Object.values(book.scenes)) {
      if (s.conversation) [s.conversation.character, ...(s.conversation.watchers ?? [])].forEach((k) => keys.add(k));
      (s.imagine?.cast ?? []).forEach((k) => keys.add(k));
    }
    for (const k of keys) {
      if (REAL.test(k) || skip.has(k)) continue;
      // the media files are not in git: checked where they were cut (a deploy worktree has no public/clips)
      if (existsSync(new URL(`../public/clips/${id}/`, import.meta.url))) for (const d of ['sheets', 'figures']) assert.ok(existsSync(new URL(`../public/clips/${id}/${d}/${k}.jpg`, import.meta.url)), `${id}/${d}/${k}.jpg (scripts/publish-sheets.mjs --upload)`);
      assert.ok(looks[id]?.[k]?.length > 40, `${id}: a written look for ${k}`);
    }
  }
  assert.match(route, /look: p\.card\.look \?\? looks0\[p\.key\]/, 'the look comes from the card, else from looks.json');
});

test('faces from the real photos never go to Venice, in any book', () => {
  for (const k of ['aurie', 'alex', 'alex-old', 'alex-child', 'other-aurie', 'aurie-dream', 'dream']) assert.ok(REAL.test(k), k);
  for (const k of ['orpheus', 'orphea-dream', 'daniel-dream', 'calliope', 'door', 'lyta-door']) assert.ok(!REAL.test(k), k);
});

test('nobody who looks under eighteen is drawn undressed, nor anyone beside them', () => {
  assert.ok(YOUNG.test(`Delirium ${looks.sandman.delirium}`), 'Delirium looks sixteen');
  for (const k of ['orpheus', 'calliope', 'lyta', 'lucifer', 'thessaly']) assert.ok(!YOUNG.test(`x ${looks.sandman[k]}`), `${k} is a grown-up`);
  assert.ok(!YOUNG.test('heavily pregnant (about eight months)'));
  const cards = (b) => { const c = JSON.parse(readFileSync(new URL(`../src/content/characters/${b}.json`, import.meta.url), 'utf8')); return Object.entries(c.characters ?? c).filter(([k]) => !k.startsWith('_')); };
  const young = ['sandman', 'neverwhere', 'coraline'].flatMap((b) => cards(b).filter(([k, v]) => YOUNG.test(`${v.name} ${v.voice ?? ''} ${v.look ?? ''} ${looks[b]?.[k] ?? ''}`)).map(([k]) => k));
  assert.deepEqual(young.sort(), ['alex-child', 'delirium', 'delirium-lost', 'unity'], "exactly the young ones: not Door (a child's bluntness), not Alex at seventy-two");
  assert.match(route, /\.filter\(\(k\) => !young\.has\(k\)\)/);
  assert.match(route, /if \(inFrame\.some\(\(p\) => young\.has\(p\.key\)\)\) bare\.length = 0;/);
});

test("Venice's picture is judged in time, and the wrong face, a sexual act or an unseen picture is never shown", () => {
  assert.match(route, /"no_sex_act": nudity alone/, 'the gate asks about a sexual act');
  assert.match(route, /resize\(\{ width: 768, withoutEnlargement: true \}\)/, 'cut to 768 px for the gate');
  assert.match(route, /thinkingConfig: \{ thinkingLevel: "low" \}/, 'brief thinking: 2 to 12 s, not 24+');
  assert.match(route, /Math\.min\(30_000, 86_000 - \(Date\.now\(\) - T0\)\)\)\) \?\? \["unchecked"\]\)/, 'a gate that could not look is a fault');
  assert.doesNotMatch(route, /fast \?/, 'every picture is judged the quick way (live 20:42: the Google gate timed out too and a hut was shown)');
  assert.match(route, /const HARD = \["heroine_pov", "each_once", "people_match", "no_sex_act", "unchecked"\];/);
});

test("her own sleeves are her clothes in this book, and the talk's picture is drawn where the talk is", () => {
  const wardrobe = JSON.parse(readFileSync(new URL('../src/content/wardrobe.json', import.meta.url), 'utf8'));
  for (const id of ['sandman', 'neverwhere']) {
    const book = JSON.parse(readFileSync(new URL(`../src/content/books/${id}/book.json`, import.meta.url), 'utf8'));
    const order = Object.keys(book.scenes);
    const wears = (sid) => wardrobe[id]?.find((w) => order.indexOf(w.from) <= order.indexOf(sid) && order.indexOf(sid) <= order.indexOf(w.to))?.look ?? '';
    for (const [sid, s] of Object.entries(book.scenes)) if (s.conversation || s.imagine) {
      assert.ok(wears(sid), `${id} ${sid}: no look for her (node scripts/wardrobe.mjs)`);
      assert.doesNotMatch(wears(sid), /raincoat|wellington/, `${id} ${sid}: not Coraline's clothes`);
    }
  }
  assert.match(wardrobe.sandman[0].look, /black high-collared gown/);
  assert.match(route, /const where = im\?\.place \?\? \(\[scene\.where, scene\.summary, cv\?\.canon\?\.\[0\]\]/, 'a talk names its place');
  assert.match(route, /in the place of PICTURE 1 \(\$\{\(place\?\.describe \?\? where\)/, 'the painter is told what the room picture shows');
  assert.match(route, /photorealistic film of Neil Gaiman's \$\{a\.title\}/, 'the planner is told which book, not always Coraline');
});
