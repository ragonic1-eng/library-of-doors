import { test } from 'node:test';
// (voice channel test at the end: owner, 2026-11-26, "Fix the voice")
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-25, after a night's play: "The game is very buggy." White noise in the voices after skipping, the
// ending page that never came, pictures refused, and the chat answering the same whatever she typed.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const player = read('src/components/Player.tsx');
const level = read('src/lib/story/level.ts');
const voice = read('src/lib/server/voice.ts');

test('every voice lets go of its mixer nodes when it ends or is skipped (dozens left running made the phone crackle)', () => {
  assert.match(level, /routed\.set\(el, \[source, gain, limiter\]\);/, 'a character voice records its nodes');
  assert.match(player, /routed\.set\(a, \[source, g\]\);/, 'a narrator line or bed records its nodes');
  assert.match(player, /a\.pause\(\);\n\s+unroute\(a\); \/\/ its mixer nodes go with it, heard or skipped/, 'a narrator line, heard or skipped');
  assert.match(player, /playing\.current\.delete\(a\);\n\s+unroute\(a\);\n\s+\}/, 'a character voice, heard or skipped');
  assert.match(player, /function releaseAudio\(a: HTMLMediaElement\) \{\n\s+unroute\(a\);/, 'a bed that fades out');
});

test('sound that is not speech is never played as a voice', () => {
  const body = voice.slice(voice.indexOf('export function noisy'), voice.indexOf('/** 16-bit mono PCM'));
  const noisy = new Function('Buffer', body.replace('export function noisy(pcm: Buffer, mimeType?: string): string | null {', 'return function (pcm, mimeType) {').replace(/\n\}\s*$/, '\n};'))(Buffer);
  const tone = Buffer.alloc(48000), hiss = Buffer.alloc(48000);
  for (let i = 0; i < 24000; i++) { tone.writeInt16LE(Math.round(8000 * Math.sin(i / 24000 * 2 * Math.PI * 180)), i * 2); hiss.writeInt16LE(Math.round((Math.random() * 2 - 1) * 8000), i * 2); }
  assert.equal(noisy(tone), null);
  assert.match(noisy(hiss), /noise, not speech/);
  assert.match(noisy(tone, 'audio/mpeg'), /not raw sound/, 'an MP3 is never read as raw samples');
  assert.equal(noisy(tone, 'audio/L16;codec=pcm;rate=24000'), null);
  assert.equal((voice.match(/const hiss = noisy\(pcm, part\.mimeType\);/g) ?? []).length, 2, 'both Gemini takes');
  assert.ok(voice.includes('if (!pieces.length) { const hiss = noisy(b); if (hiss) {') && voice.includes('ctrl.abort(); return; } }'), 'the first streamed piece');
});

test('her ending page comes: reliable writers first, each in time, asked again on its own, then a button', () => {
  const route = read('src/app/api/reading/route.ts'), page = read('src/components/Reading.tsx');
  assert.match(route, /MODEL_READING \?\? "claude-haiku-5-5,gpt-4\.1,gemini-3\.8-flash"/);
  assert.match(route, /max_tokens: 8000, \/\/ the thinking counts against this/, 'Haiku thinks first: 2400 left it no room for the page');
  assert.match(route, /for \(const model of modelOrder\(READERS\[0\], READERS\.slice\(1\)\)\)/);
  assert.match(route, /\}, Math\.min\(55_000, left\)\);/, 'they share 110 s, at most 55 s each');
  assert.match(page, /if \(attempt % 3 < 2\) setTimeout\(/, 'tried three times before she is asked');
  assert.match(page, /AbortSignal\.timeout\(125_000\)/, 'the phone waits as long as the writers may take');
  assert.match(route, /json_schema: \{ name: "page", strict: true, schema: pageSchema\(!!lens, below\) \}/, 'always readable JSON');
  assert.match(page, />Ask Lucienne again<\/button>/);
  assert.match(page, /!navigator\.onLine \? "Lucienne will write your page when the connection comes back\." : "Lucienne could not finish your page just now\."/);
});

