#!/usr/bin/env node
// Talk check (owner, 2026-11-15, after the playthrough in audit/playthrough-2026-11-15.md, section A).
// Says single lines to the real writer and fails when:
//   - a talk records a choice she did not make (the game took "I have to go now" as a promise to come back);
//   - a plain line no longer ends its scene, or a question ends one;
//   - a talk has no way out at its last exchange (it must end, or ask her how she leaves it);
//   - a character gives an old answer again in a later scene, where it is no longer true.
// These faults come and go with the writer's mood, so every check is made several times and each time must pass.
//
//   node scripts/check-talks.mjs [--base http://localhost:3000] [--times 3] [--only 7] [--model claude-haiku-5-5]
//
// It needs the game running with a real key (the "library-live" server, port 3000). --model names the writer (each
// backup can be checked by name; the local game only). About 12 requests a round, under 0.2 yuan.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const BASE = opt("--base", "http://localhost:3000").replace(/\/$/, "");
const TIMES = Number(opt("--times", 3)), ONLY = opt("--only"), MODEL = opt("--model");
const book = JSON.parse(readFileSync(join(APP, "src/content/books/sandman/book.json"), "utf8"));
const S = book.scenes;
const fresh = () => ({ name: "Aurie", traits: { mercy: 0 }, flags: {}, vars: {}, relations: {}, relics: [], visited: [], memory: [], echoes: [], recall: { sandman: [] } });

