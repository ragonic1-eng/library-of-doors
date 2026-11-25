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

// Sandman: her gown as Dream, in every scene (character-prompts.md 3.1; the owner, 2026-10-23: the black gown everywhere).
export const GOWN = "the long black high-collared gown-coat of Dream of the Endless, falling to the floor, dense matte black silk-wool with a faint shimmer of distant stars in its deepest folds; long fitted black sleeves to the wrist";
// Neverwhere: her looks scene by scene (production/neverwhere-cast.json), the gown in Lucienne's library (0.1, 0.2), and
// her black sweater and jeans wherever no look is listed (the cast record's lock). Until 2026-11-25 only Coraline had a
// wardrobe, so in the other books her sleeves were drawn as Coraline's blue raincoat.
export const wardrobeOfBook = (bookId, cast, order) => bookId === "sandman"
  ? [{ from: order[0], to: order.at(-1), look: GOWN }]
  : [{ from: order[0], to: "0.2", look: GOWN }, ...wardrobeOf(cast), { from: order[0], to: order.at(-1), look: "her black cable-knit crew-neck sweater, black jeans, black sneakers, her long dark hair loose to mid-back" }];

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const cast = (b) => JSON.parse(readFileSync(join(APP, "..", "production", `${b}-cast.json`), "utf8"));
  const order = (b) => Object.keys(JSON.parse(readFileSync(join(APP, "src", "content", "books", b, "book.json"), "utf8")).scenes);
  const out = { coraline: wardrobeOf(cast("coraline")), sandman: wardrobeOfBook("sandman", null, order("sandman")), neverwhere: wardrobeOfBook("neverwhere", cast("neverwhere"), order("neverwhere")) };
  writeFileSync(join(APP, "src", "content", "wardrobe.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(`wardrobe: ${Object.entries(out).map(([b, l]) => `${l.length} looks for ${b}`).join(", ")}`);
}
