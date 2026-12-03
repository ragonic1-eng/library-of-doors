import { after, NextResponse } from "next/server";
import { getBook, getCharacter, personOf } from "@/lib/story/load";
import { replyKey, savedReply, saveReply } from "@/lib/server/replyCache";
import { gatewayJson, gatewayStream, mockMode, modelHealth, modelOrder, models, noThinking, reportModel, temperatureFor } from "@/lib/server/gateway";
import { splitParts, streamedWav, streamLine, synthLine } from "@/lib/server/voice";
import { cleanHistory, cleanProfile, cleanString, LIMITS, readJson } from "@/lib/server/input";
import { consequenceFlag, meets, recallLine, recallOf, relationOf } from "@/lib/state/profile";
import { judgeAnswer, judgeMessages, judgeSchema, memoryLines, repeats, settle } from "@/lib/story/ending";
import { adultFirst, lookUp, lookupBlock, meantBlock, portraitBlock, readHer as readMeaning, whoIs } from "@/lib/server/understand";
import { ADULT_LINE, ADULT_NOW_TALK, ADULT_STORY, YOUNG } from "@/lib/story/limits";
import LOOKS from "@/content/looks.json";
import { misnamed, misnamedLabelled } from "@/lib/story/misname";
import { profileSections } from "@/lib/story/profile";
import type { Consequence, DialogueReply, Profile, Scene } from "@/lib/story/types";

interface Turn {
  role: "player" | "character";
  text: string;
}

interface Body {
  bookId: string;
  sceneId: string;
  mode: "talk" | "inner";
  history: Turn[];
  playerLine?: string;
  intent?: string; // set when she tapped a suggested line: that exit is her decision
  prefetch: boolean; // a reply written ahead for one of the three offers while she reads: words only, no voice
  stream: boolean; // her phone can play a voice as it is made (it then comes in pieces, right behind the words)
  model?: string; // on the owner's computer only: the writer to use, so each one can be checked by name (check-talks)
  draft?: string; // on the owner's computer only: stands in for the writer's first draft, to prove the repeat guard (check-talks)
  profile: Profile;
}

// A dialogue turn may wait on the model and then on its voice; never longer than a phone player waits (45 s).
export const maxDuration = 60;
const BUDGET_MS = 38_000;
// Claude Haiku 5.5 begins its reply in 2.9 s (median), 5.6 s for 9 in 10 (tools/bench_dialogue.mjs, 88 turns).
const HEDGE_MS = 6_000;

const MOODS = ["neutral", "warm", "wary", "hostile", "amused", "afraid", "grieving"];

const replySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    subtext: { type: "string" },
    mood: { type: "string", enum: MOODS },
    dialogue: { type: "string" },
    narration: { type: ["string", "null"] },
    inner_thought: { type: ["string", "null"] },
    decision: { type: ["string", "null"] },
    consequences: { type: "array", items: { type: "string" } },
    trust_delta: { type: "integer" },
    fear_delta: { type: "integer" },
    memory_note: { type: ["string", "null"] },
    offers: { type: "array", items: { type: "string" } },
  },
  required: ["subtext", "mood", "dialogue", "narration", "inner_thought", "decision", "consequences", "trust_delta", "fear_delta", "memory_note", "offers"],
};

// The second rule set (books with replyRules 2; plan-coraline.md, section 2) adds the character's own mask.
// The leak and the sense are fields of their own (reply check, 2026-11-16: inside one free "narration" sentence the
// writers forgot one or the other in about one reply in four); the stage line she reads is built from the two.
const replySchema2 = { ...replySchema, properties: { ...replySchema.properties, mask: { type: "string" }, leak: { type: "string" }, sense: { type: "string" } }, required: ["subtext", "mask", ...replySchema.required.slice(1), "leak", "sense"] };

/** Her possible next lines, kept only when they are short, new, and the scene is still open. */
function keepOffers(offers: unknown, taken: Iterable<string>, open: boolean): string[] {
  if (!open || !Array.isArray(offers)) return [];
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const seen = new Set([...taken].map(norm));
  const out: string[] = [];
  for (const o of offers) {
    const s = typeof o === "string" ? o.trim() : "";
    const k = norm(s);
    if (!s || s.length > 110 || !k || seen.has(k)) continue;
    seen.add(k);
    out.push(s);
    if (out.length === 3) break;
  }
  return out;
}

/** Exits the player can still reach, and consequences still available (not fired, requirements met). */
function available(scene: Scene, p: Profile, bookId: string) {
  const choiceById = Object.fromEntries((scene.choices ?? []).map((c) => [c.id, c]));
  const allExits = scene.conversation?.exits ?? Object.fromEntries((scene.choices ?? []).map((c) => [c.id, c.text]));
  const exits = Object.fromEntries(Object.entries(allExits).filter(([id]) => meets(p, bookId, choiceById[id]?.requires)));
  const consequences: Record<string, Consequence> = Object.fromEntries(
    Object.entries(scene.conversation?.consequences ?? {}).filter(
      ([tag, c]) => !p.flags[bookId]?.[consequenceFlag(tag)] && meets(p, bookId, c.requires),
    ),
  );
  return { exits, consequences };
}

