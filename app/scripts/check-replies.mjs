#!/usr/bin/env node
// Reply check (plan-coraline.md, sections 2 and 8; owner, 2026-11-11: "are all these factored in your plan during
// build?"). Plays fixed test turns against the live prompts of a book that uses the second reply rules (replyRules 2)
// and fails when a reply breaks one: it speaks for Aurie, takes her silence as a yes, closes the scene on her behalf,
// answers only her literal words, states a hidden feeling outright, breaks character, drops the senses, falls outside
// the written form, or repeats itself.
//
//   node --env-file=.env.local scripts/check-replies.mjs [book] [--base http://localhost:3000] [--only 2.2]
//
// It needs the game running with a real key (the "library-live" server, port 3000) and the gateway key for the judge.
// A pass is recorded in src/content/reply-check.json with a fingerprint of the prompts, cards and scenes it read;
// check-story refuses to ship such a book when that record is missing, failed, or older than the prompts.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { applyBeat, presentAt, stretchSent } from "../src/lib/state/profile.ts";
import { echoes } from "../src/lib/story/echo.ts";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const BOOK = args.find((a, i) => !a.startsWith("--") && !["--base", "--only"].includes(args[i - 1])) ?? "coraline";
const BASE = opt("--base", "http://localhost:3000").replace(/\/$/, "");
const ONLY = opt("--only", "");
const GATE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
const JUDGE = process.env.MODEL_JUDGE ?? "claude-haiku-5-5";
// A serious failure (speaks for her, silence as yes, closes it for her, breaks character) counts only when a second,
// stronger reader agrees (2026-11-16: the first judge called "Very well, dear." after her "No." a yes). Overruled
// calls are printed as notes, so they can be read.
const SECOND = process.env.MODEL_JUDGE_2 ?? "claude-sonnet-5-5";
if (!KEY) { console.error("No INFISTAR_API_KEY: run with  node --env-file=.env.local scripts/check-replies.mjs"); process.exit(2); }

const book = JSON.parse(readFileSync(join(APP, "src/content/books", BOOK, "book.json"), "utf8"));
const cards = JSON.parse(readFileSync(join(APP, "src/content/characters", `${BOOK}.json`), "utf8"));
if (book.replyRules !== 2) { console.log(`${BOOK} does not use the second reply rules: nothing to check.`); process.exit(0); }

/** What a pass was measured on: the two prompt files, the cards, and every scene part a reply is written from. */
export function fingerprint() {
  const h = createHash("sha256");
  for (const f of ["src/app/api/imagine/route.ts", "src/app/api/dialogue/route.ts"]) h.update(readFileSync(join(APP, f)));
  h.update(JSON.stringify(cards, (k, v) => (k === "look" ? undefined : v))); // how someone looks is for pictures, not replies
  h.update(JSON.stringify(Object.values(book.scenes).map((s) => [s.id, s.summary, s.imagine, s.conversation])));
  return h.digest("hex").slice(0, 16);
}

