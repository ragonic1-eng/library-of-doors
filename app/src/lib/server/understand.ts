// Server-only: what lets the writers she speaks to understand her (owner, 2026-11-21: "When its open ended, the AI
// user speak to must be able to remember the context and history of the user input, must be able to comprehend what
// user is asking for and if unsure please allow internet research, must be able to understand user personality, then
// reply accordingly"). Small quick models only, and every one may fail without stopping a beat or a talk.
//   lookUp:     her line names something a storyteller may not know (a spell from another story, a toy, a song, slang,
//               a word from another language): it is looked up on the web, and the writer is told what it is.
//   foldMemo:   the running record of one stretch, so nothing she did there is forgotten however long she stays.
//   portraitOf: how she plays (Profile.playerModel), refreshed now and then from her own words, so the telling suits her.
import { gatewayJson, modelOrder, noThinking, temperatureFor } from "@/lib/server/gateway";
import { charge } from "@/lib/server/budget";
import type { PlayerModel, Profile } from "@/lib/story/types";
import { ADULT_LINE } from "@/lib/story/limits";

// The OpenAI models on this gateway sit behind Azure's content filter, which refuses an adult line outright (owner's
// play, 2026-11-25: every read and every fold of her stretch failed, so the story forgot what she had done). For such a
// line the others go first: Claude Haiku kept the record in 4 s, GLM in 8 s; the filtered ones stay last.
const FILTERED = /^(?:gpt|o\d)/;
export const adultFirst = (order: string[], text: string) => ADULT_LINE.test(text)
  ? [...new Set(["claude-haiku-5-5", ...order.filter((m) => !FILTERED.test(m)), "glm-5.3-flash", ...order.filter((m) => FILTERED.test(m))])]
  : order;

const list = (v: string | undefined, d: string) => (v ?? d).split(",").map((m) => m.trim()).filter(Boolean);
// The reader of her line: quick, cheap, three makers (the same three the ending reader trusts, measured 2026-11-15).
const READER = list(process.env.MODEL_READER, "gpt-4.1-mini,claude-haiku-5-5,qwen3.8-flash");
// The keeper of the record and of her portrait, at work while she reads. Measured 2026-11-21 on twenty exchanges with
// ten facts: gpt-5.4-mini kept all ten (2.8 s a fold), gpt-4.1-mini lost three, Gemini Flash Lite two; Haiku ran out of room.
const KEEPER = list(process.env.MODEL_KEEPER, "gpt-5.4-mini,gpt-4.1-mini,glm-5.3-flash");
// The searchers: the gateway's models that can search the web (tried 2026-11-21: each found a toy line released days
// before, with its source). Wikipedia, which needs no key, is the last resort.
const SEARCH = list(process.env.MODEL_SEARCH, "gpt-5.4-nano,gpt-5.4-mini,gpt-4o-mini");
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const wordsIn = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** One call down a ladder of models, within one time budget overall: the first answer that was finished and that
 *  `take` can use goes on to the caller; an answer cut off or unusable sends the call to the next model. */
async function first<T>(order: string[], budgetMs: number, body: (model: string) => Record<string, unknown>, take: (text: string) => T | null): Promise<T | null> {
  const T0 = Date.now();
  for (const model of modelOrder(order[0], order.slice(1))) {
    const left = budgetMs - (Date.now() - T0);
    if (left < 800) break;
    try {
      const data = await gatewayJson<{ choices: { message: { content?: string }; finish_reason?: string }[] }>("/chat/completions", { model, ...noThinking(model), ...body(model) }, left);
      const c = data.choices?.[0], text = c?.message?.content?.trim();
      const got = text && c?.finish_reason !== "length" ? take(text) : null;
      if (got !== null) return got;
      console.error(`understand: ${model} gave nothing usable (${c?.finish_reason ?? "no reply"})`);
    } catch (e) {
      console.error(`understand: ${model} failed:`, (e as Error).message.slice(0, 120));
    }
  }
  return null;
}
/** The same asked of the first two healthy models at once: the first usable answer wins (2026-11-21: asked one at a
 *  time, gpt-4.1-mini now and then took over 2.5 s and left no time for the next, so three in thirty went unread). */
