// The robot player (scripts/robot) and the two faults it found: the playback drawer covering her words and the
// search game, and a reply with no line crashing the talk.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";

const player = readFileSync("src/components/Player.tsx", "utf8");

test("the drawer folds while she types and while a game is on", () => {
  assert.match(player, /const deckOpen = phase === "talk" \|\| phase === "imagine" \|\| !!gesture \? peek : drawer;/);
});

test("a reply with no line is a failed reply (retry), never a crash", () => {
  assert.match(player, /typeof r\.reply\?\.dialogue !== "string"/);
});

test("the robot, its walks and its stand-ins are in the project", () => {
  for (const f of ["scripts/robot/chrome.mjs", "scripts/robot/run.mjs", "scripts/robot/peek.mjs"]) assert.ok(existsSync(f), f);
  const walks = readdirSync("robot/walks").filter((f) => f.endsWith(".json"));
  assert.ok(walks.length >= 4, "at least four walks");
  for (const w of walks) { const j = JSON.parse(readFileSync(`robot/walks/${w}`, "utf8")); assert.ok(j.name && Array.isArray(j.steps), w); }
  const run = readFileSync("scripts/robot/run.mjs", "utf8");
  assert.match(run, /keyOf/, "answers are kept under what was asked, not only their order");
  assert.match(readFileSync("scripts/robot/checks.mjs", "utf8"), /hiddenUnder/, "words under a full-screen layer are not counted as shown");
  for (const f of ["run.mjs", "her.mjs"]) assert.match(readFileSync(`scripts/robot/${f}`, "utf8"), /playlog\/\.test\(path\)\) return b\.send\("Fetch\.fulfillRequest"/, `${f}: robot games are never written into her play log`);
});