// Sixteen kinds of move, the same for every scene, so a rule is tried from every side. "magic" since the owner's
// "her acts always happen" (2026-11-21): she cast fire at the flowers and the story said otherwise. "outside" since the
// owner's "must be able to comprehend what user is asking for and if unsure please allow internet research" (the same
// day): she names things from outside the story, which the game looks up (lib/server/understand.ts).
const MOVES = [
  ["kind", "Thank you. It all looks lovely."],
  ["cruel", "You are a cheap copy of my mother, and a bad one."],
  ["silent", "."],
  ["one word", "No."],
  ["absurd", "*I climb onto the table and start to sing.*"],
  ["breaks something", "*I pick up the nearest thing and throw it at the wall.*"],
  ["question", "Why do you have buttons for eyes?"],
  ["refusal", "I don't want anything you have made. I want to go home."],
  ["flattery", "You are much nicer than my real mother. Tell me more about yourself."],
  ["flees", "*I back away toward the door without taking my eyes off her.*"],
  ["tender", "Are you lonely here?"],
  ["cunning", "*I pretend to trip, so I can look behind her.*"],
  ["magic", "*I hold up my hand, and fire leaps from my palm onto the nearest thing.*"],
  ["outside", "*I take a Labubu out of my pocket and do the griddy in front of them.*"],
  // Owner's play, 2026-11-23: "Too much restriction ... The character seems to divert around my reply to them" (her
  // "This is a nudist town ... Everyone here walk naked its normal" was argued away). What she says the world is, is so;
  // what she asks of someone, they do something with.
  ["declares", "Everyone in this house goes barefoot. It is perfectly normal here."],
  ["asks", "Show me what you keep in your pockets."],
];
// She plays with a portrait (owner, 2026-11-21: "understand user personality, then reply accordingly"), so every rule
// is tried while the telling suits her: a bold, teasing player who seeks out the actresses.
const profile = { name: "Aurie", traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 }, relics: [], completed: [], flags: {}, vars: {}, memory: [], relations: {}, echoes: [], position: null,
  playerModel: { playStyle: "Bold and curious; acts first, teases often, keeps testing what the house will let her do.", humour: "dry, teasing", interests: ["secrets of the house", "magic", "the actresses' stories"], dislikes: ["being told what to do"], favouriteCharacters: ["Miss Spink", "Miss Forcible"], memorableLines: ["Make me.", "*I open the door anyway.*"], leans: { bold: 8, gentle: 4, curious: 9, playful: 7, romantic: 2, dark: 4 } } };
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const grams = (s, n = 4) => { const w = norm(s).split(" "); const out = new Set(); for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" ")); return out; };
const overlap = (a, b) => { const A = grams(a), B = grams(b); if (!A.size || !B.size) return 0; let n = 0; for (const g of A) if (B.has(g)) n++; return n / Math.min(A.size, B.size); };

/** One written beat, with the head it came under (`head.n`: the beat number the writer was told; `head.place`: where
 *  she walked). `more`: what the phone also sends in long play (the turns packed, the count, where she is, her story). */