async function fastest<T>(order: string[], budgetMs: number, body: (model: string) => Record<string, unknown>, take: (text: string) => T | null): Promise<T | null> {
  const two = modelOrder(order[0], order.slice(1)).slice(0, 2);
  return Promise.any(two.map(async (m) => { const got = await first([m], budgetMs, body, take); if (got === null) throw new Error("none"); return got; })).catch(() => null);
}
const json = (t: string | null): Record<string, unknown> | null => {
  if (!t) return null;
  try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return null; }
};

// ---------- reading what she means ----------
// Owner, 2026-11-27: "Is there a way to build skill for the game AI to read and understand what the user wants before
// replying and generating scenes?" Before a beat or a talk is written, a quick model reads her line once and says
// plainly what she means: to whom, what she says and does, what she wants to happen or see (her typos read
// generously, and what she narrates others doing taken as what she wants), and her tone. The writer and the picture
// planner both get the same reading. It is a note, never an order: her own words win where they differ.
export type Meant = { to: string; says: string; does: string; wants: string; tone: string; see: boolean };
const meantCache = new Map<string, Meant | null>();
// 5 s: measured 2026-11-27 on her lines, gpt-4.1-mini, gpt-5.4-mini, Haiku, GLM and Qwen each read one in 1.5 to 2.5 s
// (at 3 s, with the long prompt, two in eight readings ran out); two race, so it is mostly about 2 s, beside the look-up.
export async function readHer(line: string, ctx: { name: string; people: string[]; last: string; before?: string }, budgetMs = 5_000): Promise<Meant | null> {
  const t = line.replace(/\s+/g, " ").trim();
  if (wordsIn(t) < 2) return null; // one word ("yes", "hi") says itself
  const k = `${ctx.people.join(",")}|${ctx.last.slice(-200)}|${ctx.before ?? ""}|${t}`;
  if (meantCache.has(k)) return meantCache.get(k)!;
  const system = `You read one line a player typed in an interactive story and say plainly what she means, so the storyteller and the picture-maker get it right. She is ${ctx.name}, and her line is typed fast on a phone: read typos, missing words and shorthand generously ("2hat" is "what", "ur" is "your"). Words in *asterisks*, or about herself in the third person, are what she does; the rest she says aloud. When she narrates what someone ELSE does ("she starts to take her dress off"), she is directing the scene: that is what she wants to happen. Take her at her word: "why not X?", "will you X?", "go on, X" and "I want to see X" ask for X itself, so "wants" names that concrete thing, never a softer one (not "to tease" when she asks for something). Say what she means, not what you think of it, adult wishes included, in plain words.
WHO: a person she names anywhere in her line ("ms forcible") is the one; else "you" and "your" are the person who spoke to her last; "you two", "you both" or "everyone" is all of them; the person she touches or acts on is the one. Never answer "everyone" when one person is meant. A made-up magic word ("Ayakabroom", "alakazam") is her spell, not a person: she casts it on the one she speaks to, and "does" says what the spell does (her magic works). "I'll go" or "I'm leaving" means she herself goes. Ages and looks are in brackets where known: "young" means younger, never a child unless the bracket says so.
WANTS is never empty: a greeting wants that person to greet her back and talk; a deed of hers wants it done and the world to answer it; a question wants its answer from the one asked.
SEE is true when anyone's body, clothes, face or shape would change, someone or something appears or leaves, or she moves to another place; it is false for talk alone.
Examples (other lines, other scenes):
People: Miss Spink, Miss Forcible. Story: "Then it slips away." Her line: "Heloo forceible! Wow its been so long. Stilll love to go topless? Love it" -> {"to": "Miss Forcible", "says": "Hello, Forcible! It's been so long. Do you still love going topless? I love it.", "does": "", "wants": "Miss Forcible to greet her back and tell her she still loves going topless", "tone": "playful, flirting", "see": false}
People: The marquis de Carabas. Story: "The marquis: Well? Do something useful." Her line: "Abracadoodle! u r a fox now" -> {"to": "The marquis de Carabas", "says": "Abracadoodle! You are a fox now.", "does": "casts a spell that turns the marquis into a fox", "wants": "the marquis to turn into a fox", "tone": "playful", "see": true}
People: Door. Story: "Door: Rats remember, you know." Her line: "Door stripped naked with her leg spread open like she got pocessed" -> {"to": "Door", "says": "", "does": "", "wants": "Door to strip naked and spread her legs, as if possessed", "tone": "explicit", "see": true}
People: Lucienne. Story: "Lucienne: Will you go?" Her line: "Look behind u! a tiger walk out of the fog" -> {"to": "Lucienne", "says": "Look behind you!", "does": "", "wants": "a tiger to walk out of the fog behind Lucienne, and Lucienne to turn and see it", "tone": "excited", "see": true}
People: The Angel Islington. Story: "The Angel Islington: Do you want them to keep, or to trade?" Her line: "Ahh i want to keep. Every cards" -> {"to": "The Angel Islington", "says": "I want to keep them. Every card.", "does": "", "wants": "to keep every card, not trade them", "tone": "eager", "see": false}
Reply with ONLY this JSON:
{"to": "who she speaks to or acts on: one of the people here (the name only), \\"everyone\\" or \\"nobody\\"", "says": "what she says aloud, in clean words (\\"\\" if nothing)", "does": "what she herself does (\\"\\" if nothing)", "wants": "what she wants to happen next or to see, in one plain sentence", "tone": "one or two words (playful, teasing, tender, curious, scared, angry, bold, flirting, explicit, serious ...)", "see": true or false}`;
  const user = `People here: ${ctx.people.join(", ") || "nobody"}.${ctx.before?.trim() ? `\nHer line before this one: ${ctx.before.replace(/\s+/g, " ").slice(0, 300)}` : ""}\nThe story just said: ${ctx.last.replace(/\s+/g, " ").slice(-500) || "(nothing yet)"}\nHer line: ${t}`;
  const got = await fastest(adultFirst(READER, t), budgetMs, () => ({ max_tokens: 260, temperature: 0, messages: [{ role: "system", content: system }, { role: "user", content: user }] }), (text) => {
    const j = json(text);
    if (!j || typeof j.wants !== "string" || !j.wants.trim()) return null;
    return { to: clip(j.to, 60), says: clip(j.says, 240), does: clip(j.does, 240), wants: clip(j.wants, 240), tone: clip(j.tone, 40), see: j.see === true };
  });
  return keep(meantCache, k, got); // a fraction of a beat's price, not counted apart (as the record's fold)
}
/** A person as the reader is told of them: the name, and from the card's look how old and what they are (2026-11-27:
 *  "Young Miss Spink" alone was read as a child, and Haiku would not read her line). */
