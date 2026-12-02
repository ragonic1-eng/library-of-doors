// The three guards against "The picture would not come" (owner, 2026-12-02: "I cannot believe your words until I see
// permanent fix"): every scene names its empty place or why it has none; the live check draws three real moments after
// every deploy; her play log counts every picture that did not come.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { platesFor } from "../scripts/publish-plates.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const plates = JSON.parse(read("src/content/plates.json"));

test("every talk and free-play scene of every book names its empty place, or the reason it has none", () => {
  for (const book of ["sandman", "neverwhere", "coraline"]) {
    const shotsFile = new URL(`../src/content/books/${book}/shots.json`, import.meta.url);
    const r = platesFor(book, JSON.parse(read(`src/content/books/${book}/book.json`)), existsSync(shotsFile) ? JSON.parse(readFileSync(shotsFile, "utf8")).shots : null, plates[book] ?? {});
    assert.deepEqual(r.missing, [], `${book}: a scene with neither a plate nor a named reason`);
    for (const [id, name] of Object.entries(r.plates)) assert.equal(plates[book]?.[id], name, `${book} ${id} is in plates.json`);
    for (const id of Object.keys(r.none)) assert.ok(plates._none?.[book]?.[id], `${book} ${id} is named in "_none"`);
    const dir = new URL(`../public/clips/${book}/plates/`, import.meta.url);
    if (existsSync(dir)) for (const name of new Set(Object.values(r.plates))) assert.ok(existsSync(new URL(`${name}.jpg`, dir)), `${book}: plates/${name}.jpg is cut`);
  }
  assert.equal(plates.coraline["2.5"], "theatre-stage", "the theatre, where it failed");
});

test("the story check refuses a build when a scene has no place picture", () => {
  assert.match(read("scripts/check-story.mjs"), /execFileSync\(process\.execPath, \[join\(APP, "scripts", "publish-plates\.mjs"\), "--check"\]/);
});

test("a scene with no place picture is drawn from the person's figure and face on the model that undresses, never the one-picture edit that kept the clothes", () => {
  const route = read("src/app/api/picture/route.ts");
  assert.match(route, /if \(!empty\) \{\s+const lead = group\[0\];/);
  assert.match(route, /is NOT in the clothes of IMAGE 1: completely naked/);
});

test("after every deploy the live check draws a dressed moment, the theatre undressed, and an undressed moment with no place picture, each inside her wait", () => {
  const live = read("scripts/check-live.mjs");
  assert.match(live, /sceneId: "2\.5"/); assert.match(live, /sceneId: "5\.2d"/); assert.match(live, /sceneId: "1\.4"/);
  assert.match(live, /const WAIT = 60_000;/);
  assert.match(live, /fail\(`\$\{what\} did not come/);
});

test("her play log counts every picture that did not come", () => {
  assert.match(read("scripts/play-log.mjs"), /args\.includes\("--health"\)/);
});

test("an undressed person is drawn in the pose the story plans for them, not a menu, and the planned framing goes to Venice", async () => {
  const route = read("src/app/api/picture/route.ts");
  assert.match(route, /: leadBare && leadPlan && \(leadPlan\.pose \|\| leadPlan\.hands\) && !sexualIn\(leadSaid\)/);
  assert.match(route, /planPose \? `as the moment has them: \$\{planPose\}` : pose!\.text/);
  assert.equal((route.match(/` THE PICTURE MUST SHOW THIS ACTION: \$\{doing\.slice\(0, \d+\)\}`/g) ?? []).length, 3, "the action first in all three Venice prompts");
  assert.match(route, /const planPose = storySaid \? `exactly as the story tells it: \$\{storySaid\}`/, "the story's own sentence, not the planner's paraphrase");
  const { poseFor } = await import("../src/lib/server/plan.ts");
  const names = new Set(Array.from({ length: 80 }, (_, i) => poseFor("", `beat ${i}`, "", "k").name));
  assert.ok(names.size >= 8, `the fallback reaches every pose (${[...names]})`);
});

test("the camera moves: wide, medium or close, from the plan, else never the size the last picture used", async () => {
  const route = read("src/app/api/picture/route.ts");
  const { shotSize } = await import("../src/lib/server/plan.ts");
  assert.match(route, /const glued3 = await collage\(empty, \[\], size, 0\);/, "the place alone, cut to the shot; the people are references, not pasted standing");
  assert.match(route, /images: \[glued3, \.\.\.group\.flatMap\(\(p, i\) => \(bare\.includes\(p\.key\) \? \[\] : \[bodies\[i\]\]\)\), \.\.\.heads/, "someone undressed gets no dressed figure to copy the gown from");
  assert.match(route, /for their LOOK ONLY \(face, hair, build/);
  assert.match(route, /\|\$\{size\}`;/, "the size is part of the shot, so the next picture can differ");
  assert.match(route, /never make this false \(those belong to "shows_moment"\)/, "a missing bow tie is not the wrong dog");
  if (shotSize) {
    assert.equal(shotSize("close shot of her face", "x", ""), "close");
    assert.equal(shotSize("medium shot from the waist", "x", ""), "medium");
    assert.notEqual(shotSize("", "beat", "theatre|young-forcible|stand|close"), "close");
  }
});