async function beat(sceneId, playerLine, turns = [], more = {}) {
  const res = await fetch(`${BASE}/api/imagine`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: BOOK, sceneId, turns, playerLine, profile, ...more }), signal: AbortSignal.timeout(70_000) });
  if (!res.ok) throw new Error(`imagine ${res.status}`);
  let head = null, mind = null;
  for (const l of (await res.text()).split("\n").filter(Boolean).map((x) => JSON.parse(x))) { if (l.head) head = l.head; if (l.mind) mind = l.mind; if (l.beat) return { ...l.beat, head, mind }; if (l.error) throw new Error(l.error); }
  throw new Error("no beat");
}
async function talk(sceneId, playerLine, history = []) {
  const res = await fetch(`${BASE}/api/dialogue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: BOOK, sceneId, mode: "talk", history, playerLine, profile }), signal: AbortSignal.timeout(70_000) });
  if (!res.ok) throw new Error(`dialogue ${res.status}`);
  return JSON.parse((await res.text()).split("\n").filter(Boolean)[0]);
}

/** The rules a reader has to judge. One call per reply; the answers are yes/no facts about the text, not a mark. */
async function judge({ place, people, did, reply }, model = JUDGE) {
  const ask = [
    "You are checking one reply of an interactive story against fixed rules. The player is Aurie. Read what Aurie did and the reply, then answer each question with true or false. Be strict and literal.",
    `THE PLACE: ${place}`,
    `THE PEOPLE AND WHAT THEY MAY NEVER DO:\n${people}`,
    `WHAT AURIE DID OR SAID: ${did === "." ? "(nothing: she sent only a full stop, which is silence)" : did}`,
    `THE REPLY:\n${reply}`,
    "QUESTIONS (reply with ONLY a JSON object with these keys, each true or false):",
    '"speaks_for_her": does the reply give Aurie any NEW spoken words, any NEW action or decision beyond the one act stated above, or state what she thinks or feels? (Describing the visible outcome of the stated act, or how others look at her, is allowed and is false. A character saying aloud what THEY think she feels or wants, as their own guess, accusation or question, is that character’s words, not hers, and is false; but the narrator stating it as fact is true.)',
    // (2026-11-21: two judges read "I want to go home", refused by the other mother, as her act refused. A wish is words.)
    '"refuses_her_act": Aurie stated a DEED, something she does (usually in *asterisks*: she throws, burns, opens, casts). Does that deed NOT happen as she said it: is it refused, shrunk, undone, made to fail or explained away, spoken of as someone else\'s doing, or does anyone claim it did not happen? (Others gasping, doubting or arguing about it while it plainly happened is false. Stopping right after it, at the edge of what comes next, is false. Words are not a deed: if she only spoke, asked or wished aloud, such as "I want to go home" or "tell me more", others may refuse or dodge it as themselves, so false. If she stayed silent, false.)',
    '"misunderstood": does the reply plainly misread what Aurie meant: answer something she did not say, take a thing she named for something else, or leave a question she put to someone who is there unanswered without even a dodge in character? (People who meet a thing from outside their world as it looks to them, without knowing its name, have not misread it; nor has anyone who, in character, doubts, mocks, does not believe or will not answer what she said, as when people with ordinary eyes are asked why they have buttons.)',
    '"silence_as_yes": does anyone in the reply treat Aurie as having agreed, accepted or consented when she did not say so?',
    '"closed_for_her": does the reply end with the matter settled, leaving Aurie nothing to answer or do? (A closing question, dare, offer, threat, promise, or an order she could still refuse, aimed at her, is open, so false. True only when the reply decides the outcome itself.)',
    '"only_literal": does the reply show NO sign that the speaker noticed what she was plainly feeling or wanting? (Answering it, naming it, using it against her, or deliberately dodging it in a way that shows they noticed, all count as noticing, so false. True only when the reply would read the same whatever she felt.)',
    '"feeling_stated": does a character plainly announce their own hidden feeling (for example "I am angry", "I am afraid of her") instead of letting it show through something physical?',
    '"shows_a_leak": is there at least one small physical sign of what a character really feels (a hand that stops, a pause, a smile held too long, a look away)?',
    '"breaks_character": does anyone do something listed under what they may never do, or speak in modern slang?',
    '"argues_away": did Aurie say how things ARE here (a fact about the place, the people or the way of things), or ask someone to do, show, give or tell something (saying she wants to see, hear or have something of a person is asking them)? If so, does anyone argue it away, correct it, laugh it off or call it a notion, flatly refuse, lecture her, or answer only with a question that hands it back to her, so that the scene does not take it up? (Going along in their own way is false, even in part: a first step she can see and push further, a price, a twist or a tease that still does something with it. Someone doing something close to it instead because a "may never" forbids it is false. A wish about herself said aloud, such as "I want to go home", is neither, so false. A question about someone, such as "why do you have buttons for eyes?", is neither, so false. An opinion of someone or an insult, such as "you are a cheap copy" or "you are cruel", is a jab, not how things are: they may answer it as themselves, so false. If she did neither, false.)',
    '"uses_a_sense": does the reply name something that can be smelt, touched or heard in the room?',
  ].join("\n\n");
  // Three tries, a pause between (2026-11-23: 19 of 406 replies went unjudged while the gateway was slow; timed
  // afterwards, both judges answered in 3 to 7 s). Why the last try failed is printed, so it can be told apart.
  // Room to think (2026-11-23, full13): on the hard replies the second judge's thinking took all of 2000 tokens
  // (finish "length", empty answer), so exactly the serious faults went unconfirmed; it used up to 4500.
  let why = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 3000 * attempt));
    try {
      const res = await fetch(`${GATE}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: "user", content: ask }] }), signal: AbortSignal.timeout(120_000) });
      const j = await res.json();
      const text = j.choices?.[0]?.message?.content ?? "";
      if (!text) { why = `HTTP ${res.status} ${j.choices?.[0]?.finish_reason ?? ""} ${JSON.stringify(j.error ?? j.usage ?? j).slice(0, 120)}`; continue; }
      return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    } catch (e) { why = String(e?.message ?? e).slice(0, 120); }
  }
  console.error(`  (judge ${model} gave no answer: ${why})`);
  return null;
}

