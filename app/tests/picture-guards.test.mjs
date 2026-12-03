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
  assert.match(route, /const planPose = leadBare && leadPlan && \(leadPlan\.pose \|\| leadPlan\.hands\) && !sexualIn\(leadSaid\)/);
  assert.match(route, /planPose \? `as the moment has them: \$\{planPose\}` : pose!\.text/);
  assert.equal((route.match(/` Show: \$\{doing\.slice\(0, \d+\)\}`, framing,/g) ?? []).length, 3, "framing in all three Venice prompts");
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
  assert.match(route, /\|\$\{size\}\$\{guideName \? `\|\$\{guideName\}` : ""\}`;/, "the size and the pose guide are part of the shot, so the next picture can differ");
  assert.match(route, /never make this false \(those belong to "shows_moment"\)/, "a missing bow tie is not the wrong dog");
  if (shotSize) {
    assert.equal(shotSize("close shot of her face", "x", ""), "close");
    assert.equal(shotSize("medium shot from the waist", "x", ""), "medium");
    assert.notEqual(shotSize("", "beat", "theatre|young-forcible|stand|close"), "close");
  }
});

test("pose guides: the story's words pick a mannequin pose, which goes to the picture model beside the place and the faces", async () => {
  const { guideFor } = await import("../src/lib/server/plan.ts");
  const { GUIDES } = await import("../scripts/make-pose-guides.mjs");
  assert.equal(guideFor("she sits on the edge of the stage with her legs dangling over the footlights"), "sit");
  assert.equal(guideFor("holds the dagger high above her head"), "raise");
  assert.equal(guideFor("sweeps into a deep theatrical bow"), "bow");
  assert.equal(guideFor("walks down the little side steps"), "walk");
  assert.equal(guideFor("she kneels by the hearth"), "kneel");
  assert.equal(guideFor("lifts her chin and smiles"), null, "nothing to copy: the model poses them");
  const plan = read("src/lib/server/plan.ts");
  for (const name of plan.match(/\["([a-z]+)", \//g).map((m) => m.slice(2, -4))) assert.ok(GUIDES[name], `the guide "${name}" is drawn by make-pose-guides`);
  const route = read("src/app/api/picture/route.ts");
  assert.match(route, /guideFor\(\.\.\.\[lastSaid, leadSaid, plan\?\.moment \?\? ""\]\.filter\(\(t\) => !sexualIn\(t\)\)\)/, "never from sexual words");
  assert.match(route, /\.\.\.\(guide \? \[guide\] : \[\]\)\]/);
  assert.match(route, /IMAGE \$\{k\} is a POSE GUIDE only, a flat black silhouette/, "a shape, not a mannequin (from the mannequin the actresses came out doll-like, 2026-12-03)");
});

test("the checker holes of 2026-12-03: no third vote keeps 'wrong person'; an unchecked second picture is not shown; someone undressed never goes to the one-picture edit", () => {
  const route = read("src/app/api/picture/route.ts");
  assert.match(route, /for \(const f of split\) if \(third \? third\.includes\(f\) : f !== "heroine_pov"\) found\.add\(f\);/);
  assert.match(route, /const second = again \? \(Date\.now\(\) - T0 < 78_000 \? await faults\(again\) : \["unchecked"\]\) : \[\];/);
  assert.match(route, /const tries: \[string, object\]\[\] = onlyRefs && multi\.length \? multi :/);
  assert.equal((route.match(/, leadBare\) : null;|multiRefs, leadBare\);/g) ?? []).length, 2, "both Venice calls");
  assert.doesNotMatch(route, /MODEL_PICTURE_GATE_TIE \?\? "glm/, "GLM refuses nude pictures unseen");
  const tie = route.match(/MODEL_PICTURE_GATE_TIE \?\? "([^"]+)"/)[1].split(",");
  for (const m of ["qwen3.8-flash", "gemini-3.8-flash", "glm-5.3-flash"]) assert.ok(!tie.includes(m), `${m} refuses nude pictures or is too slow to break a tie`);
  assert.equal(tie[0], "gemini-3-flash-preview", "the fastest that answered every time (4 s)");
});

test("no two different people share one sheet: the young doubles each have their own (2026-12-03: Young Miss Forcible's face was cut from a sheet of both actresses, and came out as Miss Spink's body)", async () => {
  const { createHash } = await import("node:crypto");
  const { readdirSync } = await import("node:fs");
  const { DOUBLES } = await import("../scripts/split-doubles-sheet.mjs");
  assert.deepEqual(Object.keys(DOUBLES).sort(), ["young-forcible", "young-spink"]);
  // The same picture under two names is allowed only for one person at two moments (death / death-end, lucienne in two books).
  const SAME_PERSON = [["lyta", "lyta-door"], ["orpheus", "orphea-dream"], ["dee", "dee-after"], ["death", "death-end"], ["delirium", "delirium-lost"], ["lucienne", "lucienne"]];
  const seen = new Map();
  for (const book of ["sandman", "neverwhere", "coraline"]) {
    const dir = new URL(`../public/clips/${book}/sheets/`, import.meta.url);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".jpg"))) {
      const key = f.slice(0, -4), md5 = createHash("md5").update(readFileSync(new URL(f, dir))).digest("hex");
      const other = seen.get(md5);
      if (other) assert.ok(SAME_PERSON.some(([a, b]) => [a, b].includes(other) && [a, b].includes(key)), `${book}/${key} is the same picture as ${other}: two people on one sheet`);
      seen.set(md5, key);
    }
  }
});

test("the 1 in 4 that did not come (2026-12-03): someone undressed gets a head-and-neck face, never the slip; the checker judges a look, not where the dog sits", () => {
  const route = read("src/app/api/picture/route.ts");
  assert.match(route, /height: bareOne \? Math\.floor\(H \* 0\.52\) : H/, "the face cut stops above the straps");
  assert.equal((route.match(/faceOf\([a-z.]+sheet!, bare\.includes\([a-z.]+key\)\)/g) ?? []).length, 2, "both face cuts");
  assert.equal((route.match(/lookOnly\(p\.look \?\? "as their sheet"\)/g) ?? []).length, 3, "every look the checker reads");
  const src = route.split("\n").find((l) => l.startsWith("const LOOK_ENDS = "));
  const LOOK_ENDS = new Function(`return ${src.slice(18, -1)}`)();
  const lookOnly = (look) => { const m = LOOK_ENDS.exec(look); return m && !look.slice(m.index).includes(";") ? look.slice(0, m.index) : look; };
  const cards = JSON.parse(read("src/content/characters/coraline.json")), all = cards.characters ?? cards;
  assert.ok(route.includes('const lookOnly = (look: string) => { if (ANIMAL.test(look.split(",")[0])) return faceOnly(look);'), "an animal: kind and coat only (the missing bib failed the dog)");
  assert.equal(all["little-dog"].look.split(/,? in (?:a|an|the) /)[0], "a small fluffy white spitz", "what the check now judges the dog by");
  assert.equal(lookOnly(all.ghosts.look), all.ghosts.look, "a group look keeps every person");
  for (const [k, c] of Object.entries(all)) if (c.look) assert.ok(lookOnly(c.look).length > 30, `${k} keeps a look`);
});

test("the slip and the bow (2026-12-03, second round): an undressed person's words never name their clothes; no bent-over guide for someone undressed", () => {
  const route = read("src/app/api/picture/route.ts");
  const line = (start) => route.split("\n").find((l) => l.startsWith(start));
  const CLOTHES = new Function(`return ${line("const CLOTHES = ").slice(16, -1)}`)();
  const faceOnly = (look) => look.split(/,? in (?:a|an|the) |,? wearing |\s*Clothing:|;\s/)[0].split(/,\s+/).filter((p) => !CLOTHES.test(p)).join(", ");
  assert.ok(line("const faceOnly = ").includes(".filter((p) => !CLOTHES.test(p))"), "the route trims the same way");
  for (const b of ["coraline", "sandman", "neverwhere"]) {
    const c = JSON.parse(read(`src/content/characters/${b}.json`)), all = c.characters ?? c;
    for (const [k, v] of Object.entries(all)) if (v?.look) {
      const f = faceOnly(v.look);
      assert.doesNotMatch(f, /\b(?:gown|slip|skirt|bodice|tunic|tights|boots|coat|jacket|shirt|trousers|cardigan)\b/i, `${b}/${k}: no clothes in the face-only words`);
      assert.ok(f.length >= 15, `${b}/${k} keeps a face`);
    }
  }
  const yf = JSON.parse(read("src/content/characters/coraline.json"));
  assert.match(faceOnly((yf.characters ?? yf)["young-forcible"].look), /long glossy black waves with small white flowers/);
  assert.ok(route.includes("const tie = Promise.any(GATE_TIE.map((m) => look(m, Math.min(20_000, ms)))).catch(() => null);") && route.indexOf("const tie = ") < route.indexOf("const [a, b] = await Promise.all(GATE_MODELS"), "the tie-breakers start with the first two");
  assert.match(route, /Black buttons sewn over the eyes are part of how some people here look/, "button eyes are not a wrong person");
  assert.match(route, /const BARE_NO_GUIDE = \["bow", "crouch", "recline"\];/);
  assert.match(route, /const guideName = guideAny && leadBare && BARE_NO_GUIDE\.includes\(guideAny\) \? null : guideAny;/);
});
