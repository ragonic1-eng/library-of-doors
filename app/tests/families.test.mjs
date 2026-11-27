import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Owner, 2026-11-27: "prevent it from happening." The bug register (audit/bug-register.json) grouped 200 bugs into
// families; a family that keeps coming back gets one guard here that holds EVERY call, not only the one last fixed.
const SRC = fileURLToPath(new URL('../src', import.meta.url));
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) files.push(p); } })(SRC);
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the thinking family (5 of 5 came back): every short AI call switches thinking off', () => {
  // A thinking model spends a small token budget before answering, and the answer comes back empty or cut off.
  const misses = [];
  // understand.ts asks every model through first(), which switches thinking off for all of them
  assert.match(read('src/lib/server/understand.ts'), /\{ model, \.\.\.noThinking\(model\), \.\.\.body\(model\) \}/);
  for (const f of files) {
    if (f.endsWith('understand.ts')) continue;
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/max_tokens:\s*(\d[\d_]*)/g)) {
      const n = Number(m[1].replace(/_/g, ''));
      if (n > 1500 || n <= 20) continue; // the long readings think on purpose; a one-word warm-up ping needs no answer
      const around = s.slice(Math.max(0, m.index - 500), m.index + 300);
      if (!/noThinking|reasoning_effort|thinking:|enable_thinking/.test(around)) misses.push(`${f.slice(SRC.length + 1)} line ${s.slice(0, m.index).split('\n').length}`);
    }
  }
  assert.deepEqual(misses, [], `short calls that may think first: ${misses.join(', ')}`);
});

test('the refusal family (8 entries): no free-text answer is kept when a model declines', () => {
  // A refusal was kept as the story's record (2026-11-27); answers read as JSON fail to parse and go to the next model.
  const mind = read('src/lib/server/understand.ts');
  assert.match(mind, /if \(REFUSAL\.test\(t\)\) \{ console\.error\("understand: a keeper refused the record; the next is asked"\); return null; \}/, 'the record');
  assert.match(mind, /const note = found && !REFUSAL\.test\(found\) \? found : null;/, 'the web look-up');
});

test('the deploy family: a deploy never goes on past a failing test', () => {
  // 2026-11-27 19:41: three tests failed and the deploy went on. The project's own deploy script runs the checks first.
  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.scripts.deploy, /check-story\.mjs && .*check-models\.mjs && vercel deploy/);
});

test('the blind-check family: the model check looks Venice models up on Venice, so it can pass and be trusted', () => {
  // Since 2026-11-24 it looked for Venice's models on the gateway, failed every deploy, and was ignored.
  const s = read('scripts/check-models.mjs');
  assert.match(s, /const VENICE_LINES = new Set\(\["MODEL_IMAGE_UNCENSORED", "MODEL_IMAGE_UNCENSORED_NEW", "MODEL_IMAGE_MULTI"\]\);/);
  assert.match(s, /fetch\(`https:\/\/api\.venice\.ai\/api\/v1\/models\?type=\$\{type\}`/);
});
