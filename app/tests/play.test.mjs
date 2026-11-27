import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judgeAnswer, judgeMessages, memoryLines, repeats, sameLine, settle, NONE } from '../src/lib/story/ending.ts';
import { recallLine } from '../src/lib/state/profile.ts';
import { added, against, rolled, PRICE } from '../src/lib/server/budget.ts';

// The spell-breakers found by playing the game as a player (owner, 2026-11-15; audit/playthrough-2026-11-15.md, A).
const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const sandman = JSON.parse(src('content/books/sandman/book.json')).scenes;

test('A1: the cap counts only what the game itself makes, never the key\'s whole meter', () => {
  const budget = src('lib/server/budget.ts');
  assert.doesNotMatch(budget, /billing\/usage|total_usage/, 'the gateway meter counts production rendering on the same key: 36 yuan of clips switched her free play off');
  let l = rolled(null, '2026-11-15');
  assert.deepEqual(against(l, 20, 250), { day: 0, month: 0, capDay: 20, capMonth: 250, over: false });
  for (let i = 0; i < 10; i++) l = added(l, '2026-11-15', PRICE.beat);
  assert.equal(Math.round(l.daySpent * 100), Math.round(PRICE.beat * 1000));
  assert.equal(against(l, 20, 250).over, false, 'ten beats are nowhere near the cap');
  assert.equal(against(added(l, '2026-11-15', 20), 20, 250).over, true);
  const next = added(l, '2026-11-16', PRICE.picture);
  assert.equal(next.daySpent, PRICE.picture, 'a new day starts its count again');
  assert.ok(next.monthSpent > l.daySpent, 'the month keeps counting');
  assert.equal(rolled(l, '2026-12-01').monthSpent, 0, 'a new month starts again');
  assert.equal(rolled({ day: '2026-11-15', dayStart: 354.7 }, '2026-11-15').daySpent, 0, 'the old meter ledger is not misread as spending');
  assert.match(src('app/api/imagine/route.ts'), /charge\("beat"\)/);
  assert.match(src('app/api/picture/route.ts'), /after\(\(\) => countPicture\(\)\);/); // counted when shown (owner, 2026-11-27: 125 a day)
});

test('A2: a talk never records a choice she did not make', () => {
  // The playthrough: she typed a goodbye; the writer heard a promise.
  assert.deepEqual(settle('1.3.PROMISE', '1.3.W', false), { decision: null, ask: true }, 'two different endings heard: she is asked');
  assert.deepEqual(settle('1.2.C', NONE, false), { decision: null, ask: false }, 'the writer ended it, her line did not: the talk goes on');
  assert.deepEqual(settle('1.3.W', '1.3.W', false), { decision: '1.3.W', ask: false }, 'both readings agree: her words decide');
  assert.deepEqual(settle(null, '1.3.W', false), { decision: '1.3.W', ask: false }, 'only the narrow reading heard her ending: her words decide (2026-11-23)');
  assert.deepEqual(settle(null, NONE, false), { decision: null, ask: false }, 'a question mid-talk: the talk simply goes on');
  assert.deepEqual(settle('1.3.W', null, false), { decision: '1.3.W', ask: false }, 'no second reading to be had: the writer stands, as before');
  const route = src('app/api/dialogue/route.ts');
  assert.match(route, /settle\(parsed\.decision, read, mustDecide\)/);
  assert.doesNotMatch(route, /MUST set decision to the exit closest/, 'the writer is no longer told to pick the nearest ending for her');
  assert.match(route, /Never choose an exit for her that her own words did not choose/);
  // The reading itself: endings with a line that would do each, what was said to her, her line; any answer shape.
  const m = judgeMessages({ name: 'Aurie', exits: sandman['1.3'].conversation.exits, examples: { '1.3.W': 'Say nothing more, and leave her dream.' }, said: 'Will you stay?', line: 'Sleep well, Unity.' });
  assert.match(m[0].content, /1\.3\.PROMISE/);
  assert.match(m[0].content, /a promise is a promise only if she promises/);
  assert.match(m[1].content, /Will you stay\?[\s\S]*Sleep well, Unity\./);
  const ids = ['1.3.W', '1.3.PROMISE'];
  assert.equal(judgeAnswer('{"why": "a goodbye", "exit": "1.3.W"}', ids), '1.3.W');
  assert.equal(judgeAnswer('```json\n{"why":"a question","exit":"none"}\n``` done', ids), NONE);
  assert.equal(judgeAnswer('{"why": "x", "exit": "9.9.Z"}', ids), null, 'an ending that is not in the scene is no answer');
  assert.equal(judgeAnswer('', ids), null);
});

