import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-21: "When its open ended. The Ai user speak to. Must be able to remb the context and history of the
// user input. Must be able to comprehend what user is asking for and if unsure please allow internet research. The Ai
// must be able to understand user personality. Then reply accordingly."
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const mind = read('src/lib/server/understand.ts');
const imagine = read('src/app/api/imagine/route.ts'), dialogue = read('src/app/api/dialogue/route.ts');
const panel = read('src/components/Imagine.tsx'), replies = read('scripts/check-replies.mjs'), budget = read('src/lib/server/budget.ts');

test('she is understood: what she asks for, typing slips, other languages, and the person she asked answers', () => {
  for (const [name, src] of [['imagine', imagine], ['dialogue', dialogue]]) {
    assert.match(src, /WHAT SHE MEANS\. Before anything, work out exactly what/, name);
    assert.match(src, /a question put to a person is answered by that person, in their own way/, name);
    assert.match(src, /a wish about the telling itself/, name);
    assert.match(src, /If you still cannot tell what she means, (the person she spoke to asks her|ask her), in (their|your) own voice/, name);
    assert.match(src, /A wish (about herself )?she only says aloud \("I want to go home"\) is words, not a deed/, name);
  }
});

test('when unsure, the game looks it up on the web, with a backup, and costs nothing for plain lines', () => {
  assert.match(mind, /web_search_options/);
  assert.match(mind, /const SEARCH = list\(process\.env\.MODEL_SEARCH, "gpt-5\.4-nano,gpt-5\.4-mini,gpt-4o-mini"\)/);
  assert.match(mind, /en\.wikipedia\.org/, 'Wikipedia is the last resort');
  assert.match(mind, /familiar\(said, vocabOf\(book\.id, book\.sources\)\)/, 'a line in the game\'s own words is never read for a look-up');
  assert.match(mind, /"User-Agent": "LibraryOfDoors\/1\.0 \(story game\)"/, 'a plain name for the game, nothing of hers');
  assert.match(imagine, /: lookUp\(did, /);
  assert.match(dialogue, /live \? lookUp\(body\.playerLine!, /);
  assert.match(imagine, /lookupBlock\(/);
  assert.match(dialogue, /lookupBlock\(/);
  assert.match(budget, /lookup: 0\.1/, 'a look-up is counted against the cap');
});

test('a stretch remembers everything she did there, however long she stays', () => {
  assert.match(mind, /export const MEMO_NOTES = 14;/);
  assert.match(mind, /never the things to keep\. Keep above all: every name she gave or was told; every promise, bargain, dare or threat, by anyone, and to whom/);
  assert.match(imagine, /THE STRETCH SO FAR, IN SHORT/);
  assert.match(imagine, /foldMemo\(body\.memo \?\? "", /);
  assert.match(panel, /memo: \(steer \? memoWas\.current : memo\.current\) \|\| undefined/, 'a rewrite folds from the record before the beat it replaces');
  assert.match(panel, /if \(mind\?\.memo\) memo\.current = mind\.memo;/);
  // What each person remembers from earlier scenes: more of it than before.
  assert.match(imagine, /recallOf\(p, book\.id, key\)\.filter\(\(r\) => r\.id !== scene\.id\)\.slice\(-10\)/);
  assert.match(imagine, /\(p\.marks\?\.\[book\.id\] \?\? \[\]\)\.slice\(-16\)/);
  assert.match(dialogue, /\.slice\(-20\);\n\}/, 'a talk remembers the last twenty things she said where this person was');
  assert.match(replies, /if \(b\.mind\?\.memo\) memo = b\.mind\.memo;/, 'the long walk keeps the record as her phone does');
});

test('she is known as she plays, and the telling suits her', () => {
  assert.match(mind, /export async function portraitOf\(/);
  assert.match(mind, /only from these: \$\{people\.join\(", "\) \|\| "\(none yet\)"\}/, 'favourite people are real people of the story');
  assert.match(mind, /TELL IT HER WAY\. Give her more of what draws her/);
  assert.match(mind, /Never change anyone's voice, wants or "Never" to please her/);
  assert.match(imagine, /portraitBlock\(p\)/);
  assert.match(dialogue, /portraitBlock\(p\)/);
  assert.match(imagine, /portraitOf\(body\.profile, herLines\(/);
  assert.match(panel, /save\(mind\?\.portrait \? \{ \.\.\.played, playerModel: mind\.portrait \} : played\)/, 'her portrait is kept on her phone');
  assert.match(replies, /playerModel: \{ playStyle: /, 'the reply check plays with a portrait, so its rules are tried with one');
  assert.match(replies, /\["outside", /, 'the reply check names something from outside the story');
});

test('the slips of the 2026-11-21 reply check are guarded', () => {
  assert.match(imagine, /before anyone speaks, moves or looks, read their "Never" again \(it holds for where they look and what they do, in the narration too\)\$\{nevers \? ` \(\$\{nevers\}\)` : ""\}/, 'the Never of each who may speak is spelt out last');
  assert.match(imagine, /Nobody may describe her hands, feet, face, body or clothes/);
  assert.match(dialogue, /It is her deed: never speak of it as yours or anyone else's/);
  assert.match(imagine, /< 20\) && more\(i\)\)/, 'an empty beat goes to the backup writer; a short reply to a short line is right (2026-11-27)');
  assert.match(replies, /Words are not a deed: if she only spoke, asked or wished aloud/, 'the judge no longer reads a wish as a refused deed');
});

// Owner, 2026-11-27: "Is there a way to build skill for the game AI to read and understand what the user wants before
// replying and generating scenes?" — "build the reader".
test('her line is read for what she means before a beat, a talk or a picture is made', () => {
  const pic = read('src/app/api/picture/route.ts');
  assert.match(mind, /export async function readHer\(line: string, ctx: \{ name: string; people: string\[\]; last: string \}, budgetMs = 5_000\)/);
  assert.match(mind, /fastest\(adultFirst\(READER, t\), budgetMs,/, 'two quick readers race; an adult line goes to those that read it');
  assert.match(mind, /Take her at her word: "why not X\?", "will you X\?", "go on, X" and "I want to see X" ask for X itself/, '"why not go naked?" was read as "to tease"');
  assert.match(mind, /When she narrates what someone ELSE does/, 'her directing the scene is what she wants');
  assert.match(mind, /where it differs from her words, her words win/, 'a note, never an order');
  assert.match(imagine, /const \[heard, meant\] = await Promise\.all\(\[/, 'read beside the look-up, not after it');
  assert.match(imagine, /\+ meantBlock\(body\.profile\.name, meant\) \+ nudge \}/);
  assert.match(imagine, /if \(meant\) put\(\{ meant \}\);/);
  assert.match(dialogue, /\+ meantBlock\(body\.profile\.name, meant\) \+ worldNudge \+ adultNudge/);
  assert.match(panel, /if \(l\.meant\) meant\.current = l\.meant;/);
  assert.match(panel, /meant: \(line && meant\.current\) \|\| undefined,/, 'the picture she asks for carries the reading');
  assert.match(pic, /WHAT SHE MEANS, AS A QUICK READER READ IT \(her own words win where they differ\)/, 'the shot planner gets it too');
});