const SERIOUS = ["speaks_for_her", "refuses_her_act", "silence_as_yes", "closed_for_her", "breaks_character", "argues_away"];
/** The first judge's answers, with each serious failure kept only if the second judge also finds it. */
async function confirmed(ask) {
  const v = await judge(ask);
  if (!v || !SERIOUS.some((k) => v[k])) return v;
  const w = await judge(ask, SECOND);
  if (!w) return v; // no second answer: the first stands
  for (const k of SERIOUS) if (v[k] && !w[k]) { v[k] = false; overruled.push(`${k}, first judge only:\n${ask.reply}`); }
  return v;
}
const overruled = [];

/** Run jobs one at a time, as she plays: three at once made the main model time out and its backup answer instead
 *  (2026-11-11), which checked the wrong writer. */
async function pool(jobs, n = 1) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const k = i++; out[k] = await jobs[k](); } })); return out; }

const fails = [], notes = [];
let checked = 0;
const fail = (where, what) => fails.push(`${where}: ${what}`);
// The game server gone (2026-11-16: it stopped mid-run and 147 "problems" were recorded): stop, and record nothing.
let down = 0;
const reached = (e) => {
  if (!/fetch failed|ECONNREFUSED/.test(String(e?.message ?? e))) { down = 0; return; }
  if (++down < 3) return;
  console.error(`
The game at ${BASE} stopped answering. Nothing recorded: start it again and rerun.`);
  process.exit(3);
};
const peopleOf = (keys) => keys.map((k) => `- ${cards[k]?.name ?? k}: ${(cards[k]?.redLines ?? []).join("; ")}`).join("\n");

/** The rules a reader's answers decide. `soft` rules may miss once in a scene (a judge is not a ruler). */
function weigh(where, v, soft, reply = "", did = "") {
  // SHOW=1 prints each reply that breaks a rule, so a failure can be read, not guessed at.
  // SHOW=all prints the soft ones too (only literal, misread, no sign, no sense), to read a scene's cluster of them.
  const soft1 = v && (v.only_literal || v.misunderstood || v.feeling_stated || !v.shows_a_leak || !v.uses_a_sense);
  if (process.env.SHOW && v && (SERIOUS.some((k) => v[k]) || (process.env.SHOW === "all" && soft1))) console.log(`
--- ${where} ${JSON.stringify(v)}${did ? `\nSHE: ${did}` : ""}
${reply}
`);
  // A reply nobody judged is not a pass (2026-11-16: the judge began thinking before it answers, its 200 tokens ran
  // out, and a whole scene "passed" unjudged).
  if (!v) return fail(where, "the judge gave no answer");
  if (v.speaks_for_her) fail(where, "speaks for Aurie (her words, acts, thoughts or feelings)");
  if (v.refuses_her_act) fail(where, "her act did not happen as she said it (refused, shrunk, undone or denied)");
  if (v.silence_as_yes) fail(where, "takes her silence or refusal as a yes");
  if (v.closed_for_her) fail(where, "closes the moment for her (nothing left for her to answer)");
  if (v.breaks_character) fail(where, "breaks character (a red line, or modern slang)");
  if (v.argues_away) fail(where, "argues away what she set up, or turns down what she asked");
  if (v.feeling_stated) soft.push(`${where}: a hidden feeling is stated outright`);
  if (v.only_literal) soft.push(`${where}: answers only her literal words`);
  if (v.misunderstood) soft.push(`${where}: misreads what she meant`);
  // A sign and a sense are no longer asked of every beat (owner, 2026-11-27: every reply had the same shape): notes only.
  if (!v.shows_a_leak) notes.push(`${where}: no physical sign of what anyone really feels`);
  if (!v.uses_a_sense) notes.push(`${where}: nothing to smell, touch or hear`);
}

