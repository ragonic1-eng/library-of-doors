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
});

test('a picture of someone undressed is framed as a period drama would', () => {
  assert.match(read('src/app/api/picture/route.ts'), /where the story has someone undressing or bare, frame it as a period drama would: from the shoulders up/);
});
