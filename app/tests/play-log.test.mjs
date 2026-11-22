import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-22: "I want to keep my chat if not I can't trouble shoot the game. The game is suppose to process and
// understand accumulated input from user to steer the story of caroline." That day nothing she had typed could be read
// back: the server logged none of it and her phone had no cloud save.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const player = read('src/components/Player.tsx');
const panel = read('src/components/Imagine.tsx');
const keep = read('src/lib/state/playlog.ts');
const route = read('src/app/api/playlog/route.ts');
const writer = read('src/app/api/imagine/route.ts');

test('every line shown or typed is kept, with its scene and who said it', () => {
  assert.ok(player.includes('keepLine(book.id, sceneId, who, text);'), 'the journal of lines shown');
  assert.ok(player.includes('keepLine(book.id, sc0.id, "You", `(choice ${choice.id}) ${said}`);'), 'a choice taken');
  assert.ok(player.includes('keepLine(book.id, sceneId, "(game)", `note on screen: ${text}`);'), 'a note she was shown (a voice or picture that did not come)');
});

test('what the game made of each beat is kept beside the words', () => {
  assert.match(panel, /keepLine\(book\.id, scene\.id, "\(game\)", `beat \$\{told\.current\}/);
  assert.ok(panel.includes('understood so far: ${mind.memo}'), 'the running record: what it has understood of her play');
  assert.ok(panel.includes('`no beat could be written for: '), 'and a beat that could not be written');
  assert.ok(panel.includes('`picture drawn for: '));
});

test('keeping never gets in the way of the story', () => {
  assert.match(keep, /if \(queue\.length > MOST\) queue\.splice\(0, queue\.length - MOST\);/, 'the oldest go when too many wait');
  assert.match(keep, /\.catch\(\(\) => \{ queue\.unshift\(\.\.\.batch\); \}\)/, 'a batch that cannot be sent waits for the next line');
  assert.match(keep, /navigator\.sendBeacon\?\.\("\/api\/playlog"/, 'the last lines leave with her');
  assert.doesNotMatch(keep, /await /, 'nothing in the game waits on it');
});

test('the store cannot be listed or guessed without the key, and names no one', () => {
  assert.match(route, /addRandomSuffix: true/);
  assert.match(route, /const ID = \/\^\[a-z0-9\]\{8,20\}\$\/;/);
  assert.match(route, /\.slice\(0, 80\)/, 'a batch is bounded');
  assert.doesNotMatch(route, /syncCode|name:/, 'no save code and no name goes with it');
  assert.match(read('scripts/play-log.mjs'), /list\(\{ prefix: `playlog\//);
});

test('her play so far steers what happens next', () => {
  assert.equal(writer.split('HER STORY SO FAR STEERS').length - 1, 2, 'in both kinds of stretch');
  assert.match(writer, /what happens now follows from everything she has done in this stretch taken together/);
});