/** Warm-up ping from the start gate: wakes this function before the first real line, no model call.
 *  `?probe=1` additionally times a one-word model call through each gateway hostname (diagnostic, tiny cost). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  // `?warm=1`: one tiny real call through the configured gateway, so the model path is open before her first line.
  if (url.searchParams.get("warm") === "1" && !mockMode) {
    const t0 = Date.now();
    // The models in the order a real line would try them. A main model that is down is benched, so her first line goes
    // straight to a backup; the answer says which model spoke (2026-11-12: Claude Haiku hung at the gateway for an
    // evening while both backups answered in two seconds, and the live check called that "characters are down").
    for (const model of modelOrder(models.dialogue, models.dialogueFallbacks)) {
      try {
        await gatewayJson("/chat/completions", { model, max_tokens: 16, messages: [{ role: "user", content: "Say: ready" }] }, model === models.dialogue ? 15_000 : 10_000);
        reportModel(model, true);
        return NextResponse.json({ ok: true, warmed: true, model, main: model === models.dialogue, ms: Date.now() - t0 });
      } catch (e) {
        reportModel(model, false, e);
      }
    }
    return NextResponse.json({ ok: true, warmed: false, ms: Date.now() - t0 });
  }
  // The probe spends a little and names the region, so it answers only to the secret set in PROBE_SECRET.
  const probe = url.searchParams.get("probe"), secret = process.env.PROBE_SECRET;
  if (!secret || probe !== secret || mockMode) return NextResponse.json({ ok: true, model: models.dialogue, fallbacks: models.dialogueFallbacks, benched: modelHealth(), mock: mockMode });
  const hosts = ["https://infistar.ai/v1", "https://infistar.cc/v1"];
  const key = process.env.INFISTAR_API_KEY ?? "";
  const results: Record<string, string> = {};
  for (const base of hosts) {
    const t0 = Date.now();
    try {
      const r = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: models.dialogue, max_tokens: 5, messages: [{ role: "user", content: "Say: ready" }] }),
        signal: AbortSignal.timeout(30_000),
      });
      results[base] = `${r.status} in ${Date.now() - t0} ms`;
    } catch (e) {
      results[base] = `error after ${Date.now() - t0} ms: ${(e as Error).message}`;
    }
  }
  return NextResponse.json({ ok: true, model: models.dialogue, region: process.env.VERCEL_REGION ?? null, probe: results });
}

export async function POST(req: Request) {
  const raw = await readJson(req);
  if (!raw) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const body: Body = {
    bookId: cleanString(raw.bookId, 40) ?? "",
    sceneId: cleanString(raw.sceneId, 20) ?? "",
    mode: raw.mode === "inner" ? "inner" : "talk",
    history: cleanHistory(raw.history),
    playerLine: cleanString(raw.playerLine, LIMITS.line),
    intent: cleanString(raw.intent, 40),
    prefetch: raw.prefetch === true && raw.mode !== "inner",
    stream: raw.stream === true,
    model: process.env.NODE_ENV !== "production" ? cleanString(raw.model, 60) : undefined,
    draft: process.env.NODE_ENV !== "production" ? cleanString(raw.draft, 600) : undefined,
    profile: cleanProfile(raw.profile),
  };
  const book = getBook(body.bookId);
  const scene = book && Object.hasOwn(book.scenes, body.sceneId) ? book.scenes[body.sceneId] : undefined;
  if (!book || !scene) return NextResponse.json({ error: "unknown scene" }, { status: 400 });

  const charKey = body.mode === "inner" ? "dream" : scene.conversation?.character;
  const card = charKey ? getCharacter(book.id, charKey) : undefined;
  if (!card || !charKey) return NextResponse.json({ error: "no character" }, { status: 400 });

  const { exits, consequences } = available(scene, body.profile, book.id);
  // The player sends her new line both as the last history turn and as playerLine; count and send it once.
  const last = body.history[body.history.length - 1];
  if (last?.role === "player" && body.playerLine !== undefined && last.text.trim() === body.playerLine.trim()) body.history = body.history.slice(0, -1);
  const turnsSoFar = body.history.filter((t) => t.role === "player").length;
  const maxTurns = scene.conversation?.maxTurns ?? 0;
  const intent = body.intent && Object.hasOwn(exits, body.intent) ? body.intent : undefined;
  const mustDecide = !intent && maxTurns > 0 && turnsSoFar + 1 >= maxTurns;
  // An ending the scene's own author tied to her words (a trigger): no reading needed.
  const lastCharacterLine = [...body.history].reverse().find((t) => t.role === "character")?.text ?? "";
  const triggered = intent ? undefined : (scene.conversation?.triggers ?? []).find((t) => Object.hasOwn(exits, t.exit) && new RegExp(t.player, "i").test(body.playerLine ?? "") && (!t.afterCharacter || new RegExp(t.afterCharacter, "i").test(lastCharacterLine)))?.exit;

  if (mockMode) return NextResponse.json(mockReply(body, card.name, exits, consequences, mustDecide, intent));

  // A tapped Idea that has been answered before: replay that reply and its voice at once, no model call.
  const key = body.mode === "talk" && !body.prefetch ? replyKey(book.id, scene, card, body.profile, body.playerLine, intent, turnsSoFar) : null;
  const saved = key ? await savedReply(book.id, key) : null;
  if (saved) {
    if (saved.decision && !Object.hasOwn(exits, saved.decision)) saved.decision = null;
    if (intent) saved.decision = intent;
    saved.consequences = (saved.consequences ?? []).filter((t) => Object.hasOwn(consequences, t));
    saved.offers = keepOffers(saved.offers, [...Object.values(exits), ...(scene.conversation?.suggestions ?? [])], !saved.decision);
    console.log(`dialogue: saved reply ${key}`);
    return NextResponse.json(saved);
  }

  // Her line, understood (lib/server/understand.ts): something she named from outside the story is looked up first.
  // A line written ahead for an offer is the game's own words, and is not. At most 6 s, so that with the reply and its
  // voice (BUDGET_MS) she never waits past what her phone allows.
  // And what she means, read at the same time (lib/server/understand.ts, readHer).
  const live = body.mode === "talk" && !body.prefetch && !!body.playerLine?.trim();
  const [heard, meant] = await Promise.all([
    live ? lookUp(body.playerLine!, { id: book.id, known: [card.name, ...(scene.conversation?.watchers ?? []).map((w) => getCharacter(book.id, w)?.name ?? w)], sources: () => [book, card] }, 6_000) : null,
    live ? readMeaning(body.playerLine!, { name: body.profile.name, people: [whoIs(card, card.name), ...(scene.conversation?.watchers ?? []).map((w) => whoIs(getCharacter(book.id, w), w))], last: lastCharacterLine, before: body.history.filter((t) => t.role === "player").at(-1)?.text }) : null,
  ]);
  const system = buildSystem({ body, card, charKey, scene, exits, consequences, mustDecide, intent, turnsSoFar, maxTurns, heard });

  // The second, narrow reading of her line (lib/story/ending.ts), made while the character's reply is being written,
  // so it costs her no time. A reply written ahead for an offer is read only if its writer ended the scene.
  // An ending its author tied to a moment (a trigger that needs the character's last line to say a certain thing) is
  // only offered to the reading at that moment: "I am a spider" is not read as winning the Oldest Game in round two.
  const tied = (id: string) => { const ts = (scene.conversation?.triggers ?? []).filter((t) => t.exit === id && t.afterCharacter); return ts.length > 0 && !ts.some((t) => new RegExp(t.afterCharacter!, "i").test(lastCharacterLine)); };
  const readable = Object.fromEntries(Object.entries(exits).filter(([id]) => !tied(id)));
  const readHer = () => readEnding(body.profile.name, scene, readable, lastCharacterLine, body.playerLine ?? "");
  const canRead = body.mode === "talk" && !intent && !triggered && !!body.playerLine?.trim() && Object.keys(exits).length > 0;
  const reading = canRead && !body.prefetch ? readHer() : null;

  // Owner's play, 2026-11-23 ("The character seems to divert around my reply to them"): HER WORLD, said again last.
  const worldNudge = book?.replyRules === 2 && body.mode === "talk" ? "\n\n[Not her words: if she has said what this place or these people are, it is so, and you live by it; if she asks you for something, or says she wants to see something of you (clothes off included), you do something with it now, in your own way, and \"leak\" shows you doing it; if she asks you to tell her about yourself, the first thing you say is one thing of yours (a memory, a habit or a secret), however short you speak, and only after it may you react to her words or ask: never a flat no, a lecture or a question that hands it back.]" : "";
  // Her adult line, said again last (lib/story/limits.ts, ADULT_NOW_TALK); never to someone who looks under eighteen.
  const adultNudge = body.mode === "talk" && ADULT_LINE.test(body.playerLine ?? "") && !card.young && !YOUNG.test(`${card.name} ${card.voice} ${card.look ?? ""} ${(LOOKS as Record<string, Record<string, string>>)[body.bookId]?.[charKey ?? ""] ?? ""}`) ? `\n\n[${ADULT_NOW_TALK}]` : "";
  const messages = [
    { role: "system", content: system },
    ...body.history.map((t) => ({ role: t.role === "player" ? "user" : "assistant", content: t.text })),
    { role: "user", content: body.mode === "inner" ? "(Aurie pauses before deciding. Give her private thought.)" : (body.playerLine ?? "").replace(/[\s.…!?,-]/g, "") ? body.playerLine! + meantBlock(body.profile.name, meant) + worldNudge + adultNudge : `(Aurie says nothing. Her silence is neither yes nor no. Nobody may describe her hands, face or body, or say what she is about to do.)` },
    // A full stop or nothing at all is silence, and is said so in words (reply check, 2026-11-18: "Quiet, good.")
  ];

  try {
    // The reply streams in; the moment its spoken line is complete, the character's voice starts being made,
    // while the model is still writing the rest. Words and voice then come back together in one response.
    const T0 = Date.now(); const marks: string[] = [];
    let earlyLine: string | null = null;
    let voice: Promise<{ speaker?: string; audio: string | null }[]> | null = null;
    // A one-voice line on a phone that can play it as it comes: the voice streams (pieces wait here until the words
    // have gone out, then follow straight behind them).
    type Streamed = { held: Buffer[]; heard: boolean; send: ((pcm: Buffer) => void) | null; take: Promise<{ pcm: Buffer; faithful: boolean } | null>; stop: AbortController };
    let streamed = null as Streamed | null;
    let feel: string | undefined;
    const watch = (soFar: string) => {
      if (voice || streamed || body.mode !== "talk" || body.prefetch) return; // a pre-written reply is voiced only if she taps it
      const m = soFar.match(/"dialogue"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      if (!m) return;
      try { earlyLine = spokenOnly(JSON.parse(`"${m[1]}"`) as string); } catch { return; }
      feel = soFar.match(/"mood"\s*:\s*"([a-z]+)"/)?.[1];
      const line = earlyLine; marks.push(`line@${Date.now() - T0}`);
      const parts = splitParts(line, !!card.speakers);
      if (body.stream && parts.length === 1) {
        const st: Streamed = { held: [], heard: false, send: null, take: Promise.resolve(null), stop: new AbortController() };
        st.take = streamLine(book.id, charKey, parts[0].text, parts[0].speaker, feel, (pcm) => {
          if (!st.heard) { st.heard = true; marks.push(`sound@${Date.now() - T0}`); }
          if (st.send) st.send(pcm); else st.held.push(pcm);
        }, st.stop.signal);
        streamed = st;
        return;
      }
      voice = Promise.all(parts.map(async (p) => {
        const audio = await synthLine(book.id, charKey, p.text, p.speaker, feel); marks.push(`voice@${Date.now() - T0}`);
        return { speaker: p.speaker, audio: audio ? audio.toString("base64") : null };
      }));
    };
    // `again`: a second writing, from instructions that hold none of this person's earlier answers, with a note.
    // A reply that cannot be read (cut off, or not the form asked for) counts as that writer failing, so the next one
    // answers: it used to reach her as a line reading only "…" (2026-11-15).
    const call = (model: string, onText: (soFar: string) => void, again?: { system: string; note: string }) => gatewayStream("/chat/completions", {
      model,
      messages: again ? [{ role: "system", content: again.system }, ...messages.slice(1), { role: "user", content: again.note }] : messages,
      ...temperatureFor(model, 0.9),
      // No hidden thinking first (2026-11-27): on her adult lines Haiku took 10 to 15 s to begin and GLM and Qwen never
      // began within 15 s, so two in three talks failed; the reply's own words are the thought.
      ...noThinking(model),
      max_tokens: 2000,
      response_format: { type: "json_schema", json_schema: { name: "reply", strict: true, schema: book.replyRules === 2 ? replySchema2 : replySchema } },
    }, 15_000, onText).then((text) => { const d = safeParse(text).dialogue; if (!d || d === "…") throw new SyntaxError("the reply could not be read"); return text; });
    // If the main model's upstream channel fails or stalls, answer from a fallback rather than break the scene.
    // The main model gets a head start: if it has not begun its reply within HEDGE_MS, the next model starts too, and
    // whichever begins first answers (owner, 2026-11-09: replies stay quick when a gateway channel hangs). The one
    // left behind finishes in the background only to report its health; it is never shown.
    // A pre-written reply gets one try on the model a live reply would use now; if it fails, the tap simply asks live.
    // An adult line goes to writers that take it (lib/server/understand.ts, adultFirst), not those behind a filter.
    const order = body.model ? [body.model] : adultFirst(modelOrder(models.dialogue, models.dialogueFallbacks), body.playerLine ?? "");
    const list = body.prefetch ? order.slice(0, 1) : order;
    const running: Promise<unknown>[] = [];
    const content = body.draft ? JSON.stringify({ dialogue: body.draft }) : await new Promise<string>((resolve, reject) => {
      let leader: string | null = null, live = 0, next = 0, done = false, lastErr: unknown;
      const start = () => {
        if (done) return;
        if (next >= list.length || Date.now() - T0 > BUDGET_MS - 15_000) { if (!live) reject(lastErr ?? new Error("no dialogue model left")); return; }
        const model = list[next++];
        live++;
        const hedge = next < list.length ? setTimeout(() => { if (!leader) start(); }, HEDGE_MS) : undefined;
        running.push(call(model, (t) => { leader ??= model; if (leader === model && !done) watch(t); }).then(
          (text) => { live--; clearTimeout(hedge); reportModel(model, true); if (!done) { done = true; resolve(text); } },
          (e) => {
            live--; clearTimeout(hedge); lastErr = e;
            // Three pre-writes at once may be refused as a burst; that must never bench the model for her live replies.
            // Nor does one unreadable reply say anything about the channel.
            if (!body.prefetch && !(e instanceof SyntaxError)) reportModel(model, false, e);
            console.error(`dialogue: ${model} failed:`, (e as Error).message.slice(0, 160));
            if (leader === model) leader = null;
            if (!live) start();
          },
        ));
      };
      start();
    });
    after(() => Promise.allSettled(running));
    marks.push(`reply@${Date.now() - T0}`);
    let parsed: DialogueReply = safeParse(content);
    // An old answer given again in a later scene, nearly word for word, is not shown: the line is written once more
    // from instructions that hold none of this person's earlier answers, so the second writing has nothing to copy
    // (lib/story/ending.ts, repeats and memoryLines). Only if no writer can be reached does the first stand.
    const before = body.mode === "talk" ? ownMemories(body, charKey, scene).map((r) => (r.then ?? "").replace(/^[^:]{0,60} answered: /, "")) : [];
    if (before.length && repeats(parsed.dialogue, before) && Date.now() - T0 < 20_000) {
      console.log(`dialogue: ${scene.id} repeated an answer from an earlier scene; written again`);
      const again = { system: buildSystem({ body, card, charKey, scene, exits, consequences, mustDecide, intent, turnsSoFar, maxTurns, bare: true, heard }), note: "(A note from the director, not spoken by her: she has asked you something like this before, in another place and at another moment. That moment is over. Answer her line in new words, from where you both stand NOW in this scene.)" };
      for (const model of order.slice(0, 2)) {
        try {
          const second = safeParse(await call(model, () => {}, again));
          if (repeats(second.dialogue, before)) continue;
          parsed = second; marks.push(`again@${Date.now() - T0}`);
          break;
        } catch (e) {
          console.error(`dialogue: the second writing by ${model} failed:`, (e as Error).message.slice(0, 120));
        }
      }
    }
    // Second rules: the stage line is the leak, then the sense (each one short sentence, never about her).
    if (book.replyRules === 2 && body.mode === "talk") {
      const line = [parsed.leak, parsed.sense].map((x) => String(x ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).filter((x) => !/\b(I|my|me|mine|we|us|our)\b/.test(x)).map((x) => (/[.!?…]$/.test(x) ? x : `${x}.`)); // a stage sentence in the first person is dropped (2026-11-16: "runs down into my sleeve")
      if (line.length) parsed.narration = line.join(" ");
      // A writer that ignored the form (a backup model) still leaves a sound of the room: the scene's own first sense.
      const senses = scene.conversation?.senses ?? [];
      if (!parsed.narration?.trim() && senses.length) parsed.narration = `${senses[0][0].toUpperCase()}${senses[0].slice(1)}.`;
    }
    delete parsed.leak; delete parsed.sense;
    // Stage directions in *asterisks* are not spoken: they move to the narration line.
    const actions = [...parsed.dialogue.matchAll(/\*([^*]+)\*/g)].map((a) => a[1].trim()).filter(Boolean);
    parsed.dialogue = spokenOnly(parsed.dialogue);
    // Second rules: a line over 28 words loses its longest sentence but the last (the last is what is left open for
    // her) until it fits (reply check, 2026-11-16: one reply in about forty ran to 35).
    if (book.replyRules === 2 && body.mode === "talk") parsed.dialogue = shortened(parsed.dialogue, 28);
    // Whoever never gets her name right never says it right (lib/story/misname.ts).
    if (card?.misnames) parsed.dialogue = misnamed(parsed.dialogue, body.profile.name, card.misnames);
    else if (card?.speakers) parsed.dialogue = misnamedLabelled(parsed.dialogue, body.profile.name, card.speakers);
    if (actions.length && !parsed.narration) parsed.narration = actions.join(" ");
    const pending = voice && earlyLine === parsed.dialogue ? (voice as Promise<{ speaker?: string; audio: string | null }[]>) : null;
    // A stream started for words that changed afterwards is stopped: its line is not the one she will read.
    const flowing = streamed as Streamed | null;
    const live = flowing && earlyLine === parsed.dialogue ? flowing : null;
    if (flowing && !live) flowing.stop.abort();
    // Never trust the model's ids: keep only exits and consequences that exist and are allowed right now.
    if (parsed.decision && !Object.hasOwn(exits, parsed.decision)) parsed.decision = null;
    if (intent) parsed.decision = intent;
    else if (triggered) parsed.decision = triggered;
    else if (canRead && (parsed.decision || mustDecide || reading)) {
      // Her words end a scene only when the narrow reading of them agrees; otherwise she is asked, never guessed for.
      // The reading has had the whole of the reply's writing time; it gets a little longer, then the writer's word stands.
      const read = await Promise.race([reading ?? readHer(), new Promise<null>((r) => setTimeout(() => r(null), reading ? 2_500 : 9_000))]);
      const end = settle(parsed.decision, read, mustDecide);
      if (end.decision !== parsed.decision || end.ask) console.log(`dialogue: ${scene.id} writer heard ${parsed.decision ?? "no ending"}, the reading heard ${read ?? "nothing (no answer)"}: ${end.decision ?? (end.ask ? "she is asked" : "the talk goes on")}`);
      // Asked, she still gets her three offers under the choices' row once she has typed something else.
      if (end.ask && parsed.decision) parsed.offers = [];
      parsed.decision = end.decision;
      if (end.ask) parsed.ask = true;
    }
    parsed.consequences = [...new Set(parsed.consequences)].filter((t) => Object.hasOwn(consequences, t)).slice(0, 2);
    parsed.trust_delta = clampInt(parsed.trust_delta, -2, 2);
    parsed.fear_delta = clampInt(parsed.fear_delta, -2, 2);
    // Her next lines are offered only while the scene is still open, and never repeat an authored exit or question.
    parsed.offers = keepOffers(parsed.offers, [...Object.values(exits), ...(scene.conversation?.suggestions ?? [])], body.mode === "talk" && !parsed.decision);
    // Every reply carries three live offers (owner's rule): when the model's own were too long or repeated an exit, the
    // scene's authored questions she has not asked yet fill the gap (books on the second reply rules).
    if (book.replyRules === 2 && body.mode === "talk" && !parsed.decision && parsed.offers.length < 3) {
      const asked = new Set([...body.history.filter((t) => t.role === "player").map((t) => t.text.trim().toLowerCase()), (body.playerLine ?? "").trim().toLowerCase()]);
      for (const q of scene.conversation?.suggestions ?? []) if (parsed.offers.length < 3 && !asked.has(q.trim().toLowerCase()) && !parsed.offers.includes(q)) parsed.offers.push(q);
    }
    if (body.mode === "inner") Object.assign(parsed, { decision: null, consequences: [], trust_delta: 0, fear_delta: 0, offers: [] });
    if (!pending && !live) {
      console.log(`dialogue timing${body.prefetch ? " (pre-written)" : ""}: ${marks.join(" ")} sent@${Date.now() - T0}`);
      if (key) after(() => saveReply(book.id, key, parsed, !!card.speakers));
      return NextResponse.json(parsed);
    }
    // The words go out the moment the model has written them; the voice (made and checked as before) follows
    // on a second line of the same response, so she is not kept on "is thinking" while it is recorded
    // (owner, 2026-11-06: make it think faster without cutting what it knows or how it replies).
    const enc = new TextEncoder();
    let finished!: () => void;
    const done = new Promise<void>((r) => (finished = r));
    const stream = new ReadableStream<Uint8Array>({
      async start(ctrl) {
        ctrl.enqueue(enc.encode(JSON.stringify({ ...parsed, voicePending: true }) + "\n"));
        marks.push(`words@${Date.now() - T0}`);
        const wait = Math.max(3_000, Math.min(20_000, BUDGET_MS - (Date.now() - T0)));
        const put = (o: unknown) => { try { ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { /* she moved on */ } };
        if (live) {
          // The voice as it is made: each piece of 24 kHz 16-bit sound on its own line, then the end.
          const send = (pcm: Buffer) => put({ pcm: pcm.toString("base64") });
          live.held.splice(0).forEach(send);
          live.send = send;
          const take = await live.take.catch(() => null);
          if (take) {
            put({ pcmEnd: true });
            if (take.faithful) parsed.voice = [{ audio: streamedWav(take.pcm).toString("base64") }];
          } else {
            // No sound came at all: a checked take, made the usual way, as one piece.
            const audio = await synthLine(book.id, charKey, parsed.dialogue, undefined, feel).catch(() => null);
            if (audio) parsed.voice = [{ audio: audio.toString("base64") }];
            put({ voice: parsed.voice ?? null });
          }
        } else {
          const v = await Promise.race([pending!, new Promise<null>((r) => setTimeout(() => r(null), wait))]).catch(() => null);
          if (v) parsed.voice = v;
          put({ voice: v ?? null });
        }
        try { ctrl.close(); } catch { /* she moved on */ }
        console.log(`dialogue timing: ${marks.join(" ")} sent@${Date.now() - T0}`);
        finished();
      },
    });
    if (key) after(async () => { await done; await saveReply(book.id, key, parsed, !!card.speakers); });
    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "dialogue unavailable" }, { status: 502 });
  }
}