test('A6: every talk has a way out at its last exchange', () => {
  assert.deepEqual(settle(null, NONE, true), { decision: null, ask: true }, 'nothing plain said at the end: she is asked how she leaves');
  assert.deepEqual(settle('2.2.GO', NONE, true), { decision: null, ask: true }, 'a question at the end is not recorded as leaving');
  assert.deepEqual(settle(null, '2.2.THANK', true), { decision: '2.2.THANK', ask: false }, 'at the end too, when only the narrow reading heard her ending, her words decide (2026-11-23)');
  assert.deepEqual(settle('2.2.THANK', '2.2.THANK', true), { decision: '2.2.THANK', ask: false });
  assert.deepEqual(settle(null, null, true), { decision: null, ask: true });
  for (const [id, s] of Object.entries(sandman)) if (s.conversation) assert.ok(s.conversation.maxTurns > 0, `${id}: the talk has a last exchange`);
  const player = src('components/Player.tsx');
  assert.match(player, /setAsked\(!c && !!reply\.ask\)/);
  assert.match(player, /asked && options\.length > 0/);
  assert.match(player, /onClick=\{\(\) => send\(c\.text, c\.id\)\}/, 'a tapped ending goes to the character as her decision');
  // "I am hope" never won the Oldest Game: its pattern held a backspace character instead of a word edge.
  for (const b of ['sandman', 'neverwhere', 'coraline']) for (const [id, s] of Object.entries(JSON.parse(src(`content/books/${b}/book.json`)).scenes)) {
    for (const t of s.conversation?.triggers ?? []) assert.doesNotMatch(t.player + (t.afterCharacter ?? ''), /[\x00-\x1f]/, `${b} ${id}: a trigger pattern holds a control character`);
  }
  assert.match(src('app/api/dialogue/route.ts'), /const readable = Object\.fromEntries\(Object\.entries\(exits\)\.filter\(\(\[id\]\) => !tied\(id\)\)\)/, 'an ending tied to a moment is not offered to the reading before that moment');
  const win = sandman['2.7'].conversation.triggers.find((t) => t.exit === '2.7.WIN');
  assert.match('I am hope.', new RegExp(win.player, 'i'));
  assert.match('Hiss, and I am anti-life, the end of all things.', new RegExp(win.afterCharacter, 'i'));
  assert.match(readFileSync(new URL('../scripts/check-story.mjs', import.meta.url), 'utf8'), /control character/);
});