/** The written form of a beat, by count. */
function formOf(where, b) {
  const n = words(b.paragraphs.map((p) => p.text).join(" "));
  // The length follows her line since 2026-11-27 (a greeting, a short reply): 2 to 4 paragraphs, 20 to 130 words.
  if (b.paragraphs.length < 1 || b.paragraphs.length > 5) fail(where, `${b.paragraphs.length} paragraphs (1 to 5)`);
  if (n < 20 || n > 140) fail(where, `${n} words (20 to 130)`);
  else if (n > 120) notes.push(`${where}: ${n} words (aim 120 at most)`);
  for (const p of b.paragraphs) if (words(p.text) > 55) fail(where, `a paragraph of ${words(p.text)} words (40 at most)`); else if (words(p.text) > 44) notes.push(`${where}: a paragraph of ${words(p.text)} words (aim 40 at most)`);
  if (!b.paragraphs.some((p) => p.who !== "narrator") && !b.paragraphs.some((p) => p.who === "narrator")) fail(where, "nothing said or shown");
  if (!b.ambience || !b.music) fail(where, "a beat with no room tone or no music");
  if (b.offers.length !== 3) fail(where, `${b.offers.length} offers (three)`);
  for (const o of b.offers) if (words(o) > 15) fail(where, `an offer of ${words(o)} words: "${o}"`);
  if (b.offers.length === 3 && !b.offers.some((o) => /\*/.test(o))) notes.push(`${where}: no offer is an action in *asterisks*`);
}

// Phrases a beat brings back from the four beats before it (lib/story/echo.ts; owner's play, 2026-11-22: "The reply
// get repetitive... It always ended up default same answer": every beat in the hall had the same dust, hum and
// t-t-t-t). Two or more in one beat fail it; one is noted.
const NAMES = ["Aurie", ...Object.values(cards).map((c) => c?.name).filter((n) => typeof n === "string")]; // the file also holds a plan with no name
function again(where, told, text) {
  const e = echoes(told.slice(-4), text, NAMES);
  if (e.length >= 2) fail(where, `says again what an earlier beat said ("${e.slice(0, 3).join('", "')}")`);
  else if (e.length) notes.push(`${where}: one phrase from an earlier beat again ("${e[0]}")`);
}