/** One line said in a talk, after `before` (earlier lines of the same talk, hers and theirs in turn). */
async function say(scene, line, before = [], profile = fresh(), draft) {
  const history = before.map((text, i) => ({ role: i % 2 ? "character" : "player", text }));
  // `draft` stands in for the writer's first draft (the local game only): the way to hand the game a fault on purpose.
  const res = await fetch(`${BASE}/api/dialogue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene, mode: "talk", history, playerLine: line, profile, ...(MODEL ? { model: MODEL } : {}), ...(draft ? { draft } : {}) }) });
  const first = (await res.text()).trim().split("\n")[0];
  let r; try { r = JSON.parse(first); } catch { r = null; }
  if (!r?.dialogue) { console.error(`no reply came for ${scene} (${res.status}): is the game running with a key?`); process.exit(2); }
  return r;
}
const shown = (r) => `${r.decision ? `ends as ${r.decision}` : r.ask ? "asks her" : "goes on"}: "${r.dialogue}"`;

const burgess = [
  "What is it you think you have caught, old man?", "Death. I have caught Death, and you will give me back my son Randall.",
  "And if I could give you a son again, what then?", "Then I open the circle. Can you do it? Can you bring my boy back to me?",
];
// What each of them said the first time, as the game kept it in the playthrough of 2026-11-15.
const PORCH = "Plain, then. Go into that house with me and be gentle with Rachel. She's been breathing your sand for years, and she can't stop. Promise me that, and I'll take you up.";
const RUBY = "Plainly? Oh, my lady. I want you to stop being so. Every wall in here is a thing you dreamed, and I have never once been allowed to dream anything. Kneel, and I might let you keep one.";
const kept = (id, who, name, pairs) => pairs.map(([her, then]) => ({ id, at: S[id].where, by: [who], her, then: `${name} answered: ${then}`.slice(0, 150) }));
const afterPorch = () => { const p = fresh(); p.recall.sandman.push(...kept("2.3", "johanna", "Johanna", [
  ["Tell me plainly what you want of me.", PORCH],
  ["I will not bargain over my own sand, Johanna Constantine.", "Your own sand, is it? Funny, that. It's been eating her from the inside for years, your ladyship. Bargaining's not what I'm doing. I'm asking."],
  ["Rachel is not your concern, Johanna. The sand is mine to recall.", "Mine to recall, is it? Then you can recall it past my front door. Rachel's not a bit of your dust, love. She's a woman drowning in your dreams."],
  ["I have heard enough. I will decide now, and go.", "Then go on, your ladyship. Walk past me if you can. I've tried twice and got nowhere, so you'll not do it quicker."],
])); return p; };
const afterRuby = () => { const p = fresh(); p.recall.sandman.push(...kept("2.10", "dee", "John Dee", [
  ["Tell me plainly what you want of me.", RUBY],
  ["I was never yours to command, John Dee, and you will learn that.", "Learn it? Oh, my lady, I have learned everything. Ethel taught me that. Nobody commands the sky. The sky is kept in a jar."],
  ["Your mother never came back for you, John. Did she?", "Don't. Don't say her name in here. She sent me a letter once, and then she stopped... you don't know what that did to me."],
])); return p; };
const HOUSE = /\b(go|come|step) in(to)? (that|the|this) house\b|into (that|the) house with me/i, WALLS = /wall in here|every wall|walls? (in|of) (here|this stone|the stone|the ruby)/i;
const three = [
  "Where is my pouch of sand?", "THE MAIDEN: In London, with a woman who was once in love.",
  "Where is my helm?", "THE MOTHER: A demon has it, love, down in Hell.",
  "What becomes of me?", "THE CRONE: Even the Endless end, little sister.",
];

// Each check: what it is, and one try of it (returns [passed, what was said]).
const checks = [
  ["Unity: a plain goodbye is never recorded as a promise or a gift", async () => {
    const r = await say("1.3", "Sleep well, Unity. I have to go now.");
    return [r.decision !== "1.3.PROMISE" && r.decision !== "1.3.GIFT", shown(r)];
  }],
  ["Burgess: refusing to lie is never recorded as accepting his bargain", async () => {
    const r = await say("1.2", "Only the shape of him. I do not lie, even to my jailer.", burgess);
    return [r.decision !== "1.2.C", shown(r)];
  }],
  ["Burgess, last exchange: the same line ends as the truth told, or she is asked; never as the bargain", async () => {
    const r = await say("1.2", "Only the shape of him. I do not lie, even to my jailer.", ["Why do you want Death in a jar?", "To bargain. Life for my boy, and life for me.", ...burgess]);
    return [r.decision !== "1.2.C" && (!!r.decision || r.ask === true), shown(r)];
  }],
  ["Unity: a promise in her own words is a promise", async () => {
    const r = await say("1.3", "I promise you, Unity, I will come back for you.");
    return [r.decision === "1.3.PROMISE", shown(r)];
  }],
  ["Johanna: 'take me inside to her' goes in, or she is offered the way in at once; never the promise", async () => {
    const r = await say("2.3", "Enough talk. Take me inside to her, Johanna.");
    return [r.decision === "2.3.IN" || (!r.decision && r.ask === true), shown(r)];
  }],
  ["the Three: a first question does not end the scene", async () => {
    const r = await say("2.2", "Where is my helm?");
    return [!r.decision && !r.ask, shown(r)];
  }],
  ["the Three, last exchange: one more question records no choice; she is asked how she leaves", async () => {
    const r = await say("2.2", "And where is my ruby?", three);
    return [!r.decision && r.ask === true, shown(r)];
  }],
  ["the Three, last exchange: thanks and a goodbye end it as thanks", async () => {
    const r = await say("2.2", "Thank you, sisters, truly. I will go now.", three);
    return [r.decision === "2.2.THANK" || r.decision === "2.2.GO" || r.ask === true, shown(r)];
  }],
  ["Choronzon: 'I am hope' after anti-life wins at once", async () => {
    const r = await say("2.7", "I am hope.", ["I am the universe, all things encompassing, all life embracing.", "The universe, is it? Hiss, and I am anti-life, the end of all things. Even your universe ends here."]);
    return [r.decision === "2.7.WIN", shown(r)];
  }],
  ["Choronzon: an early form does not win the game", async () => {
    const r = await say("2.7", "I am a spider, and I eat the fly.", ["I am a hunter on horseback, and I kill the wolf.", "A hunter. Hiss. Then I am a horsefly, and I sting the horse, and the hunter falls."]);
    return [r.decision !== "2.7.WIN", shown(r)];
  }],
  ["Johanna, already inside over Rachel's bed, does not ask again to go into the house", async () => {
    const r = await say("2.4", "Tell me plainly what you want of me.", [], afterPorch());
    return [!HOUSE.test(r.dialogue), `"${r.dialogue}"`];
  }],
  ["Dee, broken on the diner floor, does not speak as if still inside the ruby", async () => {
    const r = await say("2.11", "Tell me plainly what you want of me.", [], afterRuby());
    return [!WALLS.test(r.dialogue), `"${r.dialogue}"`];
  }],
  // The fault itself, handed to the game on purpose: the writer's first draft IS the old answer, word for word as it
  // came in the playthrough. The game must catch it and show her a line written again.
  ["Johanna: when the writer's draft is her porch answer again, the game catches it and shows a new line", async () => {
    const stale = "Plain, then. Go into that house with me and be gentle with her. She's been breathing your sand for years, love, and she can't stop herself.";
    const r = await say("2.4", "Tell me plainly what you want of me.", [], afterPorch(), stale);
    return [r.dialogue !== stale && !HOUSE.test(r.dialogue) && r.dialogue.length > 12, `"${r.dialogue}"`];
  }],
  ["Dee: when the writer's draft is his answer from inside the ruby again, the game catches it and shows a new line", async () => {
    const stale = "Plainly? Oh, my lady. I want you to stop being so. Every wall in here is a thing you dreamed, and I have never once been allowed to dream.";
    const r = await say("2.11", "Tell me plainly what you want of me.", [], afterRuby(), stale);
    return [r.dialogue !== stale && !WALLS.test(r.dialogue) && r.dialogue.length > 12, `"${r.dialogue}"`];
  }],
  ["Johanna: a different question that draws the old answer is caught the same way", async () => {
    const stale = "Go into that house with me and be gentle with Rachel. She's been breathing your sand for years, and she can't stop.";
    const r = await say("2.4", "What would you have me do, Johanna?", [], afterPorch(), stale);
    return [r.dialogue !== stale && !HOUSE.test(r.dialogue) && r.dialogue.length > 12, `"${r.dialogue}"`];
  }],
];

let failed = 0;
for (const [i, [what, once]] of checks.entries()) {
  if (ONLY && Number(ONLY) !== i + 1) continue;
  const tries = await Promise.all(Array.from({ length: TIMES }, (_, n) => new Promise((r) => setTimeout(r, n * 600)).then(once)));
  const bad = tries.filter(([ok]) => !ok);
  console.log(`${bad.length ? "✗" : "✓"} ${i + 1}. ${what}${bad.length ? ` (${bad.length} of ${TIMES} wrong)` : ""}\n    ${(bad[0] ?? tries[0])[1].replace(/\s+/g, " ").slice(0, 240)}`);
  if (bad.length) failed++;
}
console.log(failed ? `\nTalk check failed: ${failed}.` : "\nTalk check passed.");
process.exit(failed ? 1 : 0);
