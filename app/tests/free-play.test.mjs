import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

// Owner, 2026-11-18: chose "Truly free play": "the AI writes the next scene and follows you anywhere".
const book = JSON.parse(readFileSync(new URL('../src/content/books/coraline/book.json', import.meta.url), 'utf8'));
const cards = JSON.parse(readFileSync(new URL('../src/content/characters/coraline.json', import.meta.url), 'utf8'));
const S = book.scenes;

test('her world has places, each with its picture and only people who have a card', () => {
  const places = Object.entries(book.places ?? {});
  assert.ok(places.length >= 12);
  for (const [k, p] of places) {
    assert.ok(p.name && p.describe && p.still, k);
    for (const w of p.people) assert.ok(cards[w], `${k}: ${w}`);
    const still = new URL(`../public/clips/coraline/stills/${p.still}.jpg`, import.meta.url);
    if (existsSync(new URL('../public/clips/coraline/', import.meta.url))) assert.ok(existsSync(still), `${k}: ${p.still}`);
  }
});

test('the open stretches roam, run long, and always let her leave', () => {
  const open = Object.values(S).filter((s) => s.imagine?.roam?.length);
  assert.deepEqual(open.map((s) => s.id).sort(), ['1.1', '1.2', '2.1', '2.32', '3.1', '3.5', '3.6']); // Part Two adds three
  for (const s of open) {
    assert.ok(s.imagine.maxBeats >= 10, `${s.id} runs long`);
    assert.equal(s.imagine.open, true, `${s.id} is open (module 1): no beat limit`);
    for (const k of s.imagine.roam) assert.ok(book.places[k], `${s.id}: ${k}`);
  }
  // Chapter 1 does not let her into places the story introduces later (fresh reader, 2026-11-18).
  for (const k of ['actresses-flat', 'drawing-room', 'top-steps']) assert.ok(!S['1.1'].imagine.roam.includes(k), k);
});

test('a move tag belongs to one scene only (a tag is remembered for the whole book)', () => {
  const seen = new Map();
  for (const s of Object.values(S)) for (const tag of Object.keys(s.imagine?.moves ?? {})) { assert.ok(!seen.has(tag), `${tag}: ${seen.get(tag)} and ${s.id}`); seen.set(tag, s.id); }
});

test('the phone says where she is, the route can move her, and the picture follows', () => {
  const imagine = readFileSync(new URL('../src/components/Imagine.tsx', import.meta.url), 'utf8');
  const route = readFileSync(new URL('../src/app/api/imagine/route.ts', import.meta.url), 'utf8');
  assert.match(imagine, /at: at\.current \?\? undefined/);
  assert.match(imagine, /if \(l\.head\.place && l\.head\.still\) \{ at\.current = l\.head\.place; setPlace\(l\.head\.place\); showStill\(l\.head\.still\)/);
  assert.match(route, /SHE MAY GO ANYWHERE SHE LIKES/);
  assert.match(route, /moved = typeof j\.place === "string" && roam\.includes\(j\.place\)/);
});