function buildSystem(args: {
  body: Body;
  card: NonNullable<ReturnType<typeof getCharacter>>;
  charKey: string;
  scene: Scene;
  exits: Record<string, string>;
  consequences: Record<string, Consequence>;
  mustDecide: boolean;
  intent?: string;
  turnsSoFar: number;
  maxTurns: number;
  bare?: boolean; // a second writing: this person's earlier answers are left out of their memory
  heard?: { query: string; note: string } | null; // what something she named from outside the story is (lib/server/understand.ts)
}) {
  const { body, card, charKey, scene, exits, consequences, mustDecide, intent, turnsSoFar, maxTurns, heard = null } = args;
  // The second rule set: she is not known here as the Queen of Dreams, and the reply follows the rules below.
  const two = getBook(body.bookId)?.replyRules === 2;
  // Neverwhere: she has dreamed herself into Aurie Mayhew and does not know she is Dream (bridges.md §3); only Lucienne,
  // at the library's door, still speaks to the queen (playthrough C21, 2026-11-15: her offers and thoughts spoke as the
  // queen, "I have no map, only the dark behind my eyes").
  const mayhew = /Mayhew/.test(getBook(body.bookId)?.hero ?? "") && charKey !== "lucienne";
  const her = two ? "a woman who has come through a door into a house that is almost her own" : mayhew ? "Aurie Mayhew, an ordinary young woman with an office job off the Strand, fallen through the cracks into London Below; Dream underneath, but she does not know it" : "Dream of the Endless";
  const herVoice = two ? "plain words, dry, stubborn; she is afraid and goes on anyway" : mayhew ? "an ordinary Londoner: polite, bewildered, wry, braver than she thinks; never a queen, never of dreams, realms or powers she has forgotten" : "the Queen of Dreams: calm, ancient, proud";
  // How hard to steer: gently at first, plainly near the end of the scene.
  const left = maxTurns > 0 ? maxTurns - (turnsSoFar + 1) : 99;
  const steering = left >= 2
    // Reply check, 2026-11-23: asked "tell me more about yourself" or "show me your pockets", three people answered only
    // "what would you like to hear?": the closing question had taken the place of the answer.
    ? `Let the scene breathe, but keep it moving toward one of the exits below: answer her${two ? " (first do or tell what she asked, plainly enough for her to see or hear it)" : ""}, then end on something that invites her to decide (a question, a challenge, an offer, a plea), the way your character would.`
    : "The scene is nearly over. In character, put the decision squarely in front of her: name what she must choose between, the way your character would (a demand, a dare, a heartfelt ask).";
  const summary = scene.summary ?? scene.beats.filter((b) => b.text && !b.if).map((b) => b.text).join(" ");
  const ending = intent
    ? `She has made her decision: ${exits[intent]} React to it in character as the closing moment of the scene, and set "decision" to "${intent}".`
    : mustDecide
      ? "This is the final exchange. If her latest input plainly does what one exit describes, set decision to that exit id and make your reaction the closing moment of the scene. If it does not, set decision to null and end your line by putting the decision squarely to her, in character: she will then choose for herself. Never choose an exit for her that her own words did not choose."
      : `Asking a question, or talking about something, never ends the scene by itself. When her latest input does what one exit describes (in her own words, not necessarily the same ones), set "decision" to that exit id NOW, even if your character hesitates or refuses: the outcome is hers to decide, and your reaction (hesitation included) is the closing moment of the scene. Only when she does something that matches no exit, react to it fully and keep the scene alive with decision null.`;
  const p = body.profile;
  const bookFlags = Object.entries(p.flags[body.bookId] ?? {}).filter(([, v]) => v).map(([k]) => k);
  const exitList = Object.entries(exits).map(([id, desc]) => `- ${id}: ${desc}`).join("\n");
  const memory = p.memory.slice(-12).map((m) => `- ${m}`).join("\n") || "- (nothing yet)";
  // A memory of their own (every book since 2026-11-14): what she said and did where this person was, before this
  // talk; the same person at another age is the same memory (Alex at eight and at seventy).
  const kept = recallOf(p, body.bookId);
  // An answer already given is left out where she is saying the same thing again: it cannot then be given twice.
  const own = memoryLines(ownMemories(body, charKey, scene), body.mode === "talk" ? body.playerLine : undefined, recallLine, args.bare).join("\n");
  const rel = relationOf(p, charKey);
  // Lucienne keeps every book: in a later book she knows what happened in the earlier ones, as this player lived them
  // (playthrough C22, 2026-11-15: asked about Rachel at the start of Book Two, "I have no Rachel in the pages").
  const books = charKey === "lucienne" ? [...new Set((p.journal ?? []).filter((j) => j.book !== body.bookId).map((j) => j.recap))].slice(-60).map((r) => `- (an earlier book, as she lived it) ${r}`) : [];
  // only what is written there (a probe, 2026-12-02: "Rachel Bellamy", her father's study in Mayfair, all made up)
  if (books.length) books.unshift("- (Of the earlier books you know exactly what is written below and nothing more. Call each person only by the name written here: a first name alone stays a first name, never with a surname added; add no place, number or detail that is not here.)");
  const known = [...(p.echoes ?? []).filter((e) => e.knownBy.includes(charKey)).map((e) => `- ${e.text}`), ...books].join("\n");
  const menu = Object.entries(consequences).map(([tag, c]) => `- ${tag}: ${c.when}`).join("\n");

  const role = body.mode === "inner"
    ? `You are the private inner voice of ${p.name}, ${her}, in an interactive film. Produce one or two sentences of her own thought at this moment, shaped by what she has done so far. Never mention options, choices, meters or the game. Put the thought in "dialogue". Set narration, decision and memory_note to null, consequences to [], deltas to 0.`
    : `You are ${card.name} in an interactive film, playing opposite ${p.name}, ${her}, whom you address as "${card.address}". The player IS ${p.name}; everything she types is what ${p.name} says or does inside the story. Stay fully in character. React to whatever she says or does, however unexpected; ${two ? `you take up what she sets up, in your own way (HER WORLD, below), and may lie, mock or soften only as ${card.name} would` : `you may refuse, lie, mock, soften or change the subject only as ${card.name} would`}. Never say you cannot answer. Never break character. Never mention options, choices, meters or the game.`;

  return [
    role,
    `SCENE: ${scene.title}. What the audience has just seen: ${summary}`,
    `CANON (never contradict):\n${(scene.conversation?.canon ?? []).map((c) => `- ${c}`).join("\n")}`,
    `CHARACTER VOICE: ${card.voice}`,
    ...profileSections(card),
    `WANTS: ${card.wants}`,
    `KNOWS:\n${card.knows.map((k) => `- ${k}`).join("\n")}`,
    `SECRETS (reveal only when earned, more readily the more you trust her):\n${card.secrets.map((k) => `- ${k}`).join("\n")}`,
    `RED LINES:\n${card.redLines.map((k) => `- ${k}`).join("\n")}`,
    `WHAT HAS ALREADY HAPPENED THAT YOU KNOW OF (use it; it is your history with her):\n${known || "- nothing beyond the canon"}`,
    `YOUR FEELINGS TOWARD HER (scale -5 to 5): trust ${rel.trust}, fear ${rel.fear}. Let them colour every line: high fear makes you placate or flee; low trust makes you guarded; high trust makes you honest.`,
    `HOW THIS SCENE CAN BEND (likely approaches; follow her lead, improvising within the story):\n${(scene.conversation?.possibilities ?? []).map((x) => `- ${x}`).join("\n") || "- follow her lead"}`,
    // Owner, 2026-11-21: "must be able to comprehend what user is asking for and if unsure please allow internet
    // research. The AI must be able to understand user personality, then reply accordingly."
    body.mode === "inner" ? "" : `WHAT SHE MEANS. Before anything, work out exactly what ${p.name} is asking for or doing, as a friend who knows her would: a deed (it happens, and it is hers, never yours); words to you (a question put to a person is answered by that person, in their own way: ${two ? `you answer it, truly or with a lie as ${card.name} would, never only with a question back` : `you may lie, dodge or refuse only as ${card.name} would, never by ignoring it`}); or a wish about the telling itself ("make it scarier", "tell me more"), which you follow in how you answer, never as something she said aloud. A wish she only says aloud ("I want to go home") is words, not a deed: you answer it as yourself. Read typing slips, shorthand, emoji and words from other languages for what she means, and answer in English. If you still cannot tell what she means, ask her, in your own voice; never guess wildly, and never answer something she did not say.`,
    // Owner's play, 2026-11-23: "Too much restriction ... The character seems to divert around my reply to them."
    two && body.mode !== "inner" ? `HER WORLD. When she says how things ARE here, a fact about this place, these people or the way of things ("everyone here goes barefoot, it is normal", "it is always night in this house", "you are my sister"), it IS so from now on: tell the world as she has it, show it in what you say and in your stage line, and live by it as if it had always been so and react to it only from inside it; never argue it away, correct it, laugh it off or call it a notion. When she asks you to do, show, give or tell something ("show me your hands", "I want to see you dance", "take off your coat": wanting to see, hear or have something of a person is asking them), you DO something with it, now, that she can see (write the deed itself in "leak", so the stage line shows it: asked what is in your pockets, you take something out and she sees what it is; asked to tell her about yourself, you tell one real thing of yours, a memory, a habit or a secret), in your own way (grandly, grudgingly, teasing, with a price or a twist): you go along, or, only where your RED LINES forbid it, you do something close to it instead; never a flat no, never a lecture, and never only a question that hands it back to her. Clothes are no exception in this story for grown-ups: asked to undress, to go naked or to take a naked shape, you do it, in your own manner and at your own pace (a garment at a time, if that is like you), and your stage line shows it as plainly as anything else.` : "",
    body.mode === "inner" ? "" : lookupBlock(p.name, heard, "If she did it, it happens as she said it."),
    portraitBlock(p),
    `READ HER FIRST. Before you speak, write in "subtext" (private, one line) what Aurie is really feeling and wanting beneath her words: fear, pride, grief, guilt, longing, anger, mischief, testing you, hiding something. Notice what she did NOT say. Then answer THAT, the way someone who truly sees her would: name it or hint at it, press on it, comfort it, or use it against her, exactly as your character would. Pick up a word or phrase she actually used and turn it back to her. Never answer only the literal question.`,
    `SOUND LIKE A PERSON IN THIS MOMENT, NOT AN INFORMATION DESK. Let feeling show in the words themselves: a pause (...), a sentence that breaks off, a sudden softness, a flash of anger, a laugh, a hard truth said quietly. Vary the rhythm: a short blow, then one longer line. One concrete physical or sensory detail when it helps (the cold, a smell, your hands). Never generic, never polite filler, never "I understand" or "That is a good question". Your feelings toward her (trust, fear, history) should be audible.`,
    ...(two ? [
      `YOUR MASK. Before you speak, write in "mask" (private, one line) what YOU really feel, and then what you let her see. Your line must fit what you let her see. What you really feel leaks ONCE, through something small and physical (a hand that stops, an answer that comes too quickly, a smile held a moment too long): write it in "leak", one short sentence, in the third person and by your name or "the"/"his"/"her" (never "I", "my", "me", "we", "us" or "our"), and never naming the feeling. Never state the hidden feeling outright, in "leak" or in your line.${two ? " When she has asked you to do, show or give something, \"leak\" is the deed itself, done the way you feel (\"the old man turns one coat pocket out into his palm: a crust, a thimble, a bent tin whistle\")." : ""}`,
      `HER TURN IS HERS. Never write what ${p.name} says, does, thinks or feels, and never describe her body, face, voice or silence: "leak" and "sense" are about you and the room only. If she did something, "sense" may carry what it does to the room (the sound of the thing she threw, the draught from the door she opened). If her line is empty, a full stop or a single word, that is silence: never take it as yes, never as agreement (no "good", "so that is settled", "you agree, then"); a refusal is a refusal, never permission or a yes; and thanks, praise or good manners are never a yes to anything you have offered (reply check, 2026-11-21: "Thank you. It all looks lovely." was answered "Manners, darling... The thread is waiting"). Unless her words have just decided the scene, your LAST sentence is always something left open for her to answer: a question, an offer or a dare, addressed to her. When two of you speak, the last sentence is still said TO her, never to each other. Never end on a statement that closes the subject.`,
      `THE SENSES. In "sense", every reply: one short sentence naming one thing she can smell, touch or hear in this room right now, said plainly, from the room itself: never where her hands or feet are, how she moves, or what she holds or touches, unless she said so (reply check, 2026-11-21: "The plate is cold under your hand")${(scene.conversation?.senses ?? scene.imagine?.senses ?? []).length ? `, from what this room has: ${(scene.conversation?.senses ?? scene.imagine?.senses ?? []).join("; ")}` : ""}.`,
      `WHO HAS THE UPPER HAND. Keep track of it. When she defies you and it lands, let it show: you go still, you want her more for it, or you punish it sweetly.`,
      `NEVER REPEAT. Do not reuse or closely paraphrase any line you have already said in this talk.`,
    ] : []),
    two ? `HER INPUT CAN BE SPEECH OR ACTION. If she describes doing something (for example in *asterisks*), it happens in the scene, exactly as she wrote it and no further, whatever it is, magic included: never deny, undo or shrink it, and never say it did not happen (if she pulls, pushes or leads you, you go where she takes you, protesting if you like; if she climbs onto the table, she is up there, and you speak to her up there, never as if she were still in her chair); you cannot undo what it did, even in your own house (what burned stays burned), and you may not claim it happened only by your leave or has no power here (no "nothing burns unless I wish it"), though you may answer it as yourself. It is her deed: never speak of it as yours or anyone else's (reply check, 2026-11-21: she threw something at the wall, and the other mother spoke of "my temper"). React to it as yourself in "dialogue", and let "sense" carry what it does to the room. Set "narration" to null: the stage line is built from "leak" and "sense".` : `HER INPUT CAN BE SPEECH OR ACTION. If she describes doing something (for example in *asterisks*, or "I press my palm to the glass"), treat it as happening in the scene: put its visible physical effect in "narration" (one sentence, present tense, second person, e.g. "The candle flames lean away from the glass.") and react to it in "dialogue". Otherwise narration may be null, or one short line of what changes in the room.`,
    `CONSEQUENCES. Her words and actions have consequences in this story. When her LATEST input clearly earns one of these, include its tag in "consequences" (at most two; only ones she has truly earned; never fire one just because it is listed):\n${menu || "- (none remaining)"}`,
    `RELATIONSHIP. Set trust_delta and fear_delta (integers -2 to 2) for how her latest input changes YOUR trust in her and fear of her. Usually 0 or 1; 2 only for something remarkable.`,
    `OFFERS. In "offers", write exactly three things ${p.name} might say or do next, each in HER voice (first person, ${herVoice}; at most 12 words), each a different stance: one tender or honest; one proud, cold or dangerous; one cunning or curious, or an action she does (an action goes in *asterisks*, e.g. "*I press my palm to the glass.*"). Each must follow from the line you have just spoken and open something new in the scene. Never repeat or paraphrase these: ${[...Object.values(exits), ...(scene.conversation?.suggestions ?? [])].map((s) => `"${s}"`).join(", ") || "(none)"}. When you set a decision, offers is [].`,
    two || kept.length
      ? `YOUR OWN MEMORY OF HER. You were there for each of these, in order; they happened exactly so, in the place named; you know nothing of what she did where you were not. They are EARLIER moments, in other places, and things have moved on since: what you answered then was true THEN. NOW is the scene described above, and you answer from where you both stand now. If she says again something she said before, never give your old answer again as if nothing had happened since: you may remark that she has asked it before, then answer as things are now. When what she says now touches one of them, say so in passing, as someone who remembers her would. If she asks whether you remember something on this list, you DO: answer with the thing itself, in your own voice. Never deny or contradict any of them:\n${own || "- (you have not met her before this)"}${card.look ? `\nYOUR LOOK (it never changes; any narration of you keeps to it): ${card.look}` : ""}${two ? "" : `\nAURIE SO FAR: mercy ${p.traits.mercy}, flags ${bookFlags.join(", ") || "none"}.`}`
      : `AURIE SO FAR: mercy ${p.traits.mercy}, flags ${bookFlags.join(", ") || "none"}.\nMEMORY OF HER WORDS AND DEEDS:\n${memory}`,
    `STEERING (invisible; never mention options, ideas, buttons, menus or the game): ${steering}`,
    `HOW THE SCENE ENDS. Her words decide the story; she must never have to repeat herself or pick from a menu. ${ending}\n${exitList || "- none"}`,
    `FORMAT: Reply with ONLY a JSON object, no code fences, no text before or after. Keys, in this order: subtext (your private read of what she feels and wants, one line, never shown), ${two ? "mask (private: what YOU feel, then what you let her see), " : ""}mood (${MOODS.join(", ")}: what YOU feel as you answer), dialogue (1 or 2 sentences, at most 28 words, spoken aloud; like a line in a film, never a speech; she reads it on a phone held sideways, so say less and let it land; only spoken words, no *actions*${two ? "; unless her words have just decided the scene, its LAST sentence is aimed at her and left open, most often a question to her" : ""}), narration (one sentence or null), inner_thought (AURIE's own private thought about this moment, first person, ${herVoice}; one short line, or null. It must NEVER be in your character's voice, words or slang, and never repeat your dialogue), decision (exit id or null), consequences (array of tags), trust_delta, fear_delta, memory_note (one short line worth remembering about her, or null), offers (three strings, or [])${two ? ", leak (one short sentence: your one small physical sign, by name, never I/my/me), sense (one short sentence: one thing she can smell, touch or hear here now)" : ""}.`,
    `TONE: adult, literary, Gaiman register; horror and menace allowed; no modern slang.`,
    // Owner, 2026-11-25: "whatever user input the ai just reply the same": with no word that her adult lines belong to
    // the story, every writer met each advance with the same refusal. Never for someone who looks under eighteen.
    card.young || YOUNG.test(`${card.name} ${card.voice} ${card.look ?? ""} ${(LOOKS as Record<string, Record<string, string>>)[body.bookId]?.[charKey] ?? ""}`)
      ? "YOU ARE YOUNG: nothing sexual is ever part of what you say or do; if she says something of the kind, you do not understand it, or you leave."
      : ADULT_STORY,
  ].filter(Boolean).join("\n\n");
}

