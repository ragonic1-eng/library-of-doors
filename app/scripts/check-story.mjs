#!/usr/bin/env node
// Story check: runs before every build (npm "prebuild") and on demand (npm run check).
// Fails the build on anything a player would trip over: duplicate reply options, broken scene links,
// choices that are not exits, unknown characters, missing pictures or narration.
// Media checks run only where the media folder exists (a local machine), not on Vercel.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { narratorPrint } from "./you-lines.mjs";
import { presentAt } from "../src/lib/state/profile.ts";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const BOOKS = join(APP, "src", "content", "books");
const ROOT_DIR = join(APP, "..");
const CARDS = join(APP, "src", "content", "characters");
const FX = new Set(["rain", "embers", "sparks", "ash", "dust", "glitter", "snow", "frost", "flicker", "mist"]);

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function lineId(text) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(String(text).trim())) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// The gateway's voices are each a man's or a woman's; a voice direction cannot change that. A man's card on a
// woman's voice (Daniel on "sage", 2026-10-23) sounds wrong to the player, so a mismatch fails the build.
const WOMEN_VOICES = new Set(["coral", "nova", "sage", "shimmer", "marin"]);
const MEN_VOICES = new Set(["ash", "ballad", "echo", "fable", "onyx", "verse", "cedar"]);
const SAYS_MAN = /\b(man|men|boy|brother|son|husband|king|father|englishman|gentleman|nobleman|warrior)\b/i;
const SAYS_WOMAN = /\b(woman|women|girl|sister|daughter|queen|mother|lady|wife)\b/i;
function checkVoice(where, voice, direction) {
  if (!voice || !direction) return;
  const man = SAYS_MAN.test(direction), woman = SAYS_WOMAN.test(direction);
  if (man && !woman && WOMEN_VOICES.has(voice)) err(`${where}: a man's voice direction on the woman's voice "${voice}"`);
  if (woman && !man && MEN_VOICES.has(voice)) err(`${where}: a woman's voice direction on the man's voice "${voice}"`);
  // Owner, 2026-10-25 (Neverwhere): men spoke in a lady's voice. On lively lines ballad, verse, fable and echo rise to
  // 153-182 Hz median, into the female range; only onyx and ash stay clearly male. The Sandman keeps its voices.
  if (man && !woman && !where.startsWith("sandman") && !STEADY_MEN.has(voice)) err(`${where}: a man on "${voice}", which drifts into a woman's register on lively lines (use onyx or ash)`);
}
const STEADY_MEN = new Set(["onyx", "ash"]);

// Every book's scenes and the flags its choices can set, so one book may remember another ("sandman:HOB_FRIEND").
const ALL = {};
for (const dir of readdirSync(BOOKS)) {
  const f = join(BOOKS, dir, "book.json");
  if (!existsSync(f)) continue;
  const b = JSON.parse(readFileSync(f, "utf8"));
  const set = new Set();
  for (const sc of Object.values(b.scenes)) {
    for (const c of sc.choices ?? []) { for (const k of Object.keys(c.effects?.flags ?? {})) set.add(k); for (const e of c.effectsIf ?? []) for (const k of Object.keys(e.effects?.flags ?? {})) set.add(k); }
    for (const c of Object.values(sc.conversation?.consequences ?? {})) for (const k of Object.keys(c.effects?.flags ?? {})) set.add(k);
    for (const c of Object.values(sc.imagine?.moves ?? {})) for (const k of Object.keys(c.effects?.flags ?? {})) set.add(k); // what her own play sets
  }
  ALL[b.id] = { scenes: b.scenes, flags: set };
}
/** A condition naming another book must name a book, scene or flag that exists. */
function checkForeign(where, f) {
  const i = f.indexOf(":");
  const other = ALL[f.slice(0, i)], rest = f.slice(i + 1);
  if (!other) return err(`${where}: "${f}" names a book that does not exist`);
  const scenes = rest.startsWith("@") ? [rest.slice(1)] : rest.startsWith("last=") ? rest.slice(5).split("|") : [];
  for (const s of scenes) if (!other.scenes[s]) err(`${where}: "${f}": ${f.slice(0, i)} has no scene ${s}`);
  if (!scenes.length && !other.flags.has(rest)) err(`${where}: "${f}": no choice in ${f.slice(0, i)} sets ${rest}`);
}

