#!/usr/bin/env node
// What the heroine wears in each scene, for the pictures made while she plays (api/picture).
// Owner, 2026-11-22: "Fix her clithed": a live picture in the hall at night drew her in the blue raincoat, though the
// story has her in a dressing gown there (the route named one outfit for every scene).
//   node scripts/wardrobe.mjs        (from the app folder; run again whenever scripts/coraline-shots.mjs changes a look)
// One source: the cast record (production/coraline-cast.json, written by scripts/coraline-shots.mjs). This copies her
// looks, scene by scene, to src/content/wardrobe.json, which the route reads. tests/wardrobe.test.mjs fails when the
// two differ.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
// A closing note in brackets is for the people who make the stills ("the star sweater does not appear until Part
// Two"): an image model would draw what it names, so it is left out.
export const wardrobeOf = (cast) => (cast.characters?.aurie?.looks ?? []).map(({ from, to, look }) => ({ from, to, look: look.replace(/\s*\([^()]*\)\s*$/, "") }));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = { coraline: wardrobeOf(JSON.parse(readFileSync(join(APP, "..", "production", "coraline-cast.json"), "utf8"))) };
  writeFileSync(join(APP, "src", "content", "wardrobe.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(`wardrobe: ${out.coraline.length} looks for coraline`);
}
