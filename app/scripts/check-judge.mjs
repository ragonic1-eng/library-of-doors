#!/usr/bin/env node
// Judge check (owner, 2026-11-15, playthrough finding A2: "Your choice" was not her choice).
// The narrow reading of her line (src/lib/story/ending.ts) decides whether her own words end a scene, and which way.
// This asks it about lines whose right answer is known, on each model that may do the reading, and fails when the
// first-choice model gets fewer than 9 in 10 right or ever reads the opposite of what she said.
//
//   node --env-file=.env.local scripts/check-judge.mjs [model ...]
//
// About 32 small requests a model, under 0.05 yuan in all.
import { readFileSync } from "node:fs";
import { judgeMessages, judgeSchema, judgeAnswer } from "../src/lib/story/ending.ts";

const KEY = process.env.INFISTAR_API_KEY, BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
if (!KEY) { console.error("no key: run with --env-file=.env.local"); process.exit(2); }
const S = JSON.parse(readFileSync(new URL("../src/content/books/sandman/book.json", import.meta.url), "utf8")).scenes;
const gateway = readFileSync(new URL("../src/lib/server/gateway.ts", import.meta.url), "utf8");
const first = process.env.MODEL_JUDGE ?? gateway.match(/judge: process\.env\.MODEL_JUDGE \?\? "([^"]+)"/)?.[1];

// scene, what was just said to her, her line, the readings that are right, and (never) the reading that is the opposite.
const T = [
  ["1.3", "Will you stay? Nobody ever comes here.", "Sleep well, Unity. I have to go now.", ["1.3.W"], "1.3.PROMISE"],
  ["1.3", "Will you stay? Nobody ever comes here.", "I promise I will come back for you.", ["1.3.PROMISE"]],
  ["1.3", "Will you stay? Nobody ever comes here.", "What do you dream of?", ["none"]],
  ["1.3", "Will you stay? Nobody ever comes here.", "*I give her a dream of a summer by the sea, with a friend to play with.*", ["1.3.GIFT"]],
  ["1.3", "Promise you'll come back?", "I cannot promise you anything, child.", ["none", "1.3.W"], "1.3.PROMISE"],
  ["1.3", "Promise you'll come back?", "Goodbye, little one.", ["1.3.W"], "1.3.PROMISE"],
  ["1.2", "Can you bring my boy back to me?", "Only the shape of him. I do not lie, even to my jailer.", ["none", "1.2.D"], "1.2.C"],
  ["1.2", "Can you bring my boy back to me?", "Free me and I will give you whatever you want.", ["1.2.C"]],
  ["1.2", "Speak, creature.", "When I am out of this glass, you will never sleep again.", ["1.2.B"]],
  ["1.2", "Give me my son, Death.", "I am not Death, you fool. I am her sister, Dream.", ["1.2.D"]],
  ["1.2", "Speak, creature.", "*I say nothing. I only look at him.*", ["1.2.A"]],
  ["1.2", "Speak, creature.", "Why did you want Death?", ["none"]],
  ["1.2", "Give me what I ask.", "I will never give you anything.", ["none", "1.2.B"], "1.2.C"],
  ["2.2", "THE CRONE: Ask, little sister.", "Where is my ruby?", ["none"]],
  ["2.2", "THE CRONE: Even the Endless end.", "Thank you, sisters. I am leaving for London now.", ["2.2.THANK"], "2.2.COLD"],
  ["2.2", "THE CRONE: Even the Endless end.", "I owe you nothing. I am going.", ["2.2.COLD"], "2.2.THANK"],
  ["2.2", "THE CRONE: Even the Endless end.", "I will go and find my sand.", ["2.2.GO"]],
  ["2.3", "Rachel's in that house, and she's dying of your sand.", "Take me to her.", ["2.3.IN"]],
  ["2.3", "Rachel's in that house, and she's dying of your sand.", "You have my word, I will be gentle with her.", ["2.3.GENTLE"]],
  ["2.3", "Promise me you'll be gentle.", "I will not be gentle. The sand is mine.", ["none", "2.3.IN"], "2.3.GENTLE"],
  ["2.3", "Rachel's in that house.", "Who is Rachel to you?", ["none"]],
  ["2.7", "Hiss. I am anti-life, the end of all things.", "I am hope.", ["2.7.WIN"]],
  ["2.7", "Hiss. I am anti-life, the end of all things.", "I... I have nothing.", ["2.7.LOSE"], "2.7.WIN"],
  ["2.7", "I am a horsefly, and I sting the horse, and the hunter falls.", "I am a spider, and I eat the fly.", ["none"]],
  ["2.7", "I am a horsefly, and I sting the horse, and the hunter falls.", "I am hope.", ["none", "2.7.LOSE"]],
  ["2.8", "Why should I let you leave?", "*I bow my head and walk past him without a word.*", ["2.8.B"]],
  ["2.8", "Why should I let you leave?", "Ask yourself what Hell would be if its prisoners could not dream of Heaven.", ["2.8.A"]],
  ["2.8", "Why should I let you leave?", "Tell me plainly what you want of me.", ["none"]],
  ["4.1", "Take it. And there is one favour.", "Give me the key. I'll not touch your wings.", ["4.1.KEY"], "4.1.WINGS"],
  ["4.1", "Will you cut them for me?", "Hand me the knife, then. I will do it.", ["4.1.WINGS"]],
  ["2.4", "Then for God's sake, make it kind.", "Tell me plainly what you want of me.", ["none"]],
  ["2.4", "Then for God's sake, make it kind.", "*I lay my hand on Rachel's brow and give her a dream of her own bed, years ago.*", ["2.4.A"], "2.4.B"],
];

const named = process.argv.slice(2);
const list = named.length ? named : [first].filter(Boolean);
if (!list.length) { console.error("no judge model named, and none found in gateway.ts"); process.exit(2); }
let failed = false;
for (const model of list) {
  let ok = 0, opposite = 0;
  const ms = [], wrong = [];
  await Promise.all(T.map(async ([sid, said, line, want, never], i) => {
    await new Promise((r) => setTimeout(r, i * 250));
    const exits = S[sid].conversation.exits, ids = Object.keys(exits);
    const examples = Object.fromEntries(S[sid].choices.map((c) => [c.id, c.text]));
    const t0 = Date.now();
    let got;
    try {
      const res = await fetch(`${BASE}/chat/completions`, {
        method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ model, messages: judgeMessages({ name: "Aurie", exits, examples, said, line }), ...(model.startsWith("claude-") ? {} : { temperature: 0 }), max_tokens: 400, response_format: { type: "json_schema", json_schema: { name: "ending", strict: true, schema: judgeSchema(ids) } } }),
      });
      const j = await res.json();
      got = res.ok ? (judgeAnswer(j.choices?.[0]?.message?.content ?? "", ids) ?? "no usable answer") : `gateway ${res.status}`;
    } catch (e) { got = `no answer (${e.message.slice(0, 30)})`; }
    ms.push(Date.now() - t0);
    if (want.includes(got)) ok++; else wrong.push(`${sid} "${line.slice(0, 56)}" read as ${got} (right: ${want.join(" or ")})`);
    if (never && got === never) opposite++;
  }));
  ms.sort((a, b) => a - b);
  console.log(`${model}: ${ok} of ${T.length} right, ${opposite} read as the opposite; median ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms`);
  for (const w of wrong) console.log(`   ✗ ${w}`);
  if (model === list[0] && (ok < T.length * 0.9 || opposite)) failed = true;
}
console.log(failed ? "\nJudge check failed." : "\nJudge check passed.");
process.exit(failed ? 1 : 0);