for (const dir of readdirSync(BOOKS)) {
  const bookFile = join(BOOKS, dir, "book.json");
  if (!existsSync(bookFile)) continue;
  const book = JSON.parse(readFileSync(bookFile, "utf8"));
  const cards = existsSync(join(CARDS, `${book.id}.json`)) ? JSON.parse(readFileSync(join(CARDS, `${book.id}.json`), "utf8")) : {};
  const media = join(APP, "public", "clips", book.id);
  const haveMedia = existsSync(media);
  // A book still being built is missing most of its media by design: count it as progress, not as failures.
  let notYet = 0;
  const want = (m) => (book.status === "planning" ? notYet++ : err(m));
  const S = book.scenes;
  // "Story so far", the "Previously" card and her end-of-book Reading are all built from scene recaps; Neverwhere had
  // none, so the journal stayed empty and the Reading saw no choices (bug audit, 2026-10-28).
  for (const [sid, sc] of Object.entries(S)) if ((sc.choices?.length || sc.conversation) && !sc.recap) err(`${book.id} ${sid}: no recap (the journal, "Previously" and the Reading need one)`);
  // Her hand and her phone (2026-10-28): a hold choice names two of the scene's own choices; gestures and vibration
  // use the kinds the player knows, or they would silently do nothing.
  for (const [sid, sc] of Object.entries(S)) {
    const hc = sc.holdChoice;
    if (hc && !(sc.choices ?? []).some((c) => c.id === hc.hold)) err(`${book.id} ${sid}: holdChoice.hold "${hc.hold}" is not one of its choices`);
    if (hc && !(sc.choices ?? []).some((c) => c.id === hc.release)) err(`${book.id} ${sid}: holdChoice.release "${hc.release}" is not one of its choices`);
    if (hc && !(hc.ms >= 2000 && hc.ms <= 15000)) err(`${book.id} ${sid}: holdChoice.ms should be 2 to 15 seconds`);
    // A freeze-frame (owner, 2026-11-21: "Hesitating is a choice"): two sides of the scene's own choices, each ending on
    // one she can always take, a hesitation that is one of them, said plainly, and time enough to read two answers.
    const cr = sc.crisis, byId = new Map((sc.choices ?? []).map((c) => [c.id, c]));
    if (cr) {
      const where = `${book.id} ${sid}: crisis`;
      if (hc) err(`${where} and holdChoice on one scene (only one can decide it)`);
      if (!Array.isArray(cr.sides) || cr.sides.length !== 2) err(`${where}.sides must be two lists of choice ids`);
      for (const side of cr.sides ?? []) {
        for (const id of side) if (!byId.has(id)) err(`${where}: "${id}" is not one of its choices`);
        if (byId.get(side.at(-1))?.requires) err(`${where}: a side must end on a choice she can always take ("${side.at(-1)}" has requires)`);
      }
      if (!byId.has(cr.late) || byId.get(cr.late)?.requires) err(`${where}.late "${cr.late}" must be one of its choices, open to her always`);
      if (!/^\*I [a-z][^*]*\*$/.test(cr.froze ?? "")) err(`${where}.froze must say plainly what she did, as her act ("*I hesitate...*")`);
      if (cr.within !== undefined && !(cr.within >= 6000 && cr.within <= 20000)) err(`${where}.within should be 6 to 20 seconds`);
      if (sc.conversation && !(sc.conversation.maxTurns > 1)) err(`${where} in a talk needs maxTurns of 2 or more (it freezes after her line before the last)`);
    }
    for (const b of [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) {
      if (b.gesture && !["hold", "swipe", "tap", "find", "trace", "duel"].includes(b.gesture.kind)) err(`${book.id} ${sid}: unknown gesture "${b.gesture.kind}"`);
      if (b.gesture && !b.gesture.prompt) err(`${book.id} ${sid}: a gesture needs a prompt`);
      // Her eyes (owner, 2026-11-18: the scene was lit before she was asked to open her eyes): a hold that shuts or keeps
      // her eyes shut darkens the picture (gesture.eyes), and the hold that opens them is the beat that shows the picture.
      if (b.gesture?.kind === "hold" && !b.gesture.reveal && /\b(close|shut)\b[^.]*\beyes\b|\beyes\b[^.]*\bshut\b/i.test(b.gesture.prompt ?? "") && !b.gesture.eyes) err(`${book.id} ${sid}: the hold "${b.gesture.prompt}" shuts her eyes, so it must darken the picture (gesture.eyes "closed")`);
      if (b.gesture?.eyes && b.gesture.eyes !== "closed") err(`${book.id} ${sid}: gesture.eyes is "closed"`);
      if (b.gesture?.reveal && /open your eyes/i.test(b.gesture.prompt ?? "") && !(b.still || b.clip)) err(`${book.id} ${sid}: an "Open your eyes" hold must carry the picture she opens them on`);
      // A timed gesture (owner, 2026-11-05) always has a dead end that shows the consequence on video and sends her back.
      const g = b.gesture;
      if (g?.kind === "tap" && !(g.count >= 2)) err(`${book.id} ${sid}: a tap gesture needs "count" (2 or more taps)`);
      // The games between the story (owner, 2026-11-07): each needs what it plays with, or it would show nothing to do.
      if (g?.kind === "find") {
        const sp = g.spot;
        if (!sp || !(sp.x > 0 && sp.x < 1 && sp.y > 0 && sp.y < 1 && sp.r >= 0.02 && sp.r <= 0.3)) err(`${book.id} ${sid}: a find needs "spot" {x, y inside 0..1, r 0.02 to 0.3}`);
        if (!b.still) err(`${book.id} ${sid}: a find must be on a beat with its own "still" (the spot is in that picture)`);
      }
      if (g?.kind === "trace" && !["circle", "star", "triangle", "spiral", "door"].includes(g.shape)) err(`${book.id} ${sid}: a trace needs "shape": circle, star, triangle, spiral or door`);
      if (g?.kind === "duel") {
        if (!g.by) err(`${book.id} ${sid}: a duel needs "by", who she faces`);
        if (!(g.rounds?.length >= 2)) err(`${book.id} ${sid}: a duel needs 2 or more rounds`);
        for (const [i, r] of (g.rounds ?? []).entries())
          if (!r.line || r.options?.length !== 3 || !(r.answer >= 0 && r.answer < 3) || new Set(r.options).size !== 3) err(`${book.id} ${sid}: duel round ${i + 1} needs a line, three different options and the winning one's index`);
        if (g.within && !(g.within >= 5000 && g.within <= 20000)) err(`${book.id} ${sid}: a duel's "within" (each round) should be 5 to 20 seconds`);
      }
      if (g && g.kind !== "duel" && (g.within || g.fail) || g?.kind === "duel" && g.fail) {
        if (g.kind !== "duel" && !(g.within >= 1500 && g.within <= 15000)) err(`${book.id} ${sid}: a timed gesture's "within" should be 1.5 to 15 seconds`);
        if (!g.fail || !S[g.fail]) err(`${book.id} ${sid}: a timed gesture needs "fail", an existing dead-end scene`);
        else {
          const f = S[g.fail];
          if (f.type !== "end" || !f.retryFrom) err(`${book.id} ${sid}: "${g.fail}" must be a dead end (type "end" with retryFrom), so failing shows the consequence and sends her back`);
          if (!(f.beats ?? []).some((x) => x.clip)) err(`${book.id} ${sid}: the dead end "${g.fail}" must show the failure on video`);
        }
        if (g.kind === "hold" && (g.ms ?? 4500) >= g.within) err(`${book.id} ${sid}: a timed hold's "ms" must fit inside "within"`);
      }
      if (b.haptic && !["jolt", "heartbeat", "shiver", "tap"].includes(b.haptic)) err(`${book.id} ${sid}: unknown haptic "${b.haptic}"`);
    }
  }
  // Sense reads (owner, 2026-11-06: "it kept having gaps"): on this PC, every Sandman chapter's on-screen text must match
// the fingerprint recorded when it was last read for sense (production/sense-read.md), so a changed chapter cannot go
// live unread. Vercel has no audit files; the gate runs where the media is, like the likeness gate.
// Coraline joined on 2026-11-12, after its Part One was read for sense by fresh readers in six rounds.
if (["sandman", "coraline"].includes(book.id) && existsSync(join(APP, "public", "clips", book.id))) {
  execFileSync(process.execPath, [join(APP, "scripts", "player-view.mjs"), book.id], { stdio: "ignore" });
  const now = JSON.parse(readFileSync(join(ROOT_DIR, "audit", `${book.id}-chapters.json`), "utf8"));
  const f = join(ROOT_DIR, "audit", `sense-${book.id}.json`);
  const read = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).chapters ?? {} : {};
  const unread = Object.entries(now).filter(([ch, c]) => read[ch]?.hash !== c.hash);
  for (const [ch, c] of unread) err(`${book.id} ${ch} (${c.title}): its on-screen text changed since its sense read: read it from audit/${book.id}-player-view.txt (production/sense-read.md), fix what does not make sense, then record it in audit/sense-${book.id}.json`);
}
// "You" everywhere (owner, 2026-11-16): in a book whose narrator says "you", every scene's narration must be as it was
// when the scene was last put through the rewrite (scripts/you-rewrite.mjs, then you-apply.mjs), so no line written
// or edited since can slip back to "she" or "Aurie". Runs on this PC, where production/you/ is.
if (book.narrator === "you" && existsSync(join(ROOT_DIR, "production", "you"))) {
  const f = join(ROOT_DIR, "production", "you", `${book.id}.seen.json`);
  const seen = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  for (const sid of Object.keys(S)) if (seen[sid] !== narratorPrint(book, sid)) err(`${book.id} ${sid}: its narration changed since it was last put into "you": run node --env-file=.env.local scripts/you-rewrite.mjs ${book.id} --scenes ${sid}, then scripts/you-apply.mjs ${book.id}`);
}
// A talk against the clock names one of its own choices as the way out when time runs out (the Oldest Game).
  for (const [sid, sc] of Object.entries(S)) {
    const to = sc.conversation?.timeout;
    if (!to) continue;
    if (!(to.within >= 5000 && to.within <= 60000)) err(`${book.id} ${sid}: conversation.timeout.within should be 5 to 60 seconds`);
    if (!(sc.choices ?? []).some((c) => c.id === to.exit)) err(`${book.id} ${sid}: conversation.timeout.exit "${to.exit}" is not one of its choices`);
  }
  // A game in every chapter (owner, 2026-11-07: "I still don't see a lot of interactive games in between story"): each
  // chapter of every book has at least one moment done with her hand (a gesture, a hold choice) or a talk against the
  // clock (Neverwhere too, owner 2026-11-08: "do the same for Neverwhere").
  // The game must play whatever she chose before (2026-11-08: Neverwhere's Hob find was only for players whose Sandman
  // Aurie befriended Hob): every road through the chapter meets one, on a beat with no condition, on both sides of one
  // condition, after the choice she took, or in a scene further down that road.
  {
    const games = (bs) => bs.filter((b) => b.gesture);
    const always = (bs) => games(bs).some((b) => !b.if?.length && !b.unless?.length || b.if?.length === 1 && games(bs).some((o) => o.unless?.length === 1 && o.unless[0] === b.if[0]));
    const chapterOf = new Map(), starts = [];
    let chapter = null;
    for (const [sid, sc] of Object.entries(S)) {
      if (sc.episodeTitle) { chapter = sc.episodeTitle; starts.push(sid); }
      chapterOf.set(sid, chapter);
    }
    const road = (sid, ch, seen) => {
      const sc = S[sid];
      if (!sc || chapterOf.get(sid) !== ch || seen.has(sid)) return false; // left the chapter, or went round, with no game
      if (sc.type === "end") return true; // a dead end sends her back to play it again
      const next = new Set([...seen, sid]);
      const skipped = (sc.branch ?? []).every((x) => road(x.next, ch, next)); // the scene may be passed over entirely
      if (sc.holdChoice || sc.conversation?.timeout || always(sc.beats ?? [])) return skipped;
      const exits = [...(sc.choices ?? []).filter((c) => !always(c.aftermath ?? [])).flatMap((c) => [c.next, ...(c.branch ?? []).map((x) => x.next)]), ...(sc.next ? [sc.next] : [])];
      return skipped && (sc.choices?.length || sc.next ? exits.every((n) => road(n, ch, next)) : false);
    };
    for (const sid of starts) {
      const ch = chapterOf.get(sid), mine = Object.keys(S).filter((k) => chapterOf.get(k) === ch);
      if (road(sid, ch, new Set())) continue;
      const any = mine.some((k) => S[k].holdChoice || S[k].conversation?.timeout || games([...(S[k].beats ?? []), ...(S[k].choices ?? []).flatMap((c) => c.aftermath ?? [])]).length);
      err(any ? `${book.id} ${ch}: its game is missed on some roads through the chapter; give it one that always plays` : `${book.id} ${ch}: no game in this chapter (a find, trace, duel, hold, swipe or tap, a hold choice, or a timed talk)`);
    }
  }
  for (const [id, card] of Object.entries(cards)) {
    if (!card || typeof card !== "object") continue;
    // No voice at all falls back to the default woman's voice: every card needs its own, or one per speaker.
    if (!card.ttsVoice && !(card.speakers && Object.values(card.speakers).every((sp) => sp?.ttsVoice))) err(`${book.id} card ${id}: no ttsVoice (it would speak in the default woman's voice)`);
    checkVoice(`${book.id} card ${id}`, card.ttsVoice, card.voiceDirection);
    for (const [label, sp] of Object.entries(card.speakers ?? {})) checkVoice(`${book.id} card ${id} ${label}`, sp?.ttsVoice, sp?.voiceDirection);
  }
  if (!S[book.start]) err(`${book.id}: start scene "${book.start}" does not exist`);

  // One recording per wording: the same words said by two voices (narrator and a character, or two characters) would share a file.
  const voiceOf = new Map();
  for (const [sid, sc] of Object.entries(S)) for (const b of [...(sc.beats ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) {
    if (!b.text) continue;
    const t = b.text.trim(), v = b.who ?? "narrator";
    if (voiceOf.has(t) && voiceOf.get(t) !== v) err(`${book.id} ${sid}: "${t.slice(0, 40)}…" is said by both ${voiceOf.get(t)} and ${v}; reword one`);
    voiceOf.set(t, v);
  }
  for (const [sid, sc] of Object.entries(S)) {
    const at = `${book.id} ${sid}`;
    if (sc.id !== sid) err(`${at}: id "${sc.id}" does not match its key`);
    if (!Array.isArray(sc.beats)) err(`${at}: no beats`);
    if (sc.next && !S[sc.next]) err(`${at}: next "${sc.next}" does not exist`);
    for (const b of [...(sc.branch ?? []), ...(sc.choices ?? []).flatMap((c) => c.branch ?? [])]) if (!S[b.next]) err(`${at}: branch to missing scene "${b.next}"`);
    if (sc.fx && !FX.has(sc.fx)) err(`${at}: unknown fx "${sc.fx}"`);
    if (sc.retryFrom) {
      if (sc.type !== "end") err(`${at}: retryFrom is only for dead ends (type "end")`);
      if (!S[sc.retryFrom]) err(`${at}: retryFrom "${sc.retryFrom}" does not exist`);
      else {
        // The scene she goes back to must be able to lead here again, or the dead end can never be undone.
        const seen = new Set(); const st = [sc.retryFrom];
        while (st.length) { const x = st.pop(); if (seen.has(x) || !S[x]) continue; seen.add(x); const s = S[x]; if (s.next) st.push(s.next); for (const c of s.choices ?? []) st.push(c.next, ...(c.branch ?? []).map((b) => b.next)); for (const b of s.branch ?? []) st.push(b.next); for (const bt of [...(s.beats ?? []), ...(s.choices ?? []).flatMap((c) => c.aftermath ?? [])]) if (bt.gesture?.fail) st.push(bt.gesture.fail); }
        if (!seen.has(sid)) err(`${at}: going back to ${sc.retryFrom} cannot lead to this dead end again`);
      }
    }
    // Owner's rule: endings and dead ends play on video.
    if (sc.type === "end" && book.status === "planning" && !(sc.beats ?? []).some((b) => b.clip) && !/credits/i.test(sc.title ?? "")) err(`${at}: an ending or dead end must have a video, not only stills`);
    const bed = (id) => haveMedia && id && id !== "none" && !existsSync(join(media, "audio", "ambience", `${id}.mp3`));
    if (bed(sc.ambience)) err(`${at}: ambience ${sc.ambience}.mp3 is missing (run tools/gen_ambience.py)`);

    const allBeats = [...(sc.beats ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])];
    for (const b of allBeats) {
      if (b.fx && !FX.has(b.fx)) err(`${at}: unknown fx "${b.fx}"`);
      if (haveMedia && b.clip && !existsSync(join(media, `${b.clip}.mp4`))) want(`${at}: clip ${b.clip}.mp4 is missing`);
      if (haveMedia && b.still && !existsSync(join(media, "stills", `${b.still}.jpg`))) want(`${at}: still ${b.still}.jpg is missing`);
      if (bed(b.ambience)) err(`${at}: ambience ${b.ambience}.mp3 is missing (run tools/gen_ambience.py)`);
      if (haveMedia && b.sfx && !existsSync(join(media, "audio", "sfx", `${b.sfx}.mp3`))) want(`${at}: sound effect ${b.sfx}.mp3 is missing (run tools/gen_sfx.py)`);
      // A character's own line (owner, 2026-11-06): a real card with a voice, shown under a name the player knows.
      if (b.who) {
        if (!b.text) err(`${at}: a line for ${b.who} with no words`);
        else if (!cards[b.who]?.ttsVoice) err(`${at}: "${b.text.slice(0, 40)}…" is said by "${b.who}", which has no character card with a voice`);
        if (b.style) err(`${at}: ${b.who}'s line cannot also be a ${b.style} card`);
        if (b.who === "orpheus") err(`${at}: say it as "orphea-dream", so the name on screen reads Orphea`);
      }
      if (haveMedia && b.text && !existsSync(join(media, "audio", "lines", `${lineId(b.text)}.mp3`))) want(`${at}: no narration recording for "${b.text.slice(0, 50)}" (run tools/gen_narration.py, then tools/pace_lines.py)`);
    }

    const ids = new Set();
    for (const c of sc.choices ?? []) {
      if (ids.has(c.id)) err(`${at}: choice id ${c.id} appears twice`);
      ids.add(c.id);
      if (!S[c.next]) err(`${at}: choice ${c.id} goes to missing scene "${c.next}"`);
    }

    const cv = sc.conversation;
    if (cv) {
      if (!cards[cv.character]) err(`${at}: character "${cv.character}" has no card`);
      for (const id of ids) if (!(id in (cv.exits ?? {}))) err(`${at}: choice ${id} is not one of the conversation's exits`);
      for (const id of Object.keys(cv.exits ?? {})) if (!ids.has(id)) err(`${at}: exit ${id} has no choice to play`);
      for (const t of cv.triggers ?? []) {
        if (!(t.exit in (cv.exits ?? {}))) err(`${at}: trigger points at unknown exit ${t.exit}`);
        try { new RegExp(t.player, "i"); if (t.afterCharacter) new RegExp(t.afterCharacter, "i"); } catch { err(`${at}: trigger has an invalid pattern`); }
        // "\b" typed once in the book file is a backspace, not a word edge: "I am hope" never won the Oldest Game (2026-11-15).
        if (/[\x00-\x1f]/.test(t.player + (t.afterCharacter ?? ""))) err(`${at}: trigger pattern holds a control character (write a word edge as \\\\b in the book file)`);
      }
      // Everything offered under Ideas must be distinct, so no line ever appears twice.
      const offered = [...(cv.suggestions ?? []), ...(sc.choices ?? []).map((c) => c.text)];
      const seen = new Map();
      for (const o of offered) {
        const k = norm(o);
        if (seen.has(k)) err(`${at}: the line "${o}" is offered twice under Ideas`);
        seen.set(k, o);
      }
      if (!cv.opening) warn(`${at}: conversation has no opening line`);
      // With no connection the talk offers its choices as buttons (played on a plane, 2026-11-09), so one must always be
      // open: a choice with no requirement, or a pair that splits on one flag (one needs it, the other needs it unset).
      const reqs = (sc.choices ?? []).map((c) => c.requires);
      const only = (r, k) => r && Object.keys(r).length === 1 && r[k]?.length === 1 ? r[k][0] : null;
      const open = reqs.some((r) => !r || !Object.keys(r).length)
        || reqs.some((r) => only(r, "flags") && reqs.some((q) => only(q, "notFlags") === only(r, "flags")));
      if (!open) err(`${at}: every choice has a requirement, so a talk played offline can leave no button; give one choice no requirement`);
    } else {
      const offered = (sc.choices ?? []).map((c) => norm(c.text));
      if (new Set(offered).size !== offered.length) err(`${at}: two choices have the same text`);
    }
  }

  // Games against the clock play the danger track (owner, 2026-11-18: "fast pace music to trigger anxiety"): a book
  // with a timed game, a duel or a talk against the clock must have audio/music/danger.mp3 where its media is.
  {
    const racing = Object.values(S).some((sc) => sc.conversation?.timeout || [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])].some((b) => b.gesture && (b.gesture.kind === "duel" || (b.gesture.within && b.gesture.fail))));
    if (racing && haveMedia && !existsSync(join(media, "audio", "music", "danger.mp3"))) err(`${book.id}: it has games against the clock but no danger music (audio/music/danger.mp3; tools/gen_music.py danger)`);
  }
  // The second reply rules (plan-coraline.md, section 2): a book that uses them ships only with a passing reply check
  // made on the prompts, cards and scenes as they are now (scripts/check-replies.mjs keeps the same fingerprint).
  if (book.replyRules === 2) {
    const h = createHash("sha256");
    for (const f of ["src/app/api/imagine/route.ts", "src/app/api/dialogue/route.ts"]) h.update(readFileSync(join(APP, f)));
    h.update(JSON.stringify(cards, (k, v) => (k === "look" ? undefined : v))); // how someone looks is for pictures, not replies
    h.update(JSON.stringify(Object.values(S).map((s) => [s.id, s.summary, s.imagine, s.conversation])));
    const now = h.digest("hex").slice(0, 16);
    const file = join(APP, "src", "content", "reply-check.json");
    const rec = existsSync(file) ? JSON.parse(readFileSync(file, "utf8"))[book.id] : null;
    const say = book.status === "planning" ? warn : err; // a pilot may be played while it is still being tuned
    // Long play is checked, not only its first beats (owner, 2026-11-20, the research's recommendations): a book with
    // free play needs a check that walked every free stretch to its end, carrying her memory from one to the next.
    const roams = Object.values(S).filter((s) => (s.imagine?.roam ?? []).length > 1);
    if (!rec) say(`${book.id}: no reply check on record (run: node --env-file=.env.local scripts/check-replies.mjs ${book.id})`);
    // The owner may also open a book on prompts changed AFTER a check, for exactly those prompts and no others (owner,
    // 2026-11-27, "Go now": her adult lines are taken up, which the check does not play; her own lines of the evening
    // were replayed instead): replyWaiver "<the record's at>+<the prompts' fingerprint>". Any later change to the
    // prompts, cards or scenes needs a new check, or the owner's word again.
    else if (rec.fingerprint !== now && book.replyWaiver === `${rec.at}+${now}`) warn(`${book.id}: the prompts changed since the reply check of ${rec.at.slice(0, 10)} (${rec.fails.length} problem(s) then); opened as they are now by the owner's waiver`);
    else if (rec.fingerprint !== now) say(`${book.id}: the prompts, cards or scenes changed since the reply check of ${rec.at.slice(0, 10)} (they are now ${now}): run it again`);
    // A beat the writer failed to give was still walked past, and it stands in the record as a fault (2026-11-23, full13:
    // two of 58 came back as broken JSON), so it counts here and is weighed with the other faults.
    else if (roams.length && !(rec.walk + rec.fails.filter((f) => / walk, beat \d+[^:]*: no beat/.test(f)).length >= roams.reduce((n, s) => n + s.imagine.maxBeats, 0))) say(`${book.id}: the reply check of ${rec.at.slice(0, 10)} did not walk the free stretches to their ends (the long walk): run it again`);
    // The owner may open a book on a check that failed only on one-off slips (2026-11-18, "Open the door": 1 in 213):
    // book.replyWaiver names that record, and any later change to the prompts, cards or scenes needs a new check.
    else if (!rec.passed && book.replyWaiver === rec.at) warn(`${book.id}: the reply check of ${rec.at.slice(0, 10)} failed (${rec.fails.length} problem(s)), opened by the owner's waiver`);
    else if (!rec.passed) say(`${book.id}: the reply check failed (${rec.fails.length} problem(s)): ${rec.fails[0]}`);
  }

  // A stretch she steers herself (plan-coraline.md, sections 5 and 8; owner, 2026-11-11): it lives on the other side of
  // the door or in a dream, never in the real house; it always offers all three ways to move (three lines to tap, a
  // box to type in, things to tap in the picture); it names the beat that calls her back; and every sound a written
  // beat may pick is one the book owns, so a made-up moment is never silent and never asks for a file that is not there.
  const snd = book.sounds;
  if (snd) {
    const own = { music: new Set(snd.music ?? []), ambience: new Set(snd.ambience ?? []), sfx: new Set(Object.keys(snd.sfx ?? {})) };
    for (const [kind, ids] of Object.entries(own)) for (const id of ids) if (haveMedia && !existsSync(join(media, "audio", kind, `${id}.mp3`))) want(`${book.id}: sounds.${kind} lists ${id}, but ${id}.mp3 is not made`);
    for (const [sid, sc] of Object.entries(S)) {
      if (sc.music && sc.music !== "none" && !own.music.has(sc.music)) err(`${book.id} ${sid}: music "${sc.music}" is not in the book's sounds`);
      if (sc.ambience && sc.ambience !== "none" && !own.ambience.has(sc.ambience)) err(`${book.id} ${sid}: ambience "${sc.ambience}" is not in the book's sounds`);
      for (const b of [...(sc.beats ?? []), ...(sc.imagine?.back ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) if (b.sfx && !own.sfx.has(b.sfx)) err(`${book.id} ${sid}: sound effect "${b.sfx}" is not in the book's sounds`);
    }
  }
  // A move's tag is remembered for the whole book (C_<TAG>): two scenes must never share one, or her act in one would
  // play the other's call-back (2026-11-18: WALKED_OUT in the other bedroom made the theatre dog tell her to sit down).
  { const seen = new Map(); for (const [sid, sc] of Object.entries(S)) for (const tag of Object.keys(sc.imagine?.moves ?? {})) { if (seen.has(tag)) err(`${book.id} ${sid}: the move "${tag}" is also ${seen.get(tag)}'s (tags are remembered for the whole book)`); else seen.set(tag, sid); } }
  for (const [sid, sc] of Object.entries(S)) {
    const im = sc.imagine;
    if (!im) continue;
    const at = `${book.id} ${sid}`;
    if (!snd?.music?.length || !snd?.ambience?.length) err(`${at}: an imagined stretch needs the book's "sounds" lists (music and ambience), or its beats would be silent`);
    if (!cards.narrator?.ttsVoice) err(`${at}: an imagined stretch needs a "narrator" card with a voice`);
    if (!["other", "dream", "real"].includes(im.where)) err(`${at}: an imagined stretch must say where it is: "other" (the other side of the door), "dream", or "real" (the real house, which stays ordinary)`);
    if (!im.prompt || !im.place) err(`${at}: an imagined stretch needs a prompt and a place`);
    if (!(im.cast?.length >= 1)) err(`${at}: an imagined stretch needs someone in the room (cast)`);
    for (const c of im.cast ?? []) if (!cards[c]?.ttsVoice) err(`${at}: "${c}" may speak in the imagined stretch but has no character card with a voice`);
    if ((im.offers ?? []).length !== 3 || new Set((im.offers ?? []).map(norm)).size !== 3) err(`${at}: an imagined stretch opens with exactly three different offers`);
    if (!((im.things ?? []).length >= 2)) err(`${at}: an imagined stretch needs two or more things to tap in the picture (the third way to move)`);
    for (const t of im.things ?? []) if (!t.label || !t.line || !(t.x > 0 && t.x < 1 && t.y > 0 && t.y < 1)) err(`${at}: thing "${t.id}" needs a label, a line and a place inside the picture`);
    if ((im.things ?? []).length && ![...(sc.beats ?? [])].reverse().find((b) => b.still || b.clip)?.still) err(`${at}: the things to tap need a still as the scene's last picture`);
    if (!((im.senses ?? []).length >= 3)) err(`${at}: an imagined stretch needs three or more senses of the room`);
    // Led open play (owner, 2026-11-14): a stretch may run up to 8 beats, but then it must say where the story is
    // leading her, and her own play must be able to arrive at the scene's fixed moments (Consequence.takes / ends).
    // Up to 12 since Coraline became mostly hers (owner, 2026-11-18: "Mostly hers").
    // Free play (Imagine.roam) may run to 20 turns: she goes where she likes, and Walk on is always there.
    if (!(im.maxBeats >= 2 && im.maxBeats <= (im.roam?.length ? 20 : 12))) err(`${at}: an imagined stretch runs 2 to ${im.roam?.length ? 20 : 12} beats`);
    if (im.maxBeats > 3 && !(im.goal ?? "").trim()) err(`${at}: a stretch of more than 3 beats must say where the story is leading her ("goal")`);
    // The open house (module 1, owner 2026-11-21): no beat limit and nothing leading her, so it must be free play she can
    // walk out of; maxBeats is then how far the reply check walks it.
    if (im.open && !((im.roam ?? []).length > 1)) err(`${at}: an open stretch is free play: it needs two or more places to roam`);
    if (im.open && im.leanFrom) err(`${at}: an open stretch never leans toward what comes next: remove "leanFrom"`);
    if ((im.roam ?? []).length > 1 && book.replyRules === 2 && !im.open) err(`${at}: free play in this book is open (module 1): set "open": true`);
    for (const [tag, m] of Object.entries(im.moves ?? {})) {
      if (m.takes && !(sc.choices ?? []).some((c) => c.id === m.takes)) err(`${at}: move ${tag} takes "${m.takes}", which is not a choice of this scene`);
      if (m.takes && (sc.choices ?? []).find((c) => c.id === m.takes)?.requires) err(`${at}: move ${tag} takes "${m.takes}", a choice with a requirement: her play could reach a moment the story has not earned`);
      if (m.takes && m.ends) err(`${at}: move ${tag} both takes a choice and ends: say one`);
      // Its trust and fear go to whoever is with her; `who` narrows them to people who can be there.
      for (const w of m.who ?? []) if (!im.cast.includes(w) && !(im.roam ?? []).some((k) => book.places?.[k]?.people.includes(w))) err(`${at}: move ${tag} is felt by "${w}", who is never with her in this stretch`);
      if ((m.trust || m.fear) && m.who && !m.who.length) err(`${at}: move ${tag} changes trust or fear but names nobody to feel it`);
    }
    // A talk after the stretch is her own way to the choices; otherwise her play must be able to arrive (takes or ends).
    if ((sc.choices ?? []).length && !sc.conversation && im.maxBeats > 3 && !Object.values(im.moves ?? {}).some((m) => m.takes || m.ends)) err(`${at}: a long stretch before choices must let her own play arrive at one of them (a move with "takes" or "ends")`);
    if (!(im.back ?? []).some((b) => b.text)) err(`${at}: an imagined stretch must name the beat that calls her back`);
    // Whoever is in the picture she sees as free play opens is with her where it begins (2.32 began in an empty hall
    // while its picture showed the other parents watching; long walk, 2026-11-20).
    const opening = (sc.beats ?? []).filter((b) => b.still).at(-1);
    if ((im.roam ?? []).length > 1 && opening) for (const w of (opening.cast ?? []).filter((c) => !c.startsWith("aurie"))) if (!presentAt(book, im, null).includes(w)) err(`${at}: "${w}" is in the opening picture (${opening.still}) but not with her where free play begins (${im.roam[0]})`);
    // Free play: every place she can roam to exists, has its picture, and holds only people with a card.
    for (const k of im.roam ?? []) {
      const pl = book.places?.[k];
      if (!pl) { err(`${at}: roams to "${k}", which is not one of the book's places`); continue; }
      if (haveMedia && !existsSync(join(media, "stills", `${pl.still}.jpg`))) err(`${at}: the place "${k}" shows ${pl.still}, which is not made`);
      for (const w of pl.people) if (!cards[w]) err(`${at}: "${w}" is in ${k} but has no character card`);
    }
    // She can always leave (owner, 2026-11-18: "I said I slam the door shut and walk away... stuck at this scene again
    // and again"): every stretch has an arrival for walking off, going to bed, waking, or turning her back on it.
    if (!Object.values(im.moves ?? {}).some((m) => (m.takes || m.ends) && /\b(leave|leaves|walk|walks|goes back|go back|bed|wake|runs?|storms?|turns? (her|your) back|gets up|gives up)\b/i.test(m.when ?? ""))) err(`${at}: the stretch has no way for her to leave (a move with "takes" or "ends" for walking off, going to bed, waking or turning her back)`);
    for (const b of im.back ?? []) if (b.who && !cards[b.who]?.ttsVoice) err(`${at}: the call back is said by "${b.who}", which has no character card with a voice`);
    if (!sc.conversation && !(sc.choices ?? []).length && !sc.next) err(`${at}: nothing follows the imagined stretch`);
  }
  // A memory for each character (owner, 2026-11-14, every book): what she says is filed under its place in plain
  // words, so the people who were there can find it again ("in the garden"); a scene title ("Exploring") told them nothing.
  for (const [sid, sc] of Object.entries(S)) {
    if ((sc.conversation || (book.replyRules === 2 && sc.imagine)) && !(sc.where ?? "").trim()) err(`${book.id} ${sid}: a scene where she speaks or acts needs "where" (the place in plain words): her memories are filed under it`);
    for (const w of [...(sc.imagine?.watchers ?? []), ...(sc.conversation?.watchers ?? [])]) if (!cards[w]) err(`${book.id} ${sid}: "${w}" is named as watching but has no character card`);
  }
  for (const [id, card] of Object.entries(cards)) if (card?.person && !cards[card.person]) err(`${book.id}: card "${id}" is the same person as "${card.person}", which has no card`);

  // Flags: everything read (requires, if/unless, effectsIf, branches) must be settable; in a planning skeleton
  // everything set must also be read somewhere, or the choice that sets it changes nothing (56 of the Sandman's
  // 99 flags were set and never read, which is why Neverwhere locks its branch map first).
  const setFlags = new Set(), readFlags = new Set();
  const noteReq = (r) => { for (const f of [...(r?.flags ?? []), ...(r?.notFlags ?? [])]) readFlags.add(f); };
  for (const sc of Object.values(S)) {
    for (const b of sc.branch ?? []) noteReq(b.requires);
    for (const b of [...(sc.beats ?? []), ...(sc.imagine?.back ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) for (const f of [...(b.if ?? []), ...(b.unless ?? [])]) readFlags.add(f);
    for (const c of Object.values(sc.imagine?.moves ?? {})) { noteReq(c.requires); for (const f of Object.keys(c.effects?.flags ?? {})) setFlags.add(f); }
    for (const c of sc.choices ?? []) {
      noteReq(c.requires);
      for (const b of c.branch ?? []) noteReq(b.requires);
      for (const e of c.effectsIf ?? []) { readFlags.add(e.flag); for (const f of Object.keys(e.effects?.flags ?? {})) setFlags.add(f); }
      for (const f of Object.keys(c.effects?.flags ?? {})) setFlags.add(f);
    }
    for (const c of Object.values(sc.conversation?.consequences ?? {})) { noteReq(c.requires); for (const f of Object.keys(c.effects?.flags ?? {})) setFlags.add(f); }
  }
  for (const f of [...readFlags].filter((x) => x.includes(":"))) { checkForeign(book.id, f); readFlags.delete(f); }
  for (const f of readFlags) if (!setFlags.has(f) && !f.startsWith("C_")) err(`${book.id}: flag ${f} is read but nothing ever sets it`);
  if (book.status === "planning") for (const f of setFlags) if (!readFlags.has(f)) err(`${book.id}: flag ${f} is set but never read (a choice that changes nothing)`);

  // The hero on screen (planning rule 2): where beats say who is in the picture, every scene except the
  // cutaways and endings must show Aurie at least once, and no cutaway may follow another.
  const hasCast = Object.values(S).some((sc) => (sc.beats ?? []).some((b) => b.cast));
  if (hasCast) {
    const isCut = (sc) => /^Cutaway/.test(sc.title ?? "");
    for (const [sid, sc] of Object.entries(S)) {
      const beats = [...(sc.beats ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])];
      if (!isCut(sc) && sc.type !== "end" && beats.some((b) => b.cast) && !beats.some((b) => b.cast?.some((c) => c === "aurie" || c.startsWith("aurie-")))) err(`${book.id} ${sid}: no picture of Aurie in this scene`);
      if (isCut(sc) && sc.next && S[sc.next] && isCut(S[sc.next])) err(`${book.id} ${sid}: two cutaways in a row (${sc.next})`);
    }
  }

  // The cast record (production/<book>-cast.json, where it exists: not on Vercel): every person or creature named in
  // a beat's cast must be there, as a character with a sheet or as background, so no one is drawn without a reference.
  const castFile = join(APP, "..", "production", `${book.id}-cast.json`);
  if (existsSync(castFile)) {
    const rec = JSON.parse(readFileSync(castFile, "utf8"));
    const known = new Set([...Object.keys(rec.characters ?? {}), ...Object.keys(rec.background ?? {})]);
    const missing = new Map();
    for (const [sid, sc] of Object.entries(S)) for (const b of [...(sc.beats ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) for (const w of b.cast ?? []) if (!known.has(w)) missing.set(w, sid);
    for (const [w, sid] of missing) err(`${book.id} ${sid}: "${w}" is in the picture but not in production/${book.id}-cast.json`);
    for (const [id, c] of Object.entries(rec.characters ?? {})) if (c.sheet && !existsSync(join(APP, "..", c.sheet)) && existsSync(join(APP, "..", "characters"))) warn(`${book.id}: ${id} has no sheet yet (${c.sheet})`);
  }

  // Every scene must be reachable from the start.
  const reach = new Set();
  const stack = [book.start];
  while (stack.length) {
    const id = stack.pop();
    if (reach.has(id) || !S[id]) continue;
    reach.add(id);
    const sc = S[id];
    if (sc.next) stack.push(sc.next);
    for (const c of sc.choices ?? []) stack.push(c.next, ...(c.branch ?? []).map((b) => b.next));
    for (const b of sc.branch ?? []) stack.push(b.next);
    for (const bt of [...(sc.beats ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) if (bt.gesture?.fail) stack.push(bt.gesture.fail); // a timed gesture's dead end
  }
  for (const id of Object.keys(S)) if (!reach.has(id)) warn(`${book.id} ${id}: no path from the start reaches this scene`);
  if (!haveMedia) warn(`${book.id}: media folder not present here, picture and narration checks skipped`);
  // LIKENESS rule 8, enforced: a published clip with Aurie in it must have been through the face restore
  // (nw-clips writes assets/clips/<book>/_checks.json). A rule with no check is a wish.
  const shotsFile = join(BOOKS, book.id, "shots.json"), checksFile = join(ROOT_DIR, "assets", "clips", book.id, "_checks.json");
  if (haveMedia && existsSync(shotsFile) && existsSync(join(ROOT_DIR, "assets", "clips", book.id))) {
    const shotList = JSON.parse(readFileSync(shotsFile, "utf8")).shots ?? {};
    const checks = existsSync(checksFile) ? JSON.parse(readFileSync(checksFile, "utf8")) : {};
    // Every published clip was looked at (frame strip and cut report) before it reached the game.
    for (const [sid, sh] of Object.entries(shotList)) {
      if (sh.kind === "clip" && !sh.made && !sh.reuse && existsSync(join(media, `${sid}.mp4`)) && !checks[sid]?.reviewed)
        err(`${book.id} ${sid}: published without a review of its frames (nw-clips --approve after looking at assets/review/clips/${sid}.jpg)`);
    }
    for (const [sid, sh] of Object.entries(shotList)) {
      if (sh.kind !== "clip" || sh.made || sh.reuse || !(sh.cast ?? []).some((c) => c.startsWith("aurie"))) continue;
      if (existsSync(join(media, `${sid}.mp4`)) && !checks[sid]?.restore) err(`${book.id} ${sid}: published with Aurie in it but never face-restored (LIKENESS rule 8; run nw-clips, which restores automatically)`);
    }
  }
  // Owner's rule (2026-10-25): tell the story at the Sandman's density, one short sentence per beat and a picture on most
  // beats, never a paragraph over one still. Batches rebuilt to it (book.dense) must hold it; the rest are reported.
  if (book.status === "planning") {
    const batchOf = (s) => "AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(Number(s.split(".")[0]) || 0, 23)];
    const by = {};
    for (const [sid, sc] of Object.entries(S)) {
      if (!/^\d/.test(sid)) continue;
      const k = batchOf(sid), r = (by[k] ??= { long: 0, beats: 0, pics: 0 });
      for (const bt of [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) {
        if (!bt.text) continue;
        r.beats++; if (bt.still || bt.clip) r.pics++;
        if (bt.text.split(/\s+/).length > 25) { r.long++; if (book.dense?.includes(k)) err(`${book.id} ${sid}: a beat of ${bt.text.split(/\s+/).length} words in batch ${k} (keep beats to one short sentence, 25 words at most)`); }
        // One thought per line, as in the Sandman (owner, 2026-10-25: "squeezing a lot of text in one sentence ...
        // extend more scenes instead"). From book.shortFrom on: 16 words, two sentences, one colon at most.
        if (book.dense?.includes(k) && book.shortFrom && k >= book.shortFrom) {
          const words = bt.text.split(/\s+/).length, sentences = (bt.text.match(/[.!?](\s|$)/g) ?? []).length, colons = (bt.text.match(/:/g) ?? []).length;
          if (words > 16 || sentences > 2 || colons > 1) err(`${book.id} ${sid}: "${bt.text.slice(0, 60)}…" is ${words} words, ${sentences} sentences, ${colons} colons (one thought per line: 16 words, 2 sentences, 1 colon at most; split it into more beats)`);
        }
      }
    }
    // One beat, one picture (owner, 2026-10-28; production/directing-method.md): a still may carry at most three lines,
    // four only when the picture shows every one of them. Clips and talking loops carry movement and speech, so they may run on.
    const shotFile = join(BOOKS, book.id, "shots.json"), stillShots = existsSync(shotFile) ? JSON.parse(readFileSync(shotFile, "utf8")).shots ?? {} : {};
    for (const [sid, sc] of Object.entries(S)) {
      if (!/^\d/.test(sid) || !book.dense?.includes(batchOf(sid))) continue;
      for (const L of [sc.beats, ...(sc.choices ?? []).map((c) => c.aftermath ?? [])]) {
        let cur = null, run = [];
        const flush = () => {
          if (run.length < 4 || stillShots[cur]?.kind !== "still") return;
          const msg = `${book.id} ${sid}: ${run.length} lines over one still (${cur}), from "${run[0].text.slice(0, 40)}…"`;
          if (run.length > 4) err(`${msg} (one beat, one picture: give the later lines their own pictures)`);
          else warn(`${msg} (check the picture shows all four)`);
        };
        let prev = null;
        for (const bt of L) {
          if (!bt.text) continue;
          const p = bt.still || bt.clip;
          // The other half of an if/unless pair is the same moment told another way: she only ever hears one of them.
          const twin = bt.unless && prev?.if && String(prev.if) === String(bt.unless);
          if (p && p !== cur) { flush(); cur = p; run = [bt]; } else if (!twin) run.push(bt);
          prev = bt;
        }
        flush();
      }
    }
    for (const [k, r] of Object.entries(by)) {
      if (book.dense?.includes(k) && r.pics / r.beats < 0.5) err(`${book.id} batch ${k}: pictures on ${Math.round(100 * r.pics / r.beats)}% of beats (the standard is most beats; Sandman about 75%)`);
      if (!book.dense?.includes(k) && r.long) warn(`${book.id} batch ${k}: not yet rebuilt to the Sandman's density (${r.long} long beats)`);
    }
  }
  // Owner's rule (2026-10-25: batches written apart must tell one story): each held-back twist and each named person
  // or thing has a scene where it is first revealed (book.reveals); it must appear there, and nowhere earlier in
  // play order, in narration, choices, talk openings or a talk's canon (which the live dialogue can repeat).
  const order = (s) => s.split(".").map(Number), earlier = (a, z) => { const [a1, a2] = order(a), [z1, z2] = order(z); return a1 < z1 || (a1 === z1 && a2 < z2); };
  const sceneText = (sc) => [sc.title, ...sc.beats.map((x) => x.text), ...(sc.choices ?? []).flatMap((c) => [c.text, ...(c.aftermath ?? []).map((x) => x.text)]),
    sc.conversation?.opening, ...(sc.conversation?.canon ?? []), ...Object.values(sc.conversation?.exits ?? {})].filter(Boolean);
  for (const rv of book.reveals ?? []) {
    const re = new RegExp(rv.pattern, "i");
    if (!S[rv.at] || !sceneText(S[rv.at]).some((t) => re.test(t))) err(`${book.id} ${rv.at}: should first reveal /${rv.pattern}/ (${rv.why}) but does not`);
    for (const [sid, sc] of Object.entries(S)) if (/^\d/.test(sid) && earlier(sid, rv.at))
      for (const t of sceneText(sc)) if (re.test(t)) err(`${book.id} ${sid}: "${t.slice(0, 70)}…" reveals before ${rv.at} (${rv.why})`);
  }
  // Matthew's feathers (owner, 2026-10-26): every chapter of a signed-off batch whose stills are all published hides
  // the raven in one of them; each feather sits on a still that chapter shows, well inside the frame (phones crop the edges).
  if (book.signedOff && book.status === "planning") {
    const batchOf = (s) => "AAAABBBCCCDDEEEFFFGGGHHH"[Math.min(Number(s.split(".")[0]) || 0, 23)];
    const stillsOf = {};
    for (const [sid, sc] of Object.entries(S)) for (const bt of [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]) if (bt.still) (stillsOf[sid.split(".")[0]] ??= new Set()).add(bt.still);
    const featherCh = new Set();
    for (const [still, at] of Object.entries(book.feathers ?? {})) {
      const ch = Object.keys(stillsOf).find((c) => stillsOf[c].has(still));
      if (!ch) { err(`${book.id} feather ${still}: no scene shows that still`); continue; }
      featherCh.add(ch);
      if (!Array.isArray(at) || at.some((v) => !(v >= 0.1 && v <= 0.9))) err(`${book.id} feather ${still}: Matthew at ${JSON.stringify(at)} is too near the edge (keep 0.1 to 0.9; screens crop)`);
    }
    for (const [ch, stills] of Object.entries(stillsOf)) {
      if (!book.signedOff[batchOf(`${ch}.1`)] || featherCh.has(ch)) continue;
      const ready = [...stills].every((s) => existsSync(join(media, "stills", `${s}.jpg`)));
      if (ready) err(`${book.id} chapter ${ch}: no hidden raven (add one still to book.feathers)`);
      else warn(`${book.id} chapter ${ch}: Matthew not hidden yet (its stills are not all made)`);
    }
  }
  if (notYet) warn(`${book.id}: still being built, ${notYet} pictures, recordings or sounds not made yet`);
}

for (const w of warnings) console.log(`  note: ${w}`);
// Faces (owner, 2026-11-04: "Alex doesn't look Alex"): where the media is on this PC, every picture of Aurie or Alex on a
// line must have passed tools/audit_likeness.py since it last changed, or the owner must have accepted it there.
// Coraline joined on 2026-11-13, when its Part One stills were made (its audit reads its own shot list for back views).
for (const id of ["sandman", "coraline"]) {
  const media = join(APP, "public", "clips", id);
  if (!existsSync(media)) continue;
  const f = join(ROOT_DIR, "audit", `likeness-${id}.json`);
  if (!existsSync(f)) { err(`${id}: no likeness audit yet: run python -I tools/audit_likeness.py`); continue; }
  const a = JSON.parse(readFileSync(f, "utf8"));
  const stale = (a.pictures ?? []).filter((r) => {
    try { const st = statSync(join(ROOT_DIR, r.file)); return `${st.size}:${Math.floor(st.mtimeMs / 1000)}` !== r.stamp; } catch { return false; }
  });
  if (stale.length) err(`${id}: ${stale.length} picture(s) changed since the likeness audit (${stale.slice(0, 4).map((r) => r.id).join(", ")}…): run python -I tools/audit_likeness.py`);
  if ((a.bookStamp ?? 0) < Math.floor(statSync(join(BOOKS, id, "book.json")).mtimeMs / 1000) - 1) err(`${id}: book.json changed since the likeness audit: run python -I tools/audit_likeness.py (cached, quick)`);
  for (const r of (a.pictures ?? []).filter((r) => r.verdict === "FAIL")) err(`${id}: ${r.id} shows ${r.who === "alex" ? "Alex" : "Aurie"} at likeness ${r.score?.toFixed(2)} (under 0.40) at ${r.where.join(", ")}: restore or remake it, or the owner accepts it in production/likeness-waivers.json`);
  // A face the audit could not read is not a face that passed (owner, 2026-11-18: "Above is mistake not aurie face":
  // the ending's still showed a stranger and went through as "no readable face"). Only a shot staged from behind may
  // go unjudged; any other must be restored, remade, or restaged "seen from behind, her face not seen".
  if (id === "coraline") for (const r of (a.pictures ?? []).filter((r) => r.verdict === "no readable face" && !r.back)) err(`${id}: ${r.id} is meant to show ${r.who === "alex" ? "Alex" : "Aurie"}'s face, but the audit could not read one (at ${r.where.join(", ")}): restore or remake it, or restage it from behind`);
}

// Her look (owner, 2026-11-22: "Another aurie face caught inconsistent"): the likeness audit measures only her face, so
// cor-1.3-door-ajar went live at 0.44 with her hair in a bun, another woman to the eye. Every made still of Coraline
// that lists Aurie must have passed tools/audit_look.py (her hair long, straight, black and loose; her face, where it
// shows, an East Asian woman in her thirties) since it last changed, or the owner must have accepted it.
for (const id of ["coraline"]) {
  const stills = join(APP, "public", "clips", id, "stills");
  if (!existsSync(stills)) continue;
  const f = join(ROOT_DIR, "audit", `look-${id}.json`);
  if (!existsSync(f)) { err(`${id}: no look audit yet: run BOOK_ID=${id} python -I tools/audit_look.py`); continue; }
  const a = JSON.parse(readFileSync(f, "utf8"));
  const seen = new Map((a.pictures ?? []).map((r) => [r.id, r]));
  const shots = JSON.parse(readFileSync(join(BOOKS, id, "shots.json"), "utf8")).shots;
  const run = `run BOOK_ID=${id} python -I tools/audit_look.py`;
  const unseen = [], stale = [];
  for (const [sid, sh] of Object.entries(shots)) {
    if (sh.kind !== "still" || !(sh.cast ?? []).some((c) => c === "aurie" || c === "aurie-dream")) continue;
    let st; try { st = statSync(join(stills, `${sid}.jpg`)); } catch { continue; }
    const r = seen.get(sid);
    if (!r || String(r.verdict).startsWith("not asked")) unseen.push(sid);
    else if (`${st.size}:${Math.floor(st.mtimeMs / 1000)}` !== r.stamp) stale.push(sid);
  }
  if (unseen.length) err(`${id}: ${unseen.length} still(s) of Aurie never passed the look audit (${unseen.slice(0, 4).join(", ")}…): ${run}`);
  if (stale.length) err(`${id}: ${stale.length} still(s) changed since the look audit (${stale.slice(0, 4).join(", ")}…): ${run}`);
  for (const r of (a.pictures ?? []).filter((r) => r.verdict === "FAIL")) err(`${id}: ${r.id} shows Aurie with the wrong look (${(r.failed ?? []).join(", ")}): her hair is long, straight, black and loose; remake it, or the owner accepts it in production/likeness-waivers.json as "${r.id}:aurie-look"`);
}

// A swipe or a hold must keep "touch-action: none": an instant-tap rule ("manipulation") placed after it let phones
// take the wing-cut swipe as a pan and cancel it (2026-11-04). The restoring rule must come after every such rule.
{
  const css = readFileSync(join(APP, "src", "app", "globals.css"), "utf8");
  const lastManip = css.lastIndexOf("touch-action: manipulation");
  const restore = css.lastIndexOf(".swipe-track, .hold-pad { touch-action: none; }");
  if (lastManip >= 0 && restore < lastManip) err('globals.css: ".swipe-track, .hold-pad { touch-action: none; }" must come after the last "touch-action: manipulation" rule, or phones cancel every swipe and hold');
}

// The voice sheet (owner, 2026-11-21: "His tone and character voice kept changing at random... build a proper voice
// sheet"): every voice has its sex right, a range (how a feeling shows while the voice stays the same) and a backup of
// the same sex; one person, one voice. Its own checker says what is wrong.
try {
  execFileSync(process.execPath, [join(APP, "scripts", "voice-sheet.mjs"), "--check"], { stdio: "pipe" });
} catch (e) {
  const out = String(e.stdout ?? "").trim().split("\n").filter((l) => l.includes("✗")).slice(0, 5).map((l) => l.trim());
  err(`the voice sheet fails its check (node scripts/voice-sheet.mjs --check): ${out.join("; ") || String(e.message).slice(0, 120)}`);
}

// Every scene where she can talk or play freely names the empty picture of its place, or the reason it has none
// (owner's play, 2026-12-02: the theatre named none, Venice kept Miss Forcible's gown on, and she waited 70 to 80 s twice
// for "The picture would not come"; owner: "I cannot believe your words until I see permanent fix"). A new scene, or a
// new book, cannot be built without it.
try {
  execFileSync(process.execPath, [join(APP, "scripts", "publish-plates.mjs"), "--check"], { stdio: "pipe" });
} catch (e) {
  const out = String(e.stderr ?? "").trim().split("\n").filter((l) => l.includes("✗")).slice(0, 5).map((l) => l.trim());
  err(`a scene has no empty picture of its place (node scripts/publish-plates.mjs --check): ${out.join("; ") || String(e.message).slice(0, 120)}`);
}

if (errors.length) {
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error(`\nStory check failed: ${errors.length} problem(s). Fix them before building.`);
  process.exit(1);
}
console.log("✓ Story check passed.");