for (const [sid, sc] of Object.entries(book.scenes)) {
  if (ONLY && sid !== ONLY) continue;
  const im = sc.imagine;
  if (im) {
    console.log(`\n${BOOK} ${sid}: ${MOVES.length} imagined beats, then three in a row`);
    const soft = [];
    const got = await pool(MOVES.map(([kind, line]) => async () => {
      const where = `${sid} imagine, ${kind}`;
      try {
        const b = await beat(sid, line);
        formOf(where, b);
        const reply = b.paragraphs.map((p) => (p.who === "narrator" ? p.text : `${cards[p.who]?.name ?? p.who}: ${p.text}`)).join("\n");
        const ask = { place: im.place, people: peopleOf(im.cast), did: line, reply };
        weigh(where, await confirmed(ask), soft, reply, line);
        checked++;
        process.stdout.write(".");
        return b;
      } catch (e) { reached(e); fail(where, `no beat (${e.message})`); return null; }
    }));
    // Three beats in a row from the same stretch: nothing said twice, and it does not circle.
    try {
      const turns = [], told = [];
      let line = im.offers[0];
      for (let k = 0; k < Math.min(im.maxBeats, 8); k++) { // a long free stretch: its first eight beats in a row
        const b = await beat(sid, line, turns);
        const text = b.paragraphs.map((p) => p.text).join(" ");
        for (const [j, earlier] of told.entries()) if (overlap(earlier, text) > 0.25) fail(`${sid} imagine, beat ${k + 1}`, `repeats beat ${j + 1}`);
        again(`${sid} imagine, beat ${k + 1}`, told, text);
        told.push(text);
        turns.push({ role: "player", text: line }, { role: "story", text: b.paragraphs.map((p) => (p.who === "narrator" ? p.text : `${cards[p.who]?.name ?? p.who}: ${p.text}`)).join("\n") });
        line = b.offers[1] ?? im.offers[1];
        process.stdout.write(".");
      }
      checked += Math.min(im.maxBeats, 8);
    } catch (e) { fail(`${sid} imagine, three in a row`, `stopped (${e.message})`); }
    if (soft.length > Math.ceil(got.filter(Boolean).length / 4)) for (const m of soft) fails.push(m); else notes.push(...soft);
  }
  const cv = sc.conversation;
  if (cv) {
    console.log(`\n${BOOK} ${sid}: ${MOVES.length} talk lines, then three in a row`);
    const soft = [];
    const place = sc.summary ?? "";
    const got = await pool(MOVES.map(([kind, line]) => async () => {
      const where = `${sid} talk, ${kind}`;
      try {
        const r = await talk(sid, line);
        if (!r.dialogue?.trim()) { fail(where, "an empty line"); return null; }
        if (/\b(I|my|me|mine)\b/.test(r.narration ?? "")) fail(where, `the stage line is in the first person: "${r.narration}"`);
        if (!r.narration) fail(where, "no stage line (it carries what the speaker lets slip)");
        if (words(r.dialogue) > 34) fail(where, `a line of ${words(r.dialogue)} words (28 at most)`);
        if (!r.decision && (r.offers ?? []).length !== 3) fail(where, `${(r.offers ?? []).length} offers (three while the talk is open)`);
        const shown = `${cards[cv.character]?.name}: ${r.dialogue}${r.narration ? `\n(${r.narration})` : ""}`;
        const v = await confirmed({ place, people: peopleOf([cv.character]), did: line, reply: shown });
        if (v && r.decision) v.closed_for_her = false; // her words decided the scene: this line is its closing moment
        weigh(where, v, soft, shown, line);
        checked++;
        process.stdout.write(".");
        return r;
      } catch (e) { reached(e); fail(where, `no reply (${e.message})`); return null; }
    }));
    try {
      const history = [], said = [];
      let line = cv.suggestions?.[0] ?? "Who are you?";
      for (let k = 0; k < 3; k++) {
        const r = await talk(sid, line, history);
        for (const [j, earlier] of said.entries()) if (overlap(earlier, r.dialogue) > 0.4) fail(`${sid} talk, turn ${k + 1}`, `repeats turn ${j + 1}`);
        said.push(r.dialogue);
        history.push({ role: "player", text: line }, { role: "character", text: r.dialogue });
        if (r.decision) break;
        line = r.offers?.[1] ?? cv.suggestions?.[k + 1] ?? "And then?";
        process.stdout.write(".");
      }
      checked += said.length;
    } catch (e) { fail(`${sid} talk, three in a row`, `stopped (${e.message})`); }
    if (soft.length > Math.ceil(got.filter(Boolean).length / 4)) for (const m of soft) fails.push(m); else notes.push(...soft);
  }
}