test('A3, A4: a gesture says what her hand must do, and its clock waits for her hand', () => {
  const pads = src('components/Gestures.tsx');
  assert.match(pads, /Press and hold the ring/);
  assert.match(pads, /Tap fast: it will not stay still/);
  for (const pad of ['TapPad', 'HoldPad', 'SwipePad']) assert.match(pads, new RegExp(`export function ${pad}\\([^)]*onStart`), `${pad} tells the player when her hand first lands`);
  const player = src('components/Player.tsx');
  assert.match(player, /const byHand = clock && \["hold", "tap", "swipe"\]\.includes\(b\.gesture\.kind\)/);
  assert.match(player, /firstEver \? \[\] : \[pausableSleep\(GESTURE_GRACE_MS/, 'the first gesture of each kind she ever meets waits for her however long she takes');
  assert.match(player, /armed\.then\(\(\) => \{[^}]*pausableSleep\(b\.gesture!\.within!/, 'the time allowed is counted from then');
  assert.match(player, /within=\{gesture\.fail && gestureArmed \? gesture\.within : undefined\}/, 'the thinning line is shown only once the clock runs');
});

test('A5: an old answer is not given again in a later scene', () => {
  const porch = ["Plain, then. Go into that house with me and be gentle with Rachel. She's been breathing your sand for years, and she can't stop. Pr"];
  assert.equal(repeats("Plain, then. Go into that house with me and be gentle with her. She's been breathing your sand for years, love.", porch), true, 'the playthrough: said again at the bedside');
  assert.equal(repeats("Same as under that porch, love. Give her one good dream, a gentle end.", porch), false, 'remembering it and answering anew is right');
  assert.equal(repeats('Be gentle with her.', porch), false, 'a few shared words are not a repeat');
  assert.equal(repeats('Anything at all.', []), false);
  const route = src('app/api/dialogue/route.ts');
  assert.match(route, /repeats\(parsed\.dialogue, before\)/);
  assert.match(route, /what you answered then was true THEN\. NOW is the scene described above/);
  // What the writer cannot see, it cannot say again: where she repeats herself, the old answer is not in its memory.
  assert.equal(sameLine('Tell me plainly what you want of me.', 'tell me, plainly, what you want of me'), true);
  assert.equal(sameLine('Tell me plainly what you want of me.', 'Tell me plainly what you want of me, Johanna.'), true, 'nearly the same words');
  assert.equal(sameLine('Tell me plainly what you want of me.', 'What did she love, when she was well?'), false);
  assert.equal(sameLine('Why?', 'Why not?'), false, 'short lines must match exactly');
  const own = [
    { at: 'under a porch', her: 'Tell me plainly what you want of me.', then: `Johanna answered: ${porch[0]}` },
    { at: 'under a porch', her: 'Rachel is not your concern.', then: 'Johanna answered: Mine to recall, is it?' },
  ];
  const told = memoryLines(own, 'Tell me plainly what you want of me.', recallLine);
  assert.doesNotMatch(told[0], /Go into that house/, 'the answer she already had to this very line is withheld');
  assert.match(told[0], /She is saying it again NOW/);
  assert.match(told[1], /Mine to recall, is it\?/, 'every other memory keeps its answer: the person still remembers her');
  assert.deepEqual(memoryLines(own, 'Who is Rachel to you?', recallLine), own.map(recallLine), 'a new line changes nothing');
  assert.doesNotMatch(memoryLines(own, 'Who is Rachel to you?', recallLine, true).join(' '), /answered/, 'a second writing sees none of the old answers');
  assert.match(route, /bare: true/, 'the second writing is made from instructions without the old answers');
  assert.match(route, /memoryLines\(ownMemories\(body, charKey, scene\), body\.mode === "talk" \? body\.playerLine : undefined, recallLine, args\.bare\)/);
});

test('section B: the phone screen (playthrough points 8 to 12 and 16)', () => {
  const player = src('components/Player.tsx'), css = src('app/globals.css');
  // 8: ideas in two columns on a phone held sideways
  assert.match(css, /@media \(max-height: 520px\) and \(min-width: 640px\) \{\s*\.talk \.options \{ grid-template-columns: 1fr 1fr;/);
  // 9: the three offers wrap into view, and an action shows in italics without its asterisks
  assert.match(css, /\.offers \{ flex-wrap: wrap; overflow: visible;/);
  assert.match(player, /<button onClick=\{\(\) => send\(o\)\} disabled=\{busy\}>\{acted\(o\)\}<\/button>/);
  assert.match(player, /text\.split\(\/\\\*\(\[\^\*\]\+\)\\\*\/\)/);
  // 10: her own line steps back once the answer is up; a notice is never behind the box she types in
  assert.match(css, /\.transcript \.player:has\(~ \.character\) \{ display: none; \}/);
  assert.match(css, /\.toast\.up \{ bottom: auto;/);
  // 11: no notice about the phone over a scene's lines; a payoff names her choice, not a scene's working title
  assert.doesNotMatch(player, /softNote\("The whole book is on this phone now/);
  assert.match(player, /heldNote\.current = "The whole book is on this phone now/);
  assert.doesNotMatch(player, /Because of what you chose at/);
  // 16: after a dead end, the scene's lead-in is not played again line by line
  assert.match(player, /const tail = retried\.current === id \? RETRY_TAIL : 0;/);
  assert.match(player, /if \(skipAllRef\.current \|\| i < quiet\) \{/);
  // "Previously" speaks of this book only
  assert.match(player, /\(s\.recap \?\? s\.title\) === j\.recap; \}\)\.slice\(-3\)/);
});

test('a reply that cannot be read never reaches her as "…"', () => {
  const route = src('app/api/dialogue/route.ts');
  assert.match(route, /if \(!d \|\| d === "…"\) throw new SyntaxError\("the reply could not be read"\)/, 'it counts as that writer failing, so the next one answers');
  assert.match(route, /!\(e instanceof SyntaxError\)\) reportModel\(model, false, e\)/, 'and one unreadable reply does not bench the writer');
  assert.match(route, /draft: process\.env\.NODE_ENV !== "production" \?/, 'the stand-in draft is the owner\'s computer only');
});

test('every writer the game can fall back on exists at the gateway (checked 2026-11-15)', () => {
  const gateway = src('lib/server/gateway.ts');
  const gone = ['gemini-3-flash"', 'gemini-3-flash,', 'gpt-5.4-mini'];
  // A stale setting on the site cannot leave the characters without a backup: the tested pair always follows it.
  assert.ok(gateway.includes('dialogueFallbacks: [...new Set([...(process.env.MODEL_DIALOGUE_FALLBACK ?? "").split(","), "gpt-4.1", "gemini-3.8-flash"]'), 'the tested backups follow whatever MODEL_DIALOGUE_FALLBACK names');
  for (const line of gateway.split('\n').filter((l) => /^\s+\w+: /.test(l))) for (const g of gone) assert.ok(!line.includes(g), `a model that has left the gateway is still named: ${line.trim().slice(0, 90)}`);
});
