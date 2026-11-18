import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onlyPadded, flaw } from '../src/lib/server/mp3.ts';

// Owner, 2026-11-18: "The Ai generated reply seems to be said by different person voice". Takes padded with silence
// were thrown away, five in a row, and the line went to the backup provider: another person's voice.
test('a take with every word and dead air after it is kept (trimmed), not thrown away', () => {
  const padded = { seconds: 8, speaking: 3.2, hole: 0.4, tail: 3.5 };
  assert.ok(flaw(padded, 12), 'the old rule threw it away');
  assert.equal(onlyPadded(padded, 12), true);
});
test('a take that lost its words still fails, even when its fault is quiet at the end', () => {
  assert.equal(onlyPadded({ seconds: 8, speaking: 1.2, hole: 0.4, tail: 4 }, 12), false, 'too little voice for 12 words');
  assert.equal(onlyPadded({ seconds: 9, speaking: 3.5, hole: 4.2, tail: 2 }, 12), false, 'a hole mid-line');
});
test('the backup voice is never kept on the phone, and old saved takes are dropped', () => {
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /res\.headers\.get\("X-Voice"\) === "backup"/);
  assert.match(player, /!\(b as Blob & \{ backup\?: boolean \}\)\.backup \? b : null/);
  const preload = readFileSync(new URL('../src/lib/story/preload.ts', import.meta.url), 'utf8');
  assert.match(preload, /const VOICE_VERSION = "2"/);
});

// Owner, 2026-11-18: "make more epic music or fast pace music to trigger enxiety ... all scene that require player fast reaction".
test('games against the clock cut to the danger track and back', () => {
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  assert.match(player, /if \(timed \|\| b\.gesture\.kind === "duel"\) setDanger\(true\);/);
  assert.match(player, /setGesture\(null\);\s*setDanger\(false\);/);
  assert.match(player, /const dangerNow = danger \|\| \(phase === "talk" && !!scene\.conversation\?\.timeout\);/);
  assert.match(player, /const wantedTrack = dangerNow \? DANGER :/);
});

// Owner, 2026-11-18: "a slow loading bar animated to show that the npc is loading his spoken words".
test('a slow bar while a character thinks, while their voice is on its way, and while a stretch is written', () => {
  const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');
  const imagine = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  assert.equal((player.match(/className="waitbar"/g) ?? []).length, 2, 'thinking, and about to speak');
  assert.match(player, /is about to speak/);
  assert.match(player, /void Promise\.race\(\[v\.started, v\.ended\]\)\.then\(\(\) => \{ heard = true; setVoiceWait/);
  assert.match(imagine, /className="waitbar"/);
  assert.match(css, /animation: waitfill 30s/);
});
