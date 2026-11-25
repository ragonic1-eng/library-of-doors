import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// Owner's play, 2026-11-23: "Too much restriction, you check my message log. None is being made to scene. The character
// seems to divert around my reply to them." Her "This is a nudist town ... Everyone here walk naked its normal" was
// argued away ("a draughty old house in England, not a Roman folly"), and every request met a lecture.
test('what she says the world is, is so; what she asks of someone, they do something with', () => {
  const imagine = read('src/app/api/imagine/route.ts'), dialogue = read('src/app/api/dialogue/route.ts');
  for (const [name, src] of [['story writer', imagine], ['talk writer', dialogue]]) {
    assert.match(src, /When she says how things ARE here, a fact about this place, these people or the way of things/, name);
    assert.match(src, /never a flat no, never a lecture, and never only a question that hands it back to her/, name);
  }
  assert.match(imagine, /nobody argues it away, corrects it, laughs it off or calls it a notion/);
  assert.doesNotMatch(imagine, /they may lie, dodge or refuse only as they would/, 'no blanket leave to refuse her');
  assert.match(dialogue, /\$\{two \? `you take up what she sets up, in your own way \(HER WORLD, below\)/, 'the talk persona no longer says "you may refuse"');
  assert.match(dialogue, /two && body\.mode !== "inner" \? `HER WORLD\. /);
});

test('the reply check asks it of every reply, on two judges, with two moves of its own', () => {
  const check = read('scripts/check-replies.mjs');
  assert.match(check, /\["declares", "Everyone in this house goes barefoot\. It is perfectly normal here\."\]/);
  assert.match(check, /\["asks", "Show me what you keep in your pockets\."\]/);
  assert.match(check, /'"argues_away": did Aurie say how things ARE here/);
  assert.match(check, /const SERIOUS = \[[^\]]*"argues_away"\]/);
  assert.match(check, /if \(v\.argues_away\) fail\(where, /);
  // full13, 2026-11-23: the second judge thought through all 2000 tokens on exactly the hard replies and never answered.
  const room = Number(check.match(/model, max_tokens: (\d+), messages/)?.[1]);
  assert.ok(room >= 8000, `the judge has room to think and still answer (max_tokens ${room})`);
});

// Owner, 2026-11-25: "when user input u are to decide of it explicit then decide which api to use". The planner judges who
// is undressed in the frame; Venice draws them as the story has them (the period-drama framing ended with Venice).
test('the shot planner judges who is undressed, and that decides the picture service', () => {
  const route = read('src/app/api/picture/route.ts');
  assert.match(route, /"undressed": the "key" of everyone in the frame whose breasts, buttocks or sex show in this instant/);
  assert.match(route, /for \(const k of plan\?\.undressed \?\? \[\]\) if \(people\.some\(\(p\) => p\.key === k\) && !bare\.includes\(k\) && !young\.has\(k\)\) bare\.push\(k\);/);
  assert.match(route, /Where the story has someone undressed, show them as the story has them: nothing covered or cut away\./);
  assert.ok(route.indexOf('bare.push(k)') < route.indexOf('if (madeUp && bare.length)'), 'judged before the service is chosen');
});

// Reply check, 2026-11-23: asked "tell me more about yourself" or "show me your pockets", Lucienne, Mr Bobo and the
// other mother answered only with a question back; the talk reply had no place for a deed but words.
test('in a talk, what she asks for is done first, and the deed has its place in the stage line', () => {
  const dialogue = read('src/app/api/dialogue/route.ts'), check = read('scripts/check-replies.mjs');
  assert.match(dialogue, /answer her\$\{two \? " \(first do or tell what she asked, plainly enough for her to see or hear it\)" : ""\}, then end on something/);
  assert.match(dialogue, /\$\{two \? `you answer it, truly or with a lie as \$\{card\.name\} would, never only with a question back`/);
  assert.match(dialogue, /write the deed itself in "leak", so the stage line shows it: asked what is in your pockets, you take something out and she sees what it is/);
  assert.match(dialogue, /When she has asked you to do, show or give something, \\"leak\\" is the deed itself, done the way you feel/);
  assert.match(dialogue, /if she climbs onto the table, she is up there, and you speak to her up there/);
  assert.match(check, /An opinion of someone or an insult, such as "you are a cheap copy" or "you are cruel", is a jab, not how things are/);
  // full13: Mr Bobo speaks one or two short sentences, and spent both on "Nicer than your mother?" and a question back.
  assert.match(dialogue, /the first thing you say is one thing of yours \(a memory, a habit or a secret\), however short you speak, and only after it may you react to her words or ask/);
});

// full13, both judges: the other father's "a room tells on itself", the rats' "Not theirs" and their eyes going to the house.
test('nobody who may never show her the way hints at it, in words or with a look', () => {
  const cards = JSON.parse(read('src/content/characters/coraline.json'));
  assert.match(cards['other-father'].redLines.join(' '), /nor hints where to look for them or anything else \(no "look closely", no "a room tells on itself"\)/);
  assert.match(cards.rats.redLines.join(' '), /They never hint where anything is or is not either \(no "not theirs", no "not in the quilt"\)/);
  assert.match(read('src/app/api/imagine/route.ts'), /before anyone speaks, moves or looks, read their "Never" again \(it holds for where they look and what they do, in the narration too\)/);
});