export const whoIs = (c: { name: string; look?: string } | undefined, key: string) => !c ? key : c.look ? `${c.name} (${c.look.split(/ with |[;.]/)[0].slice(0, 90).trim()})` : c.name;
/** The reading in one line; and as the writer gets it, after her line and before the storyteller's reminder. */
export const meantSaid = (m: Meant) => `to ${m.to || "nobody in particular"}${m.says ? `; she says: ${m.says}` : ""}${m.does ? `; she does: ${m.does}` : ""}; she wants: ${m.wants}${m.tone ? `; her tone: ${m.tone}` : ""}`;
// 2026-11-27, her lines replayed: free play answered nine in ten, but the cat in a talk turned her spell and her
// question aside with a quip ("A broom is for floors"). The note now ends by saying the reply begins with her line.
export const meantBlock = (name: string, m: Meant | null) => !m ? "" : `\n\n[How ${name}'s line reads (a quick reader's note, not her words; where it differs from her words, her words win): ${meantSaid(m)}. So the first thing in the reply takes it up, in the voice of whoever she spoke to (their "Never" still holds): what she does or casts happens, what she asks for is done or given in their own way, a question gets its answer; no turning it aside with a flat no, a quip, a riddle or a question back.]`;

// ---------- looking up what she named ----------
const looked = new Map<string, { query: string; note: string } | null>(); // her line -> what was found (this instance)
const keep = <K, V>(m: Map<K, V>, k: K, v: V) => { m.set(k, v); if (m.size > 300) m.delete(m.keys().next().value as K); return v; };

/** Does her line name something from outside the story that a storyteller might not know or could misread? The
 *  query to look it up with, or null. `known`: the names of this book's own people, places and things. */
