import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 2026-11-27: her parlour line came back "dialogue unavailable" two times in three on the live game. Every talk writer
// had 15 s for its WHOLE reply, and thought first: Haiku began at 11.8 s and was cut off with 1,178 characters written;
// GLM and Qwen never began. Measured after the fix: eleven in twelve answered, most in 6 to 8 s with the voice.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('a talk writer has its time to begin, then time to finish, and does not think first', () => {
  const gw = read('src/lib/server/gateway.ts'), dialogue = read('src/app/api/dialogue/route.ts');
  assert.match(gw, /export async function gatewayStream\(path: string, body: Record<string, unknown>, timeoutMs: number, onText: \(soFar: string\) => void, finishMs = 20_000\)/);
  assert.match(gw, /if \(!begun\) \{ begun = true; clearTimeout\(timer\); timer = setTimeout\(\(\) => ctrl\.abort\(\), finishMs\); \}/, 'a reply in progress is not cut off');
  assert.match(dialogue, /\.\.\.temperatureFor\(model, 0\.9\),[\s\S]{0,300}\.\.\.noThinking\(model\),\n\s*max_tokens: 2000,/, 'no hidden thinking before the reply');
});

test('publishing the sheets again never undoes the researched look words', () => {
  const pub = read('scripts/publish-sheets.mjs');
  assert.match(pub, /const own = bible\.slice\(at\)\.split\(\/\\r\?\\n### \/\)\[0\];/, 'a section is read alone (Matthew got Orphea\'s words)');
  assert.match(pub, /looks\[book\] = \{ \.\.\.\(kept\[book\] \?\? \{\}\) \};/);
  assert.match(pub, /if \(look && !looks\[book\]\[key\]\) looks\[book\]\[key\] = look;/);
});
