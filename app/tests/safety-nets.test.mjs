import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-25: "do the first five" from reports/Visual novel engines lessons.md: the engines' safety nets.
const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
const imagine = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
const timeline = player.slice(player.indexOf('const runTimeline = async'), player.indexOf('// ---------- story flow'));

test('1. Recent lines are kept after a reload, every line can be heard again, one at a time, the story paused', async () => {
  const { keepSaid, BACKLOG_MAX } = await import('../src/lib/state/backlog.ts');
  let l = [];
  for (let i = 0; i < BACKLOG_MAX + 30; i++) l = keepSaid(l, { who: 'Narrator', text: `line ${i}`, file: true });
  assert.equal(l.length, BACKLOG_MAX, 'the newest lines are kept, not the 40 shown before');
  assert.equal(keepSaid(l, { who: 'Narrator', text: l.at(-1).text }), l, 'never the same line twice in a row');
  assert.match(player, /saveBacklog\(book\.id, b\);/, 'kept on the phone, per book');
  assert.match(player, /backlog\.current = loadBacklog\(book\.id\);/, 'read back after a reload');
  assert.ok(!/backlog\.current\.slice\(-40\)/.test(player), 'the whole record is shown');
  assert.match(player, /onClick=\{\(\) => void hearAgain\(l, i\)\}/, 'a hear-again button on each voiced line');
  assert.match(player, /const again = hearing === i;\n    stopReplay\(\);/, 'one line at a time; tapped again, it stops');
  assert.match(player, /function closeMenu\(\) \{\n    stopReplay\(\);/, 'closing the menu stops it');
  assert.match(player, /function openMenu\(view: MenuView = "main"\) \{\n    pauseAll\(\);/, 'the story is paused under the menu');
  assert.match(player, /logLine\(sg\.name \?\? fallback, sg\.text, \{ character,/, "a character's line remembers whose voice it was");
  assert.match(imagine, /logLine\(pg\.who === NARRATOR \? "Narrator" : nameOf\(pg\.who\), pg\.text, \{ character: pg\.who \}\);/, 'in free play too');
  assert.match(player, /eraseProfile\(\);\n    eraseLines\(\);/, 'erase everything takes them too');
});

test('2. A held Skip passes only lines she has heard and stops at the first new one; held again, it passes those too', () => {
  assert.match(timeline, /if \(skipAllRef\.current && i >= quiet && b\.text && !skipNew\.current && !heard\.current\.has\(lineId\(b\.text\)\)\) \{\n\s+skipAllRef\.current = false;\n\s+skipNew\.current = true;/);
  assert.ok(timeline.indexOf('!heard.current.has(lineId(b.text))') < timeline.indexOf('if (skipAllRef.current || i < quiet)'), 'checked before the line is passed');
  assert.match(timeline, /logLine\(who \?\? "Narrator", b\.text!, book\.unvoiced \? undefined : "file"\); hear\(b\.text!\);/, 'a line is heard once it is shown');
  assert.match(timeline, /skipAllRef\.current = false;\n\s+skipNew\.current = false;/, 'each new stretch stops at new lines again');
  assert.match(player, /heard\.current = new Set\(beatsOf\(reached\)/, 'a save from before counts the scenes she reached as heard');
  assert.match(player, /if \(!holdFired\.current\) skipRef\.current\?\.\(\);/, 'a tap still skips any line: Skip never traps her');
});

test('3. Her save opens in the right place after an update', async () => {
  const { resumeAt, newProfile } = await import('../src/lib/state/profile.ts');
  const book = { id: 'coraline', start: 'a', scenes: { a: {}, b: {}, c: {} }, renamed: { old: 'mid', mid: 'c' } };
  const p = (x) => ({ ...newProfile(), ...x });
  assert.equal(resumeAt(p({ places: { coraline: 'b' } }), book), 'b');
  assert.equal(resumeAt(p({ places: { coraline: 'old' } }), book), 'c', 'a renamed scene, even renamed twice');
  assert.equal(resumeAt(p({ places: { coraline: 'gone' }, visitedBy: { coraline: ['a', 'b', 'gone'] } }), book), 'b', 'a scene gone: the latest she reached that is still there');
  assert.equal(resumeAt(p({ position: { book: 'coraline', scene: 'b' } }), book), 'b', 'the oldest save shape');
  assert.equal(resumeAt(p({}), book), 'a');
  assert.match(player, /else setSceneId\(resumeAt\(p, book\)\);/);
  assert.match(player, /return resumeAt\(loaded, book\);/, 'a save fetched by its code too');
  assert.ok(readFileSync(new URL('../scripts/check-saves.mjs', import.meta.url), 'utf8').includes('prefix: "playlog/"'), 'the deploy check reads the scenes her save can hold');
});

test('4. Nothing stops the story: every wait has a way out', () => {
  for (const l of timeline.split('\n').filter((x) => /\bawait /.test(x)))
    assert.ok(/Promise\.race|waitUnpaused\(\)|await sleep\(|await say\(/.test(l), `a wait with no deadline: ${l.trim()}`);
  assert.match(player, /const showTimer = setTimeout\(show, 2500\);/, 'a slow voice never hides the words');
  assert.match(player, /entry\.ready = Promise\.race\(\[audioUrl\(url\)[^\n]+sleep\(8000\)\]\)/, 'nor holds the line back');
  assert.match(player, /unwatch = watchPlayback\(a, \(\) => pausedRef\.current, silent\);/, 'a voice that stalls gives way to reading');
  assert.match(player, /if \(mixer\.current && mixer\.current\.state !== "running" && mixer\.current\.state !== "closed"\) void mixer\.current\.resume\(\)/, 'back from a locked screen, the voices are woken on every phone');
  assert.match(player, /if \(phase !== "end"\) \{ if \(document\.visibilityState === "hidden" && !pausedRef\.current\) openMenu\(\); return; \}/, 'hidden, the story waits');
});

test('5. A picture that cannot be made shows the place as it stands, said plainly', () => {
  assert.match(imagine, /const spare = async \(t: number\) =>/);
  assert.match(imagine, /\$\{CLIP_BASE\}\/\$\{book\.id\}\/plates\/\$\{at\.current\}\.jpg/, 'the empty place, seen through her eyes');
  assert.match(imagine, /if \(!shown && p\?\.still\) \{ showStill\(p\.still\); shown = true; \}/, 'else the place\'s own still');
  assert.match(imagine, /if \(!res\.ok\) \{ if \(t === token\.current\) await spare\(t\); return; \}/, 'when the service fails');
  assert.match(imagine, /\} catch \{\n\s+if \(t === token\.current\) await spare\(t\);/, 'or never answers');
  assert.ok(imagine.indexOf('res.status === 429') < imagine.indexOf('await spare(t); return;'), 'a cap or a refusal is said as before, not covered over');
  const sp = imagine.slice(imagine.indexOf('const spare = async'), imagine.indexOf('const draw = async'));
  assert.ok(!/pictures: 1/.test(sp), 'not counted as one of her pictures');
});