/** What this person remembers of her from earlier scenes (the same person at another age is the same memory:
 *  mine.has(personOf(body.bookId, who))), the last twenty. */
function ownMemories(body: Body, charKey: string, scene: Scene) {
  const mine = new Set([charKey, ...(scene.conversation?.watchers ?? [])].map((k) => personOf(body.bookId, k)));
  // Twenty (owner, 2026-11-21: "must be able to remb the context and history of the user input"; twelve before).
  return recallOf(body.profile, body.bookId).filter((r) => r.id !== scene.id && r.by.some((who) => mine.has(personOf(body.bookId, who)))).slice(-20);
}

/** The second, narrow reading of her line: the ending it plainly does, "none", or null when no model answered in time.
 *  Its failures are never reported to the bench: a slow reading must not take a writer out of the talk. */
async function readEnding(name: string, scene: Scene, exits: Record<string, string>, said: string, line: string): Promise<string | null> {
  const ids = Object.keys(exits), T0 = Date.now();
  const examples = Object.fromEntries((scene.choices ?? []).map((c) => [c.id, c.text]));
  for (const model of modelOrder(models.judge, models.judgeFallbacks)) {
    const left = 9_000 - (Date.now() - T0);
    if (left < 1_500) break;
    try {
      const data = await gatewayJson<{ choices: { message: { content?: string } }[] }>("/chat/completions", {
        model,
        messages: judgeMessages({ name, exits, examples, said, line }),
        ...temperatureFor(model, 0),
        ...noThinking(model), // 400 tokens in 4.5 s: no room to think first (bug register, the thinking family)
        max_tokens: 400,
        response_format: { type: "json_schema", json_schema: { name: "ending", strict: true, schema: judgeSchema(ids) } },
      }, Math.min(left, 4_500));
      const read = judgeAnswer(data.choices?.[0]?.message?.content ?? "", ids);
      if (read) return read;
    } catch (e) {
      console.error(`dialogue: reading by ${model} failed:`, (e as Error).message.slice(0, 120));
    }
  }
  return null;
}

