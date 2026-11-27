import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// Owner, 2026-11-23, Miss Forcible bared in the garden: "Fix this!!! The picture could not come???". Google's image
// models refuse such a moment outright (IMAGE_SAFETY, PROHIBITED_CONTENT); the second refused what the first did, and
// after 75 s she read "The picture would not come". Qwen on the same key refused it too, or drew her dressed.
test('a picture the service refuses is said so at once, and why', () => {
  const route = read('src/app/api/picture/route.ts');
  assert.match(route, /if \(\/IMAGE_SAFETY\|PROHIBITED_CONTENT\|prompt_blocked\/i\.test\(why\)\) \{ refused = true; break; \}/, 'no second Google model for a refused moment');
  assert.match(route, /if \(!kept && refused && !tried\) return NextResponse\.json\(\{ error: "refused" \}, \{ status: 422 \}\);/, 'a refusal only when Venice did not draw it (2026-11-27: drawings that failed the check were called "will not draw")');
  assert.match(read('src/components/Imagine.tsx'), /if \(res\.status === 422\) \{ if \(t === token\.current\) softNote\("The picture service will not draw this moment\. The story carries on\.", 7000\); return; \}/);
  assert.match(read('src/components/Player.tsx'), /if \(res\.status === 422\) \{ if \(!auto && token === runRef\.current\) softNote\("The picture service will not draw this moment\. The talk carries on\.", 7000\); return; \}/, 'a talk picture asked for is told; one that came by itself stays quiet');
});