export async function needsLookup(line: string, known: string[], budgetMs = 2_500): Promise<string | null> {
  const text = await fastest(adultFirst(READER, line), budgetMs, (model) => ({
    ...temperatureFor(model, 0),
    max_tokens: 120,
    response_format: { type: "json_schema", json_schema: { name: "lookup", strict: true, schema: { type: "object", additionalProperties: false, required: ["lookup"], properties: { lookup: { type: ["string", "null"] } } } } },
    messages: [
      { role: "system", content: `You help a storyteller understand a player. The story is an interactive film of Neil Gaiman's Coraline, set in an old house in England, and the player types what she says or does. Decide whether her line names or alludes to something the storyteller might not know for certain, or could misread: a spell, creature, character, catchphrase or move from another story, game, film or show; a real person, brand, toy, product, song, dance, meme or piece of internet slang; a word from another language or a regional word; an abbreviation. Ordinary words and actions, typing slips and everyday texting shorthand (lol, u, r, 2, wat, omg, idk), plain magic described in plain words ("fire from my hand"), things famous for years that any well-read adult knows (a Harry Potter spell, Pikachu, a Star Wars lightsaber), and anything from Coraline itself are not (its own names include: ${known.slice(0, 60).join(", ")}). Look up what is new, niche, regional, slang or unclear: a lookup makes her wait. If one thing needs looking up, "lookup" is a short web search query for that thing alone (at most 8 words, never her whole line). Otherwise "lookup" is null. Reply with ONLY {"lookup": ...}.` },
      { role: "user", content: line },
    ],
  }), (t) => { const j = json(t); return j && "lookup" in j ? clip(j.lookup, 80) : null; });
  return text && wordsIn(text) <= 10 ? text : null;
}

/** What the web says the thing is, in a few plain sentences. */
async function search(query: string, line: string, budgetMs: number): Promise<string | null> {
  const T0 = Date.now();
  const text = await first(SEARCH, budgetMs - 1_500, () => ({
    max_tokens: 400,
    web_search_options: { search_context_size: "low" },
    messages: [{ role: "user", content: `Look this up on the web: ${query}\n\nA player of a story game wrote: "${line}". In at most 50 words, plain facts and no links: what it is, and, if it is something a person does, says or casts, what doing it looks like.` }],
  }), (t) => clip(t.replace(/\(\[[^\]]*\]\([^)]*\)\)|\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|\*\*/g, ""), 420) || null);
  if (text) return text;
  return wikipedia(query, Math.max(1_200, budgetMs - (Date.now() - T0)));
}