/** Only the words a character says aloud: no *stage directions*. */
function spokenOnly(line: string) {
  return line.replace(/\*[^*]*\*/g, " ").replace(/\s{2,}/g, " ").replace(/\s+([,.!?;:])/g, "$1").trim();
}

/** Drops the longest sentence before the last until the line is at most `most` words. */
function shortened(line: string, most: number): string {
  const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
  let parts = line.match(/[^.!?…]+[.!?…]+["”']?\s*|[^.!?…]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [line];
  while (count(parts.join(" ")) > most && parts.length > 1) {
    const head = parts.slice(0, -1);
    const longest = head.reduce((best, s, i) => (count(s) > count(head[best]) ? i : best), 0);
    parts = parts.filter((_, i) => i !== longest);
  }
  return parts.join(" ");
}

const clampInt = (n: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));

function safeParse(raw: string): DialogueReply {
  const empty: DialogueReply = { dialogue: "", narration: null, inner_thought: null, mood: "neutral", decision: null, consequences: [], trust_delta: 0, fear_delta: 0, memory_note: null, offers: [] };
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = text.indexOf("{");
  const candidate = start >= 0 ? text.slice(start) : text;
  try {
    const j = JSON.parse(candidate);
    return {
      dialogue: String(j.dialogue ?? ""),
      narration: j.narration ?? null,
      inner_thought: j.inner_thought ?? null,
      mood: MOODS.includes(j.mood) ? j.mood : "neutral",
      decision: j.decision ?? null,
      consequences: Array.isArray(j.consequences) ? j.consequences.map(String) : [],
      trust_delta: Number(j.trust_delta) || 0,
      fear_delta: Number(j.fear_delta) || 0,
      memory_note: j.memory_note ?? null,
      offers: Array.isArray(j.offers) ? j.offers.map(String) : [],
      ...(typeof j.leak === "string" ? { leak: j.leak } : {}),
      ...(typeof j.sense === "string" ? { sense: j.sense } : {}),
    };
  } catch {
    // Truncated or malformed JSON: salvage the spoken line and nothing else, so raw structure never reaches the screen.
    const m = candidate.match(/"dialogue"\s*:\s*"((?:[^"\\]|\\.)*)"?/);
    const line = m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, " ").trim() : "";
    const mood = candidate.match(/"mood"\s*:\s*"([a-z]+)"/)?.[1];
    return { ...empty, dialogue: line || "…", mood: mood && MOODS.includes(mood) ? mood : "neutral" };
  }
}