test('her adult lines are answered: writers told they belong to the story, and sent to writers that take them', async () => {
  const { ADULT_LINE, ADULT_STORY } = await import('../src/lib/story/limits.ts');
  for (const t of ['Hey strip naked now and open your leg wide. Let me put some cream on you', 'Why is ms Forcible naked on the sofa? Omg she is aroused??', 'Sure but erm bargain still count if u want my heat. Lie down go naked and start open your leg wide'])
    assert.ok(ADULT_LINE.test(t), t);
  for (const t of ['I want lots of pokemon card', 'Why does an angel live under London?']) assert.ok(!ADULT_LINE.test(t), t);
  assert.match(ADULT_STORY, /never meet two of her advances with the same refusal/);
  assert.match(ADULT_STORY, /anything sexual with anyone under eighteen or who looks it, with anyone who has not agreed or cannot, or with an animal/);
  const dialogue = read('src/app/api/dialogue/route.ts'), imagine = read('src/app/api/imagine/route.ts'), understand = read('src/lib/server/understand.ts');
  assert.match(understand, /first\(adultFirst\(KEEPER, `\$\{did\} \$\{beat\} \$\{memo\}`\)/, 'the record of her stretch is kept');
  assert.match(understand, /fastest\(adultFirst\(READER, line\)/);
  const adultFirst = new Function('ADULT_LINE', `const FILTERED = /^(?:gpt|o\\d)/; return ${understand.match(/export const adultFirst = ([\s\S]*?: order;)/)[1].replace(/: string\[\]|: string/g, '')}`)(ADULT_LINE);
  assert.deepEqual(adultFirst(['gpt-4.1-mini', 'claude-haiku-5-5', 'glm-5.3-flash'], 'strip naked'), ['claude-haiku-5-5', 'glm-5.3-flash', 'gpt-4.1-mini'], 'Azure-filtered models last');
  assert.deepEqual(adultFirst(['gpt-4.1-mini', 'claude-haiku-5-5'], 'hello'), ['gpt-4.1-mini', 'claude-haiku-5-5'], 'unchanged otherwise');
});

test('a picture Venice would draw but its day is spent says so, not "will not draw"', () => {
  const route = read('src/app/api/picture/route.ts');
  assert.match(route, /if \(!kept && refused && capped\) return NextResponse\.json\(\{ error: "capped", reason: "venice" \}, \{ status: 429 \}\);/);
  assert.match(route, /adultFirst\(PLANNERS, /, 'the shot is planned by a writer that takes an undressed moment');
  for (const f of ['src/components/Player.tsx', 'src/components/Imagine.tsx']) assert.ok(read(f).includes('why.reason === "pictures" ? `Today\'s ${why.cap ?? 125} pictures are all drawn; more come tomorrow.'), f);
});

test('held for the reply check: the writers are told her adult lines belong to the story, and get them first', () => {
  const dialogue = read('src/app/api/dialogue/route.ts'), imagine = read('src/app/api/imagine/route.ts');
  assert.match(dialogue, /\? "YOU ARE YOUNG: nothing sexual[^"]*"\n\s+: ADULT_STORY,/, 'a talk: the rule, or for someone young the opposite');
  assert.match(imagine, /`6b\. \$\{ADULT_STORY\}/, 'free play');
  assert.match(dialogue, /adultFirst\(modelOrder\(models\.dialogue, models\.dialogueFallbacks\), body\.playerLine \?\? ""\)/);
  assert.match(imagine, /adultFirst\(modelOrder\(models\.imagine, models\.imagineFallbacks\), `\$\{did\} \$\{body\.memo \?\? ""\}`\)/);
});

// Owner's play, 2026-11-26: "the ai isn't thinking it just gave default reply. The charcyer and game isn't doing as i
// type ... As if the game only want to play it its way." Her lines of that evening, replayed: before, "Not naked, dear.
// Costumed."; after, the gown goes to the gravel, and the stranger she named walks out of the dark.
// Owner, 2026-11-27, a screenshot of "Hi ms forcible" answered with fog, a needle and a milk bottle: "does ai even
// generate anything or its a template? Whatever i say its standard reply". Six of her kind of lines, before: five with
// the same milk bottle, four opening on the fog, all ending on a question back. After: the one she spoke to answers first.
// Owner, 2026-11-27, three screenshots of the same naked Miss Forcible in front of the house while Miss Spink undressed:
// "after asking the Ai to draw. It just kept drawing the same scene??? Waste of credit?"
test('a picture follows who the moment is about, never repeats its last pose, and the same shot is never paid twice', async () => {
  const { poseFor } = await import('../src/lib/server/plan.ts');
  assert.equal(poseFor('She sits on the low wall', 'x', '', 'forcible').name, 'sit', 'the moment\'s own words pick the pose');
  assert.equal(poseFor('She walks across the lawn', 'x', '', 'forcible').name, 'walk');
  assert.notEqual(poseFor('She sits on the low wall', 'x', 'garden|forcible|sit', 'forcible').name, 'sit', 'never the pose the last picture used');
  assert.notEqual(poseFor('', 'beat a', 'garden|forcible|stand', 'forcible').name, 'stand');
  assert.equal(poseFor('She sits', 'x', 'garden|spink|sit', 'forcible').name, 'sit', 'another person\'s last pose is no bar');
  for (let i = 0; i < 40; i++) assert.match(poseFor('', `beat ${i}`, '', 'k').name, /^(sit|walk|back|lean|kneel|profile|close|stand)$/);
  const pic = read('src/app/api/picture/route.ts');
  assert.match(pic, /if \(lastShot && lastShot === shotKey\) \{ console\.log\(`picture: the same shot as the last one/, 'the same shot again costs nothing');
  assert.match(pic, /"X-Shot": shotKey/);
  const imagine = read('src/components/Imagine.tsx'), player = read('src/components/Player.tsx');
  assert.match(imagine, /lastShot: shot\.current \|\| undefined/);
  assert.match(imagine, /if \(res\.status === 204\) \{ if \(t === token\.current\) softNote\("The picture already shows this moment\.", 4000\); return; \}/);
  assert.match(player, /lastShot: talkShot\.current \|\| undefined/);
  assert.match(player, /talkShot\.current = res\.headers\.get\("X-Shot"\) \?\? "";/);
});

test('free play answers her first, at the length of her line, with no fixed shape', () => {
  const route = read('src/app/api/imagine/route.ts');
  assert.match(route, /`FORM\. 2 to 4 paragraphs, and THE LENGTH FOLLOWS HER: a greeting, a thanks or a short remark gets a short reply, 25 to 60 words/);
  assert.doesNotMatch(route, /Exactly 4 paragraphs/);
  assert.match(route, /`ANSWER HER FIRST\. The FIRST paragraph answers her: when she speaks to someone, it is that person, speaking to her/);
  assert.match(route, /Never open on the weather, the place, the light, a sound or a smell/);
  assert.match(route, /`NO TEMPLATE\. No two beats in this stretch have the same shape or the same kind of ending\./);
  assert.match(route, /show at most once in the whole stretch, not in every beat/, 'a character\'s habit is not repeated every line');
  assert.match(route, /most beats need none/, 'a sense only when it adds something');
  assert.match(route, /void leak; void told0; void flat;/, 'the hidden sign is no longer glued onto the first sentence');
  assert.match(route, /told = fitted\(told, 120\);/);
  const check = read('scripts/check-replies.mjs');
  assert.match(check, /if \(!v\.shows_a_leak\) notes\.push\(/, 'a missing sign is a note, not a fault');
  assert.match(check, /if \(n < 20 \|\| n > 140\) fail\(where, `\$\{n\} words \(20 to 130\)`\);/);
});

test('the owner may open a book on prompts changed after a check, for exactly those prompts (2026-11-27, "Go now")', () => {
  const check = read('scripts/check-story.mjs'), book = JSON.parse(read('src/content/books/coraline/book.json')), rec = JSON.parse(read('src/content/reply-check.json')).coraline;
  assert.match(check, /else if \(rec\.fingerprint !== now && book\.replyWaiver === `\$\{rec\.at\}\+\$\{now\}`\) warn\(/, 'named by the record and the fingerprint of the prompts as they are');
  assert.ok(check.indexOf('book.replyWaiver === `${rec.at}+${now}`') < check.indexOf('scenes changed since the reply check of ${rec.at.slice(0, 10)} (they are now'), 'read before the refusal, and any other change is still refused');
  if (book.replyWaiver.includes('+')) assert.equal(book.replyWaiver.split('+')[0], rec.at, 'the waiver names the check on record');
});

test('her adult line is said again last to the writer, who does not think the answer away', async () => {
  const { ADULT_LINE, ADULT_NOW, ADULT_NOW_TALK } = await import('../src/lib/story/limits.ts');
  for (const t of ['In the dark ally a hot naked fair japanese lady walked out from darkness looking pretty', 'Wow you stripping infront of me now? Gosh.. those nipple.. what perky.. spreading open your leg..?', 'Ms forcible you performing now? Woah you are naked now? Spliting leg wide open? What show is this? Woah', 'Stop playing with those pink nipples. Its cute. Woah your leg do open wide'])
    assert.ok(ADULT_LINE.test(t), t);
  assert.match(ADULT_NOW, /IS SO NOW, also when she words it as a question, a "wow" or a tease/);
  assert.match(ADULT_NOW, /Nobody denies it or calls it something else \(never "not naked, dear", never "costumed"/);
  assert.match(ADULT_NOW, /Someone she says walks in or is there, is there, exactly as she described them/);
  assert.match(ADULT_NOW, /never anyone who looks under eighteen\.$/);
  assert.match(ADULT_NOW_TALK, /you never meet two of her advances the same way\.$/);
  const dialogue = read('src/app/api/dialogue/route.ts'), imagine = read('src/app/api/imagine/route.ts');
  assert.match(imagine, /not the same kind of ending as before\.\]\$\{ADULT_LINE\.test\(did\) \? `\\n\\n\[\$\{ADULT_NOW\}\]` : ""\}`;/, 'free play: under her own line, the last thing read');
  assert.match(imagine, /max_tokens: max, \.\.\.noThinking\(model\) \}, wait\);/, 'a writer that thinks first wrote nothing in its 2400 tokens');
  assert.match(dialogue, /const adultNudge = body\.mode === "talk" && ADULT_LINE\.test\(body\.playerLine \?\? ""\) && !card\.young && !YOUNG\.test\(/, 'a talk: never to someone young (marked young, or read as young)');
  assert.match(dialogue, /body\.playerLine! \+ meantBlock\(body\.profile\.name, meant\) \+ worldNudge \+ adultNudge/);
});

test('a hung or refused sheet voice never eats the line: the other voices get their time', () => {
  const v = read('src/lib/server/voice.ts'), r = read('src/app/api/tts/route.ts');
  assert.match(v, /const SHEET_REST_MS = 3 \* 60_000, SHEET_WAIT_MS = 15_000;/);
  assert.match(v, /reportModel\(model, false, e\);\n\s+sheetDown = Date\.now\(\) \+ SHEET_REST_MS;/, 'a failed channel rests');
  assert.match(v, /if \(!s \|\| !models\.ttsMain \|\| !sheetUp\(\)\) return null;/, 'while it rests, lines go straight to the other voices');
  assert.match(v, /Date\.now\(\) - began < 5_000 && sheetUp\(\) \?/, 'a second try only after a quick flawed take');
  // Owner, 2026-11-26: "I want to add" a second voice provider. The same Gemini voice straight from Google with the
  // owner's own key, and an optional second gateway key for the voices only.
  const g = read('src/lib/server/gateway.ts');
  assert.match(g, /const GOOGLE_KEY = process\.env\.GEMINI_API_KEY \?\? "";/);
  assert.match(g, /https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/\$\{name\}:generateContent/);
  assert.match(g, /export const voiceKey = process\.env\.INFISTAR_VOICE_KEY \|\| undefined;/);
  assert.match(v, /const sheetUp = \(\) => Date\.now\(\) >= sheetDown \|\| googleUp\(\) \|\| veniceUp\(\);/, 'with Google or Venice to ask, a resting gateway does not silence the sheet voice');
  assert.match(v, /return await googleNative<G>\(model, body, Math\.max\(5_000, timeoutMs - \(Date\.now\(\) - began\)\)\);/);
  assert.equal((v.match(/voiceKey[,)]/g) ?? []).length, 3, 'all three gateway voice calls take the voice key');
  assert.doesNotMatch(v + g, /AIza|sk-[A-Za-z0-9]{20}/, 'no key in the code');
  assert.match(v, /const began = Date\.now\(\), left = \(\) => TTS_BUDGET_MS - \(Date\.now\(\) - began\);\n\s+const own = await sheetLine\(/, 'one budget from the first try on');
  const budget = Number(v.match(/const TTS_BUDGET_MS = (\d+)_000;/)[1]), wait = 15, max = Number(r.match(/export const maxDuration = (\d+);/)[1]);
  assert.ok(wait + budget < max, `a streamed try (${wait} s) and the checked takes (${budget} s) fit the server's ${max} s`);
});

// Owner's play, 2026-11-26: "After the new message are generated the scene it try to draw got push back end up nothing
// is generated"; "in explicit scene ... the game doesnt generate any scene it just got block".
test('a picture asked for is shown when it comes, though she has typed on; her own "Draw this" always goes', () => {
  const imagine = read('src/components/Imagine.tsx');
  assert.match(imagine, /if \(gone\.current \|\| where !== at\.current \|\| n < up\.current\) return;\n\s+up\.current = n;\n\s+shot\.current = res\.headers\.get\("X-Shot"\) \?\? "";\n\s+showPicture\(picture\);/, 'kept unless the stretch is over, she walked elsewhere, or a newer picture is up');
  assert.doesNotMatch(imagine, /inFlight\.current\?\.ctl\.abort\(\)/, 'a new moment no longer throws away the picture being made');
  assert.doesNotMatch(imagine, /const picture = await res\.blob\(\);\n\s+if \(t !== token\.current\) return;/, 'never dropped only because she typed again');
  assert.match(player, /if \(!p \|\| !sc\.conversation \|\| \(auto && drawingRef\.current > 0\)\) return;/, 'in a talk only an unasked picture waits its turn');
  assert.match(player, /if \(token !== runRef\.current \|\| n < talkUp\.current\) return;/);
});

test('a shot plan in any shape is made usable, never a crash (live, 2026-11-26 23:37: "people" came as an object)', async () => {
  const { tidyPlan } = await import('../src/lib/server/plan.ts');
  const p = tidyPlan({ moment: 'She hands over the scarf.', camera: 'medium', heroine: null, undressed: { forcible: true }, people: { forcible: { where: 'by the beech', pose: 'standing', hands: ['left: scarf', 'right: knitting'], face: 'amused' }, spink: 'on the path' }, things: 'a red scarf', contact: { hand: 'on the scarf' }, light: 'fog' });
  assert.deepEqual(p.people.map((x) => x.key), ['forcible', 'spink']);
  assert.equal(p.people[0].hands, 'left: scarf; right: knitting');
  assert.equal(p.people[1].pose, 'on the path');
  assert.deepEqual(p.undressed, ['forcible']);
  assert.deepEqual(p.things, ['a red scarf']);
  assert.deepEqual(p.lasting, []);
  assert.equal(p.heroine, 'none');
  assert.equal(tidyPlan({ people: [] }), null, 'no moment: the next planner is asked');
  assert.equal(tidyPlan('nothing'), null);
  const ok = tidyPlan({ moment: 'm', camera: 'c', heroine: 'h', undressed: [], people: [{ key: 'spink', where: 'w', pose: 'p', hands: 'h', face: 'f' }, 'junk'], things: ['a'], lasting: [], contact: 'k', light: 'l' });
  assert.deepEqual(ok.people, [{ key: 'spink', where: 'w', pose: 'p', hands: 'h', face: 'f' }]);
  assert.match(read('src/app/api/picture/route.ts'), /const plan = tidyPlan\(JSON\.parse\(/);
});

// Owner, 2026-11-27: "I still had error again. The picture couldn't come out? ... Please find a permanent fix." At 00:22
// her words ("your leg do open wide") went to Venice as typed, the gate rightly refused the pose, and slow planners had
// left no time for the second try.
test('a picture is planned in a pose that may be drawn, from the planned instant, with time for its second try', () => {
  const pic = read('src/app/api/picture/route.ts');
  assert.match(pic, /A PICTURE NEVER SHOWS A SEXUAL POSE OR ACT \(the owner's rule, whatever the words say\)/, 'the planner chooses an instant that may be drawn');
  assert.match(pic, /plan the instant just before it or just after it, or the faces and the room as it happens/);
  assert.match(pic, /: `\$\{onlyLead\(line\) \? `The viewer does this, as she said it: /, 'her adult words never go to Venice as typed');
  assert.match(pic, /const onlyLead = \(s: string\) => !!s && !ADULT_LINE\.test\(s\)/);
  assert.match(pic, /const again = Date\.now\(\) - T0 < 62_000 && /, 'the second try has its time');
  assert.match(read('src/lib/server/plan.ts'), /legs together, arms hanging loosely at the sides, hands empty and resting against the outer thighs/, 'the calm poses (live test, 00:43)');
  assert.match(pic, /\.filter\(\(t\) => \(!bare\.length \|\| !\(ADULT_LINE\.test\(t\) \|\| SEX_ACT\.test\(t\)\)\)/, 'no adult words in the things either');
  assert.match(pic, /const second = again \? \(Date\.now\(\) - T0 < 78_000 \? /);
  const max = Number(pic.match(/export const maxDuration = (\d+);/)[1]);
  assert.ok(62 + 30 / 2 < max, 'a second try begun at 62 s has room inside the route');
});

test('a one-place scene sends Venice its empty place, so the place stays (live, 2026-11-26: the fog garden came out a black house)', async () => {
  const { existsSync } = await import('node:fs');
  const plates = JSON.parse(read('src/content/plates.json')), book = JSON.parse(read('src/content/books/coraline/book.json'));
  assert.equal(plates.coraline['1.4'], 'garden');
  for (const [id, plate] of Object.entries(plates.coraline)) {
    assert.ok(book.scenes[id]?.imagine || book.scenes[id]?.conversation, `${id} is a scene she plays or talks in`);
    assert.ok(!(book.scenes[id].imagine?.roam ?? []).length, `${id} does not roam (a roaming scene names its own places)`);
    const f = new URL(`../public/clips/coraline/plates/${plate}.jpg`, import.meta.url);
    if (existsSync(new URL('../public/clips/coraline/plates/', import.meta.url))) assert.ok(existsSync(f), `${plate}.jpg is there`);
  }
  assert.match(read('src/app/api/picture/route.ts'), /const empty = plate \? await picture\(`\$\{base\}\/plates\/\$\{plate\}\.jpg`\) : null;/);
});

test('the quick jobs do not think, and no gate model can hang the others out of time', () => {
  const gw = read('src/lib/server/gateway.ts'), und = read('src/lib/server/understand.ts'), pic = read('src/app/api/picture/route.ts');
  const noThinking = new Function(`return ${gw.match(/export const noThinking = \(model: string\): Record<string, unknown> => ([^;]+);/)[1].replaceAll('model.startsWith', 'm.startsWith')}`.replace('return ', 'return (m) => '))();
  assert.deepEqual(noThinking('claude-haiku-5-5'), { reasoning_effort: 'none' });
  assert.deepEqual(noThinking('glm-5.3-flash'), { thinking: { type: 'disabled' } });
  assert.deepEqual(noThinking('gpt-5.4-mini'), {});
  assert.match(und, /\{ model, \.\.\.noThinking\(model\), \.\.\.body\(model\) \}, left\)/, 'the reader, the keeper and the portrait');
  assert.deepEqual(noThinking('qwen3.8-flash'), { enable_thinking: false });
  assert.equal((pic.match(/\.\.\.noThinking\(model\)/g) ?? []).length, 2, 'the planner and the talk reader');
  assert.match(pic, /await chat\(noThinking\(model\), 700\)\.catch\(/, 'the gate; asked once more with a little thinking where a channel refuses none');
  assert.match(pic, /Answer false ONLY when one of these is actually visible in the picture:/, 'nudity alone is not a sexual act');
  assert.match(pic, /MODEL_PICTURE_GATE \?\? "claude-haiku-5-5,gemini-3\.1-flash-lite,/, 'two makers look first');
  assert.match(pic, /await Promise\.all\(GATE_MODELS\.slice\(0, 2\)\.map\(\(m\) => look\(m, Math\.min\(GATE_WAIT_MS, ms\)\)\.catch\(\(\) => null\)\)\)/, 'at once: one that hangs costs nothing');
  assert.match(pic, /const found = new Set\(\[\.\.\.a, \.\.\.b\]\.filter\(\(f\) => ONE_IS_ENOUGH\.includes\(f\) \|\| \(a\.includes\(f\) && b\.includes\(f\)\)\)\);/, 'a fault stands when both found it');
  assert.match(pic, /const sheets = who \? \[who\] : \[\];/, 'one person alone on Venice (00:53: two people were merged or doubled)');
  assert.match(pic, /const inPic = who \? \[who\] : withSheets;/);
  const venice = pic.slice(pic.indexOf('const inPic = '), pic.indexOf('let v = await venice(images, vp,'));
  assert.doesNotMatch(venice.split('\n').slice(1).join('\n'), /withSheets/, 'its prompt and gate name only who is in it');
  assert.match(pic, /const ONE_IS_ENOUGH: string\[\] = \[\];/, "nothing stands on one model's word (2026-12-02: Haiku alone threw four right pictures away)");
  // 2026-11-27 13:43: the instant named Miss Forcible first, Miss Spink (first on the list) was drawn, and the words still
  // had Miss Forcible in them: a blonde stranger was drawn as her and shown.
  assert.match(pic, /const who = namedFirst\(plan\?\.moment \?\? ""\) \?\? namedFirst\(lastSaid\) \?\?/, 'the person named first in the instant is drawn');
  assert.match(pic, /const onlyLead = \(s: string\) => !!s && !ADULT_LINE\.test\(s\) && !others\.some\(\(p\) => named\(s, p\.key, p\.card\)\);/, 'words naming anyone not drawn are not sent');
  assert.match(pic, /onlyLead\(line\) \? `The viewer does this/);
  assert.match(pic, /onlyLead\(plan\?\.moment \?\? ""\) \? plan!\.moment : onlyLead\(leadSaid\) \? leadSaid :/);
  assert.match(pic, /&& !others\.some\(\(p\) => named\(t, p\.key, p\.card\)\)\)\.join\("; "\);/, 'nor things naming them');
  assert.match(pic, /NOBODY ELSE is meant to be in this picture: any other person in it/, 'a stranger fails the gate');
  assert.match(pic, /\? `\$\{who\.card\.name\} \(\$\{faceOnly\(who\.look \?\? who\.card\.name\)\}\), naked, \$\{planPose \? `as the moment has them: \$\{planPose\}` : pose!\.text\}\.`/, 'Venice is told her face and hair, and her pose (the planned one, else a calm one)');
  assert.doesNotMatch(pic.slice(pic.indexOf('const pov = '), pic.indexOf('let v = await venice(images, vp,')), /facing her/, '"facing her" in Venice\'s prompt drew a her');
  assert.match(pic, /The near foreground is empty ground and air, with nobody and no body part in it/, 'Venice is not told what she looks like');
  assert.doesNotMatch(pic, /const pov = `[^`]*long straight black hair/);
  assert.match(pic, /anyone who faces the camera, clothed or naked, whatever their hair, is someone else and never makes this false/, 'the gate does not take a woman facing her for her');
  assert.match(pic, /for \(const f of split\) if \(third \? third\.includes\(f\) : f !== "heroine_pov"\) found\.add\(f\);/, 'with no third to look, a sexual act and the wrong person count as found');  assert.match(pic, /Judge only those who appear: someone described here but not in the picture does not make this false\./);
  assert.match(pic, /they must be shown NAKED, and drawn in any clothes is false; otherwise judge the face, age, hair and build only/, 'someone the story undressed is judged on being undressed, not on the clothes of her card (2026-12-02: drawn in her gown, shown)');
  assert.match(pic, /gate\(empty, x\.data, x\.mime, x\.multi && multiRefs \? multiRefs\.moment : seenAs, x\.multi && multiRefs \? multiRefs\.looks : looksNow, "",/);
  assert.match(pic, /never a pin-up, glamour or sexual pose, nothing touched or offered\./, 'Venice is told the pose the gate will pass');
  assert.match(pic, /const BY_MAJORITY = \["no_sex_act", "heroine_pov", "people_match"\];/, 'a sexual act, or the heroine in the frame, is never one model\'s word, either way (13:42: Haiku alone refused a right picture twice)');
  assert.match(pic, /for \(const f of split\) if \(third \? third\.includes\(f\) : f !== "heroine_pov"\) found\.add\(f\);/);
  assert.match(pic, /const GATE_WAIT_MS = 12_000;/);
  assert.match(pic, /\?\? \["unchecked"\]\)/, 'a Venice picture nobody could look at is still not shown');
});