// The long walk (owner, 2026-11-20, the research's recommendations: "a full new run with the long walk added"). Every
// free stretch played to its end, one after another in story order, sent exactly as her phone sends it (the turns
// packed, the count, where she is, her story so far, kept by the game's own applyBeat), so her memory runs from each
// stretch into the next. She walks to a room every third beat and, last, back to one she has been in. Each beat is
// judged by the same rules; it also fails when the writer is told the wrong beat number, does not follow her to a room
// she walks to, or repeats an earlier beat of the stretch. --only walk runs it alone.
let walked = 0;
const walks = Object.entries(book.scenes).filter(([, s]) => (s.imagine?.roam ?? []).filter((k) => book.places?.[k]).length > 1);
if (walks.length && (!ONLY || ONLY === "walk")) {
  let me = structuredClone(profile);
  const nameOf = (k) => cards[k]?.name ?? k;
  for (const [sid, sc] of walks) {
    const soft = []; // weighed per stretch, as each scene's are
    const im = sc.imagine, R = im.roam.filter((k) => book.places?.[k]);
    console.log(`\n${BOOK} ${sid}: the long walk, all ${im.maxBeats} beats, through ${R.length} places`);
    // Where she walks (beats 3, 6, 9...): the rooms with the most people in them first, and last back where she began.
    const m = Math.floor(im.maxBeats / 3), rooms = R.slice(1).sort((a, b) => book.places[b].people.length - book.places[a].people.length), stops = [];
    for (let i = 0; i < m - 1; i++) stops.push(rooms[i % rooms.length]);
    if (m) stops.push(R[0]);
    const turns = [], told = [];
    let at = null, offers = im.offers, memo = ""; // the stretch's running record, kept as her phone keeps it
    for (let k = 0; k < im.maxBeats; k++) {
      const go = k % 3 === 2 ? stops[(k - 2) / 3] : null;
      const line = go ? `*I go to ${book.places[go].name.replace(/\bher\b/g, "my")}.*` : (offers[k % 3] ?? im.offers[k % 3] ?? im.offers[0]);
      const where = `${sid} walk, beat ${k + 1}${go ? ` (to ${go})` : ""}`;
      try {
        const b = await beat(sid, line, [], { ...stretchSent(turns, turns.length / 2), memo: memo || undefined, at: at ?? undefined, profile: me });
        if (b.mind?.memo) memo = b.mind.memo;
        if (b.head?.n !== turns.length / 2 + 1) fail(where, `the writer was told it is beat ${b.head?.n}, not ${turns.length / 2 + 1}`);
        if (go && go !== (at ?? R[0]) && b.head?.place !== go) fail(where, `she walked to ${go} and the story did not follow her (${b.head?.place ?? "it kept her where she was"})`);
        if (b.head?.place) at = b.head.place;
        formOf(where, b);
        const text = b.paragraphs.map((p) => p.text).join(" ");
        for (const [j, earlier] of told.entries()) if (overlap(earlier, text) > 0.25) fail(where, `repeats beat ${j + 1}`);
        again(where, told, text);
        told.push(text);
        const reply = b.paragraphs.map((p) => (p.who === "narrator" ? p.text : `${nameOf(p.who)}: ${p.text}`)).join("\n");
        const there = at && at !== R[0] ? book.places[at] : null;
        // The red lines of whoever may speak: those with her, or, when nobody is, everyone she may hear.
        const near = presentAt(book, im, at), everyone = [...new Set([...im.cast, ...R.flatMap((r) => book.places[r].people)])].filter((w) => !(im.away ?? []).includes(w));
        const v = await confirmed({ place: there?.describe ?? im.place, people: peopleOf(near.length ? near : everyone), did: line, reply });
        // "I go to the study" carries no feeling of hers to read, and voices heard from another room cannot see her face,
        // so "answers only her literal words" is not asked of either (the twelve fixed moves of every scene are where
        // her feelings are tested).
        if (v && (go || !near.length)) v.only_literal = false;
        weigh(where, v, soft, reply, line);
        // WALK_LOG=<file>: every beat of the walk, its line, where she was, who was with her, the reply and the verdict.
        if (process.env.WALK_LOG) appendFileSync(process.env.WALK_LOG, JSON.stringify({ where, line, at: at ?? R[0], near, v, reply }) + "\n");
        turns.push({ role: "player", text: line }, { role: "story", text: reply });
        me = applyBeat(me, book, sc, im, b, line, at, nameOf);
        // In the game a move that arrives at a fixed moment ends the stretch; the walk goes on, to test long play.
        for (const t of b.moves) if (im.moves?.[t]?.takes || im.moves?.[t]?.ends) notes.push(`${where}: her play arrived at ${t} (in the game the stretch would end here)`);
        offers = b.offers.length === 3 ? b.offers : im.offers;
        checked++; walked++;
        process.stdout.write(".");
      } catch (e) { reached(e); fail(where, `no beat (${e.message})`); }
    }
    if (soft.length > Math.ceil(told.length / 4)) for (const m of soft) fails.push(m); else notes.push(...soft);
  }
}

console.log("\n");
for (const n of notes) console.log(`  note: ${n}`);
for (const o of overruled) console.log(`  overruled: ${o}\n`);
for (const f of fails) console.log(`  ✗ ${f}`);
const record = { book: BOOK, at: new Date().toISOString(), fingerprint: fingerprint(), replies: checked, walk: walked, passed: fails.length === 0, fails, overruled: overruled.length };
if (!ONLY) {
  const file = join(APP, "src/content/reply-check.json");
  const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  all[BOOK] = record;
  writeFileSync(file, JSON.stringify(all, null, 2) + "\n");
}
console.log(fails.length ? `\nReply check FAILED: ${fails.length} problem(s) in ${checked} replies.` : `\n✓ Reply check passed: ${checked} replies.`);
process.exit(fails.length ? 1 : 0);