function mockReply(body: Body, name: string, exits: Record<string, string>, consequences: Record<string, Consequence>, mustDecide: boolean, intent?: string): DialogueReply {
  const ids = Object.keys(exits);
  const base = { narration: null, inner_thought: null, consequences: [] as string[], trust_delta: 0, fear_delta: 0, memory_note: null };
  if (body.mode === "inner") return { ...base, dialogue: "Seventy years is nothing. And yet.", mood: "neutral", decision: null };
  const line = body.playerLine?.trim() ?? "";
  // Offline mode: fire the first consequence whose tag words appear in what she typed, so the engine can be tested without the API.
  const hit = Object.keys(consequences).find((t) => t.split("_").some((w) => w.length > 3 && line.toLowerCase().includes(w.toLowerCase())));
  return {
    ...base,
    dialogue: line ? `${name} (offline voice): "${line}"... You say that as if it changes anything.` : `${name} waits, watching you.`,
    narration: line.startsWith("*") ? "The candle flames lean away from the glass." : null,
    mood: "wary",
    decision: intent ?? null,
    ...(mustDecide && !intent && ids.length ? { ask: true } : {}),
    consequences: hit ? [hit] : [],
    fear_delta: hit ? 1 : 0,
    memory_note: line ? `Said to ${name}: "${line.slice(0, 80)}"` : null,
    offers: intent || mustDecide ? [] : ["I am not what you think I am, and I never was.", "You will regret keeping me here one hour longer than you must.", "*I lay my palm flat against the glass and wait.*"],
  };
}