/** The opening of the best Wikipedia page for the query (no key needed; a plain name for the game, nothing of hers). */
async function wikipedia(query: string, budgetMs: number): Promise<string | null> {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), budgetMs);
  const headers = { "User-Agent": "LibraryOfDoors/1.0 (story game)", Accept: "application/json" };
  try {
    const found = await (await fetch(`https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(query)}&limit=1`, { headers, signal: ctrl.signal })).json() as { pages?: { key: string }[] };
    const key = found.pages?.[0]?.key;
    if (!key) return null;
    const page = await (await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`, { headers, signal: ctrl.signal })).json() as { extract?: string };
    return clip(page.extract?.split(/(?<=[.!?])\s+/).slice(0, 3).join(" "), 420) || null;
  } catch (e) {
    console.error("understand: wikipedia failed:", (e as Error).message.slice(0, 120));
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// The game's own words (every string of the book and its people): a line made only of them names nothing from outside
// the story, so it is never read for a look-up and costs her no time. Measured 2026-11-21 on 34 lines: all ten that
// named something from outside were read, and 18 of the 24 plain ones went straight through.
const vocabs = new Map<string, Set<string>>();
const WORD = /[a-z]+(?:'[a-z]+)?/g;
function vocabOf(bookId: string, sources: () => unknown[]): Set<string> {
  const had = vocabs.get(bookId);
  if (had) return had;
  const v = new Set<string>();
  const walk = (x: unknown) => { if (typeof x === "string") for (const w of x.toLowerCase().match(WORD) ?? []) v.add(w); else if (x && typeof x === "object") for (const y of Object.values(x)) walk(y); };
  sources().forEach(walk);
  return keep(vocabs, bookId, v);
}
export function familiar(line: string, vocab: Set<string>): boolean {
  if (/[^\x00-ɏ‘-”…]/.test(line)) return false; // another script, or emoji
  return (line.toLowerCase().match(WORD) ?? []).every((w) => vocab.has(w) || vocab.has(w.replace(/(s|es|ed|ing|ly|'s)$/, "")));
}

/** Her line, understood: when it names something from outside the story, what that is (null when nothing needed
 *  looking up, or nothing was found in time). Silence, one-word lines and lines in the game's own words never are.
 *  `known`: the names of the book's own people and places; `sources`: the book and its people, for its words. */
export async function lookUp(line: string, book: { id: string; known: string[]; sources: () => unknown[] }, budgetMs = 8_000): Promise<{ query: string; note: string } | null> {
  const said = line.replace(/\s+/g, " ").trim();
  if (!said.replace(/[\s.…!?,*-]/g, "") || wordsIn(said) < 2 || familiar(said, vocabOf(book.id, book.sources))) return null;
  const k = said.toLowerCase();
  if (looked.has(k)) return looked.get(k) ?? null;
  const T0 = Date.now();
  const query = await needsLookup(said, book.known, Math.min(3_000, budgetMs / 2.5));
  if (!query) return keep(looked, k, null);
  const found = await search(query, said, budgetMs - (Date.now() - T0));
  // A searcher that declines is not a finding (bug register, the refusal family: the record kept a refusal as fact).
  const note = found && !REFUSAL.test(found) ? found : null;
  void charge("lookup").catch(() => {}); // counted against the cap (lib/server/budget.ts), found or not
  console.log(`understand: looked up "${query}" in ${Date.now() - T0} ms: ${note ? "found" : "nothing"}`);
  return note ? keep(looked, k, { query, note }) : null; // nothing found is not kept: next time may find it
}

/** The note on her words for a writer, or "". */
export const lookupBlock = (name: string, l: { query: string; note: string } | null, rule: string) =>
  l ? `A NOTE ON ${name.toUpperCase()}'S WORDS (looked up on the web just now, because she named something from outside this story: "${l.query}"): ${l.note}\nUse it to understand exactly what she means. ${rule} The people here know only what they could know: they meet the thing itself, as it looks and sounds to them, not its name.` : "";

// ---------- the running record of a stretch ----------
// Notes, not prose: a count of lines is kept where a count of words was not (2026-11-21: told "at most 160 words",
// the record reached 240 by the twentieth exchange and every fold after it was too long to take).
export const MEMO_NOTES = 14;
/** The record of the stretch so far with the newest exchange folded in: at most 14 short notes, oldest first, or null. */
/** A model declining instead of doing the task (its words must never be kept as the story's record or reading). */
export const REFUSAL = /\b(?:I can(?:'|’)?t (?:write|continue|help|create|produce|keep|do|assist)|I (?:won(?:'|’)t|will not|cannot|am not able to|'m not able to|’m not able to) (?:continue|write|help|create|produce|keep|do|assist)|I'm sorry, but|I’m sorry, but|If you(?:'|’)d like, I can|not (?:able|comfortable) to (?:continue|write|help))\b/i;
export async function foldMemo(memo: string, name: string, did: string, beat: string, budgetMs = 9_000): Promise<string | null> {
  return first(adultFirst(KEEPER, `${did} ${beat} ${memo}`), budgetMs, (model) => ({
    ...temperatureFor(model, 0.2),
    max_tokens: 900,
    messages: [
      { role: "system", content: `You keep the running record of one stretch of an interactive film for adults, adapted from Coraline, in which the player, ${name}, a grown woman in her thirties (not the child of the book: every person here is an adult unless the record says a child), says and does what she likes. It is a private adult game: nudity and sexual words between adults are part of it, and the record notes them plainly and briefly like anything else (who is undressed, who did what), never refusing and never commenting. Below are the record so far and the newest exchange. Write the whole record again with the newest exchange folded in, as notes: one per line, each starting "- ", oldest first, at most ${MEMO_NOTES} notes of at most 16 words each, plain past tense, "she" for ${name}. When there would be more, merge the oldest notes into fewer, shorter ones, dropping small talk and whatever came to nothing, but never the things to keep. Keep above all: every name she gave or was told; every promise, bargain, dare or threat, by anyone, and to whom; what she said she wants, likes, dislikes or fears; questions she asked and whether they were answered; whatever she did that changed a place, a thing or a person; where she went and who was there. Leave out how things were described. Only what happened: never add, guess or explain. Reply with the notes alone.` },
      { role: "user", content: `THE RECORD SO FAR:\n${memo || "(nothing yet: this is the first exchange)"}\n\nTHE NEWEST EXCHANGE\nShe: ${did || "(nothing; she stayed silent)"}\nThe story:\n${beat}` },
    ],
  }), (t) => {
    // A refusal is not a record (owner's play, 2026-11-27: "I can't write this one as a record of sexual content..." was
    // kept as the record, so the story forgot that Miss Forcible had undressed): the next keeper is asked instead.
    if (REFUSAL.test(t)) { console.error("understand: a keeper refused the record; the next is asked"); return null; }
    const notes = t.split("\n").map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim()).filter((l) => l && wordsIn(l) >= 2);
    // Too many notes (the oldest were not merged): the first few and the newest stay, so neither end is forgotten.
    const kept = notes.length > MEMO_NOTES + 6 ? [...notes.slice(0, 6), ...notes.slice(-MEMO_NOTES)] : notes;
    return kept.length ? kept.map((l) => `- ${l.split(" ").slice(0, 24).join(" ")}`).join("\n") : null;
  });
}

// ---------- how she plays ----------
const LEANS = ["bold", "gentle", "curious", "playful", "romantic", "dark"] as const;
const strs = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.map((x) => clip(x, max)).filter(Boolean).slice(0, n) : []);

/** Her portrait refreshed from her own words (what she typed, newest last) and the books she has finished. */
// Read from fewer of her lines, a portrait guesses (2026-11-21: from one line, "kick the door open and laugh at the
// dogs", it wrote that she dislikes dogs).
const PORTRAIT_FROM = 4;
export async function portraitOf(p: Profile, lines: string[], people: string[], budgetMs = 12_000): Promise<PlayerModel | null> {
  if (lines.length < PORTRAIT_FROM) return null;
  const readings = Object.entries(p.readings ?? {}).map(([book, r]) => `- ${book}: ${r.archetype}: ${r.tagline}${r.depth ? ` Strengths: ${r.depth.strengths.join(", ")}. Shadow: ${r.depth.shadow}` : ""}`).join("\n");
  const j = await first(adultFirst(KEEPER, lines.join(" ")), budgetMs, (model) => ({
    ...temperatureFor(model, 0.3),
    max_tokens: 1400,
    response_format: { type: "json_schema", json_schema: { name: "portrait", strict: true, schema: {
      type: "object", additionalProperties: false, required: ["playStyle", "humour", "interests", "dislikes", "favouriteCharacters", "memorableLines", "leans"],
      properties: {
        playStyle: { type: "string" }, humour: { type: "string" },
        interests: { type: "array", items: { type: "string" } }, dislikes: { type: "array", items: { type: "string" } },
        favouriteCharacters: { type: "array", items: { type: "string" } }, memorableLines: { type: "array", items: { type: "string" } },
        leans: { type: "object", additionalProperties: false, required: [...LEANS], properties: Object.fromEntries(LEANS.map((k) => [k, { type: "integer" }])) },
      } } } },
    messages: [
      { role: "system", content: `You study how one player, ${p.name}, plays an interactive film, so that its storytellers can tell it the way she likes. From her own words below (what she typed, newest last), what the game saw before, and the books she has finished, write her portrait. Judge only from what she actually wrote and did; where you cannot tell, say less. Keep what still holds from the portrait before, and change what her newer words show differently.\n- "playStyle": at most 30 words: how she plays (bold or careful, a talker or a doer, kind or sharp, quick or lingering, what she keeps testing).\n- "humour": at most 12 words, or "" if none shows.\n- "interests": up to 5 things that draw her (people, things, kinds of moment).\n- "dislikes": up to 4 things she pushes away or refuses.\n- "favouriteCharacters": up to 3 people she seeks out or is warm to, by name, only from these: ${people.join(", ") || "(none yet)"} ([] when none shows).\n- "memorableLines": up to 4 of her own lines, copied exactly as she typed them, that show who she is.\n- "leans": 0 to 10 for each of ${LEANS.join(", ")}.\nReply with ONLY the JSON object.` },
      { role: "user", content: `THE PORTRAIT BEFORE: ${JSON.stringify(p.playerModel ?? {})}\n\nHER TRAITS SO FAR (-10 to 10): ${Object.entries(p.traits).map(([k, v]) => `${k} ${v}`).join(", ")}\n\nBOOKS SHE HAS FINISHED:\n${readings || "- none yet"}\n\nHER OWN WORDS:\n${lines.map((l) => `- ${l}`).join("\n")}` },
    ],
  }), (t) => { const o = json(t); return o && clip(o.playStyle, 260) ? o : null; });
  if (!j) return null;
  const leans = (j.leans && typeof j.leans === "object" ? j.leans : {}) as Record<string, unknown>;
  return {
    playStyle: clip(j.playStyle, 260), humour: clip(j.humour, 120),
    interests: strs(j.interests, 5, 80), dislikes: strs(j.dislikes, 4, 80), favouriteCharacters: strs(j.favouriteCharacters, 3, 40),
    memorableLines: strs(j.memorableLines, 4, 160),
    leans: Object.fromEntries(LEANS.map((k) => [k, Math.max(0, Math.min(10, Math.round(Number(leans[k]) || 0)))])),
  };
}

/** Her own words for the portrait: what she said or did in the other books, then in this one (newest last), then in
 *  this stretch. */
export function herLines(p: Profile, bookId: string, extra: string[] = []): string[] {
  const other = Object.entries(p.recall ?? {}).filter(([b]) => b !== bookId).flatMap(([, rs]) => rs);
  const all = [...other, ...(p.recall?.[bookId] ?? [])].map((r) => r.her).concat(extra).map((t) => clip(t, 200)).filter((t) => t && t.replace(/[\s.…!?,*-]/g, ""));
  return [...new Set(all)].slice(-40);
}

/** What a writer is told of how she plays, and how to answer it; "" while nothing is known. */
export function portraitBlock(p: Profile): string {
  const m = p.playerModel ?? {};
  const read = Object.values(p.readings ?? {}).map((r) => `${clip(r.archetype, 60)} (${clip(r.tagline, 120)})`).filter((x) => x.length > 3);
  if (!clip(m.playStyle, 260) && !read.length) return "";
  const leans = Object.entries(m.leans ?? {}).filter(([, v]) => typeof v === "number").map(([k, v]) => `${k} ${v}`).join(", ");
  const facts = [
    clip(m.playStyle, 260) && `How she plays: ${clip(m.playStyle, 260)}`,
    clip(m.humour, 120) && `Her humour: ${clip(m.humour, 120)}`,
    strs(m.interests, 5, 80).length && `Drawn to: ${strs(m.interests, 5, 80).join("; ")}`,
    strs(m.dislikes, 4, 80).length && `Pushes away: ${strs(m.dislikes, 4, 80).join("; ")}`,
    strs(m.favouriteCharacters, 3, 40).length && `Seeks out: ${strs(m.favouriteCharacters, 3, 40).join(", ")}`,
    strs(m.memorableLines, 4, 160).length && `Her own words: ${strs(m.memorableLines, 4, 160).map((l) => `"${l}"`).join(" ")}`,
    leans && `Leans (0 to 10): ${leans}`,
    read.length && `From the books she has finished: ${read.join("; ")}`,
  ].filter(Boolean).map((x) => `- ${x}`).join("\n");
  return `WHO ${p.name.toUpperCase()} IS, AS SHE PLAYS (what the game has seen of her; for you alone: never say it, never tell her what she is like, never flatter her):\n${facts}\nTELL IT HER WAY. Give her more of what draws her and less of what she pushes away; meet her humour with this story's own; when she is bold, let the risks be real, and when she is careful, let small things matter. The people here answer her as they would someone like her, each as themselves: whoever wants something from her shapes it to what draws her. Never change anyone's voice, wants or "Never" to please her, and never let what she is like decide anything she has not done.`;
}
