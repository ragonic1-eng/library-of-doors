"use client";

import { useEffect, useRef, useState } from "react";
import type { Book, Imagine as ImagineT, PlayerModel, Profile, Scene, StoryBeat } from "@/lib/story/types";
import { applyBeat, applyEffect, lean, namesIn, stretchSent, wearState } from "@/lib/state/profile";
import type { PcmFeed } from "@/lib/story/pcmFeed";
import { pictureBox } from "@/components/Gestures";
import { keepLine } from "@/lib/state/playlog";
import WaitThread from "@/components/WaitThread";
import { DECLINED, SEX_HARM } from "@/lib/story/limits";

const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");

// A stretch she steers herself (plan-coraline.md, section 5; owner, 2026-11-11, from his wife's Emochi play). She taps
// an offered line, types her own, or taps a thing in the picture; the story answers with a short written beat in
// several voices, its own sound, and a picture when she asks for one. After two or three beats the authored story
// calls her back. Needs a connection: the player skips it offline and plays the canon beats.

type Voice = Promise<Blob | PcmFeed | null>;
interface Turn { role: "player" | "story"; text: string }
interface Para { who: string; text: string; sfx?: string | null }
// The stretch kept on her phone between visits (cleared when it ends or she leaves the scene: Player.tsx goTo).
export const KEEP = "lod.stretch.";
interface Kept { scene: string; paras: Para[]; her: string | null; offers: string[]; turns: Turn[]; told: number; memo: string; at: string | null }
type Line = { head?: { mood: string; ambience: string | null; music: string | null; place?: string; still?: string; name?: string }; p?: Para; mind?: { memo?: string | null; portrait?: PlayerModel | null }; meant?: Record<string, unknown>; beat?: StoryBeat; error?: string };

const NARRATOR = "narrator"; // the storyteller's card in the book's cast (a paragraph that is nobody's speech)
export const PICTURES = Number.POSITIVE_INFINITY; // no count per book since 2026-11-27: the only picture limit is the day's 125 shown (owner: "I want to cap with image instead max 1 day can generate 125 images"; lib/server/budget.ts)
const REDO_MS = 9000; // how long "Not like that" stays after a beat
const REDOS = 2; // rewrites in one stretch (each costs a beat)
// Every paragraph is read aloud unasked, the narrator's too (owner, 2026-11-22: "There is some part that the game
// doesn't narrates... isn't it already suppose to be default the game should read?"). Until then the narrator's were
// read only on a tap, a saving chosen on 2026-11-12 when a take cost fifteen times more (production/budget.md: a
// narrator paragraph is now about 0.03 yuan).
// Each person here speaks in their own steady voice, never in the room's mood (owner, 2026-11-21: "His tone and
// character voice kept changing at random"; the beat's mood is the room's, so a frightened room made the other mother
// sound frightened). How a feeling shows is the voice sheet's "range" (lib/server/voice.ts).
const STEERS: [string, string][] = [["Gentler", "more gently, with less menace"], ["Stranger", "stranger and more dreamlike"], ["Faster", "faster, with less talk and more happening"]];
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const now = () => performance.now();
const readingMs = (text: string) => Math.max(2600, text.split(/\s+/).length * 420 + 1000);
// How long a paragraph waits for its voice before the next one may come. Each voice is asked for as it is made (its
// first sentence plays while the rest is still coming), so a whole paragraph no longer waits 14 s for its take
// (measured 2026-11-22); a short paragraph still gives a slow voice this long, so that it is read aloud, not skipped.
const VOICE_WAIT_MS = 12_000; // the first sound of a narrator paragraph took 10 s on a slow evening (2026-11-22)

export default function Imagine({ book, scene, im, profile, commit, nameOf, fetchVoice, playVoice, stopVoices, playSfx, setSound, showPicture, showStill, logLine, softNote, ripple, onDone }: {
  book: Book;
  scene: Scene;
  im: ImagineT;
  profile: Profile;
  commit: (p: Profile) => void;
  nameOf: (character: string) => string;
  fetchVoice: (text: string, character: string, speaker?: string, mood?: string, live?: boolean) => Voice;
  playVoice: (blob: Voice, text: string) => { started: Promise<void>; ended: Promise<void> };
  stopVoices: () => void;
  playSfx: (id: string) => void;
  setSound: (s: { ambience: string | null; music: string | null }) => void;
  showPicture: (picture: Blob) => void;
  showStill: (still: string) => void; // free play: the picture of the place she has walked to
  logLine: (who: string, text: string, voice?: { character: string; speaker?: string }) => void;
  softNote: (text: string, ms?: number) => void;
  ripple: (text?: string) => void;
  onDone: (taken?: string) => void; // taken: the choice of the scene her own play arrived at (Consequence.takes)
}) {
  // The stretch she was in when she left (play as her, 2026-12-02: each return to the fog started her talk with Miss
  // Forcible over): its last beat on screen, its record and where she stood come back, and she carries on from there.
  const [kept] = useState(() => { try { const k = JSON.parse(localStorage.getItem(`${KEEP}${book.id}`) ?? "null") as Kept | null; return k?.scene === scene.id && k.paras?.length ? k : null; } catch { return null; } });
  const [paras, setParas] = useState<Para[]>(kept?.paras ?? []); // the beat on screen, as far as it has been written
  const [shown, setShown] = useState(kept?.paras.length ?? 0); // how many of them she has been shown
  const [her, setHer] = useState<string | null>(kept?.her ?? null);
  const [offers, setOffers] = useState<string[]>(kept?.offers?.length === 3 ? kept.offers : im.offers);
  const [busy, setBusy] = useState(false); // her move is sent and nothing of the answer is on screen yet
  const [mine, setMine] = useState(true); // her turn: the offers, the things and the box are live
  const [redo, setRedo] = useState<"offer" | "pick" | null>(null);
  const [input, setInput] = useState("");
  const [how, setHow] = useState("");
  const [drawing, setDrawing] = useState<number | null>(null);
  const inFlight = useRef<{ t: number; n: number } | null>(null); // the newest picture being made, and for which moment
  // Owner's play, 2026-11-26: "After the new message are generated the scene it try to draw got push back end up nothing
  // is generated": a picture takes up to 85 s and she types sooner than that, so every picture was thrown away when it
  // arrived. A picture asked for is shown when it comes, unless a newer one is already up, she has walked to another
  // place, or the stretch is over.
  const asked = useRef(0), up = useRef(0), gone = useRef(false);
  const shot = useRef(""); // the shot of the picture on screen (api/picture X-Shot): the same shot is never paid for twice
  const [drawn, setDrawn] = useState(false); // a picture of hers is up: the things of the first picture are no longer there to tap
  const [spots, setSpots] = useState<{ id: string; left: number; top: number }[]>([]);
  const at = useRef<string | null>(kept?.at ?? im.roam?.[0] ?? null); // free play: the place she is in now
  const [place, setPlace] = useState<string | null>(kept?.at ?? im.roam?.[0] ?? null); // the same, for the head of the panel
  const token = useRef(0);
  const turns = useRef<Turn[]>(kept?.turns ?? []);
  // The running record of this stretch (lib/server/understand.ts, foldMemo), and what it was before the beat on screen,
  // so a rewrite folds from the record without the beat it replaces.
  const memo = useRef(kept?.memo ?? ""), memoWas = useRef("");
  const meant = useRef<Record<string, unknown> | null>(null); // how the reader read her last line (api/imagine), sent on with its picture
  const told = useRef(kept?.told ?? 0);
  const redone = useRef(0);
  const lost = useRef<string | null>(null); // her words that got no beat: tried again, they are not journalled twice
  const misses = useRef(0); // beats in a row that could not be written
  const voices = useRef<Voice[]>([]);
  const quiet = useRef(-1); // the beat whose reading she took over by tapping "Hear this": it reads no further on its own
  const [howSeen, setHowSeen] = useState(() => { try { return localStorage.getItem("lod.steerSeen") === "1"; } catch { return true; } });
  const mood = useRef("neutral");
  const before = useRef<Profile | null>(null); // her state before the beat on screen, so a rewrite replaces what it did
  const latest = useRef(profile);
  useEffect(() => { latest.current = profile; }, [profile]);
  const save = (p: Profile) => { latest.current = p; commit(p); };
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const used = profile.vars[book.id]?.pictures ?? 0;

  // Leaving (the scene moves on, or she opens another chapter) silences whatever this stretch was saying.
  useEffect(() => { gone.current = false; return () => { token.current++; gone.current = true; }; }, []);
  // Back where she was: the place she had walked to is shown again (its own still).
  useEffect(() => { const s = kept?.at && kept.at !== im.roam?.[0] ? book.places?.[kept.at]?.still : undefined; if (s) showStill(s); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The newest paragraph is the one in view.
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }, [shown, busy, drawing, howSeen]);
  // Where the tappable things are on screen right now (the picture is fitted to the screen and slowly zooms). A thing
  // that falls under the words is left out: it could not be seen or tapped there.
  useEffect(() => {
    if (!mine || drawn || !im.things?.length) return;
    const place = () => {
      const b = pictureBox(), floor = (panel.current?.getBoundingClientRect().top ?? window.innerHeight) - 16;
      setSpots(b ? im.things!.map((t) => ({ id: t.id, left: b.left + t.x * b.w, top: b.top + t.y * b.h })).filter((t) => t.top < floor && t.top > 40 && t.left > 30 && t.left < window.innerWidth - 60) : []);
    };
    const first = setTimeout(place, 0), every = setInterval(place, 600);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [mine, drawn, im.things, paras.length]);

  const finish = (taken?: string) => { token.current++; gone.current = true; stopVoices(); try { localStorage.removeItem(`${KEEP}${book.id}`); } catch { /* private mode */ } onDone(taken); };

  /** What the beat changes in the story (lib/state/profile.ts, applyBeat), and the ripple of each move it earned. */
  const applied = (b: StoryBeat, base: Profile, line: string): Profile => {
    for (const tag of b.moves) { const c = im.moves?.[tag]; if (c) ripple(c.ripple); }
    return applyBeat(base, book, scene, im, b, line, at.current, nameOf);
  };

  /** The picture service is down or out of money (22 and 23 Nov): the place she is in, as it stands, rather than nothing,
   *  and said plainly (visual-novel engines lessons, 2026-11-25). Its empty picture (plates/, seen through her eyes), else
   *  the place's own still. Not counted as one of her pictures, so she can ask again later. */
  const spare = async (t: number) => {
    const p = at.current ? book.places?.[at.current] : undefined;
    let shown = false;
    if (at.current) {
      try {
        const r = await fetch(`${CLIP_BASE}/${book.id}/plates/${at.current}.jpg`, { signal: AbortSignal.timeout(10_000) });
        if (r.ok && t === token.current && r.headers.get("Content-Type")?.startsWith("image/")) { showPicture(await r.blob()); shown = true; }
      } catch { /* the place's own still, below */ }
    }
    if (t !== token.current) return;
    if (!shown && p?.still) { showStill(p.still); shown = true; }
    softNote(shown ? "The picture service is not answering. Here is the place as it stands; ask again in a while." : "The picture would not come. The story carries on.", 7000);
  };

  const draw = async (i: number, list: Para[], line: string | null) => {
    // One picture for one moment. A picture still being made for the moment before is NOT let go when she moves on: it
    // is shown when it comes, and the new moment's own picture replaces it when that one comes.
    if (inFlight.current && inFlight.current.t === token.current) return;
    if ((latest.current.vars[book.id]?.pictures ?? 0) >= PICTURES) return softNote("That is every picture this part can hold. They are kept for you.");
    const t = token.current, n = ++asked.current, where = at.current;
    inFlight.current = { t, n };
    setDrawing(i);
    // The narrator's words nearest this paragraph say what is to be seen; a spoken line alone would draw a talking head.
    const seen = [...list.slice(0, i + 1)].reverse().find((x) => x.who === NARRATOR)?.text ?? list.find((x) => x.who === NARRATOR)?.text ?? list[i].text;
    try {
      // The whole moment goes with it, so the shot can be studied before it is drawn (owner, 2026-11-21): her act, the
      // beat as written (who said what), the stretch's record, and what stays done in the house. The picture now has a
      // second try when the first fails its check, so the wait may run to about 85 s.
      const marks = (latest.current.marks?.[book.id] ?? []).map((m) => m.what);
      const res = await fetch("/api/picture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene.id, at: at.current ?? undefined, line: line ?? undefined, beat: list.map(({ who, text }) => ({ who, text })), memo: memo.current || undefined, marks, lastShot: shot.current || undefined, meant: (line && meant.current) || undefined, text: `${line ? `She has just done this: ${line.replace(/\*/g, "")} ` : ""}${seen}` }), signal: AbortSignal.timeout(95_000) });
      if (res.status === 204) { if (t === token.current) softNote("The picture already shows this moment.", 4000); return; }
      if (res.status === 429) { const why = await res.json().catch(() => ({})); if (t === token.current) softNote(why.reason === "pictures" ? `Today's ${why.cap ?? 125} pictures are all drawn; more come tomorrow. The story carries on.` : "No more pictures today. The story carries on.", 7000); return; }
      if (res.status === 422) { if (t === token.current) softNote("The picture service will not draw this moment. The story carries on.", 7000); return; }
      if (!res.ok) { if (t === token.current) await spare(t); return; }
      const picture = await res.blob();
      if (gone.current || where !== at.current || n < up.current) return;
      up.current = n;
      shot.current = res.headers.get("X-Shot") ?? "";
      showPicture(picture);
      setDrawn(true);
      keepLine(book.id, scene.id, "(game)", `picture drawn for: ${(line ?? seen).slice(0, 160)}`);
      // who the picture found undressed (or dressed again) stays so for the next picture and the writer
      save(wearState(applyEffect(latest.current, book.id, { vars: { pictures: 1 } }), book.id, namesIn(res.headers.get("X-Undressed")), namesIn(res.headers.get("X-Dressed"))));
    } catch {
      if (t === token.current) await spare(t);
    } finally {
      if (inFlight.current?.n === n) { inFlight.current = null; setDrawing(null); }
    }
  };

  /** She does something (or, with `steer`, asks for the last beat again another way). The answer arrives a paragraph
   *  at a time while it is still being written; each is shown, sounded and spoken as it lands. */
  const act = async (line: string, steer?: string) => {
    if (busy || !mine) return;
    if (SEX_HARM.test(line)) { keepLine(book.id, scene.id, "(game)", `declined (sexual harm): ${line}`); setInput(line); return softNote(DECLINED, 7000); }
    const t = ++token.current;
    // The beat on screen, to put back if this one cannot be written.
    const was = { her, paras, shown, voices: voices.current, before: before.current, memoWas: memoWas.current };
    stopVoices();
    setBusy(true);
    setMine(false);
    setRedo(null);
    setInput("");
    setHow("");
    setParas([]);
    setShown(0);
    voices.current = [];
    // Her first move shows she knows how this works: the how-to card goes, and the story gets its room (robot, phone
    // sideways, 2026-12-02: with the talk kept below the buttons, the card left two lines for the story).
    if (!howSeen) { setHowSeen(true); try { localStorage.setItem("lod.steerSeen", "1"); } catch { /* private mode */ } }
    if (!steer) { setHer(line); if (lost.current !== line) logLine("You", line); lost.current = null; before.current = latest.current; memoWas.current = memo.current; } else redone.current++;
    const said = steer ? turns.current.filter((x) => x.role === "player").at(-1)?.text ?? "" : line;
    let pictured = false; // this beat's picture is already asked for

    // What has arrived so far, and a way for the telling to wait for more.
    const got: Para[] = [];
    let whole: StoryBeat | null = null, over = false, wake: (() => void) | null = null;
    const minds: NonNullable<Line["mind"]>[] = []; // the record and her portrait, when the beat brings them
    const more = () => { wake?.(); wake = null; };
    const next = async (i: number) => { while (got.length <= i && !over) await new Promise<void>((r) => (wake = r)); return got[i] ?? null; };
    // A paragraph's voice, asked for once, as it is made (its first sentence plays while the rest is still coming).
    const ask = (i: number) => { voices.current[i] ??= fetchVoice(got[i].text, got[i].who, undefined, undefined, true); };

    const telling = (async () => {
      for (let i = 0; ; i++) {
        const pg = await next(i);
        if (!pg || t !== token.current) return;
        setBusy(false);
        setShown(i + 1);
        if (pg.sfx) playSfx(pg.sfx);
        logLine(pg.who === NARRATOR ? "Narrator" : nameOf(pg.who), pg.text, { character: pg.who });
        // The words are up at once. Their voice plays if it arrives while she is still reading them; a slow voice never
        // holds the next paragraph back (it stays on the paragraph's speaker button).
        const began = now();
        // This paragraph's voice, and the next one's while this one is read: asked for all at once, eight pieces were
        // made together and the first sound took 10 s where one paragraph alone takes about 5 (measured 2026-11-22).
        ask(i);
        if (got[i + 1]) ask(i + 1);
        const voice = quiet.current === t ? undefined : await Promise.race([voices.current[i], sleep(Math.max(readingMs(pg.text), VOICE_WAIT_MS)).then(() => undefined)]);
        if (t !== token.current) return;
        if (voice) await playVoice(Promise.resolve(voice), pg.text).ended;
        else { const left = readingMs(pg.text) - (now() - began); if (left > 0) await sleep(left); }
        await sleep(250);
      }
    })();

    try {
      meant.current = null;
      const res = await fetch("/api/imagine", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: scene.id, ...stretchSent(turns.current, told.current), playerLine: line, steer, memo: (steer ? memoWas.current : memo.current) || undefined, at: at.current ?? undefined, profile: lean(steer ? before.current ?? latest.current : latest.current) }), signal: AbortSignal.timeout(55_000) });
      if (res.status === 429) { softNote("The house has told enough stories for today. The written story carries on."); return finish(); }
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = "";
      const take = (l: Line) => {
        if (l.head) {
          mood.current = l.head.mood; setSound(l.head);
          // She walked somewhere: the picture is that place, and the things of the first picture are no longer there.
          if (l.head.place && l.head.still) { at.current = l.head.place; setPlace(l.head.place); showStill(l.head.still); setDrawn(true); if (l.head.name) logLine("", `(${l.head.name})`); }
        }
        if (l.p) { got.push(l.p); if (got.length === 1) ask(0); setParas([...got]); more(); }
        if (l.mind) minds.push(l.mind);
        if (l.meant) meant.current = l.meant;
        if (l.beat) whole = l.beat;
        if (l.error && !got.length) throw new Error(l.error);
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (t !== token.current) return;
        buf += dec.decode(value ?? new Uint8Array(), { stream: !done });
        for (let nl = buf.indexOf("\n"); nl >= 0; nl = buf.indexOf("\n")) { const l = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1); if (l) take(JSON.parse(l) as Line); }
        if (done) break;
      }
      // An answer cut off before any paragraph (a dropped connection) is a failed beat, not a silent one: without this
      // she was left on "the house is deciding" with nothing to press but Walk on (audit, 2026-11-25).
      if (!got.length && !whole) throw new Error("empty");
    } catch {
      if (t !== token.current) return;
      if (!got.length) {
        // No beat could be had (2026-11-22: the gateway was down, every writer answered 502, and one failed beat
        // ended her whole part: "this error totally make open imagination impossible"). Her part stays open: the beat
        // before is back on screen, her words are back in the box to try again, and Walk on is always there.
        over = true; more();
        keepLine(book.id, scene.id, "(game)", `no beat could be written for: ${steer ? `(rewrite) ${steer}` : line}`);
        if (steer) redone.current--; else { lost.current = line; setInput(line); }
        setHer(was.her); setParas(was.paras); setShown(was.shown);
        voices.current = was.voices; before.current = was.before; memoWas.current = was.memoWas;
        setBusy(false); setMine(true);
        softNote(++misses.current < 2 ? "The story lost its thread just now. Your words are kept: try again." : "The house is not answering just now. Try again in a while, or tap Walk on and the written story carries you.", 9000);
        return;
      }
    }
    if (t !== token.current) return;
    // The checked beat: anything the first sight of a paragraph missed is put right, and what it changes is applied.
    // A beat cut off part-way stands as what reached her.
    const b: StoryBeat = whole ?? { paragraphs: got.map(({ who, text }) => ({ who, text })), mood: mood.current, mark: null, moves: [], ambience: null, music: null, sfx: [], offers: [] };
    for (let i = got.length; i < b.paragraphs.length; i++) got.push(b.paragraphs[i]);
    setParas([...got]);
    over = true;
    more();
    misses.current = 0;
    const text = got.map((pg) => (pg.who === NARRATOR ? pg.text : `${nameOf(pg.who)}: ${pg.text}`)).join("\n");
    if (steer) turns.current = [...turns.current.slice(0, -1), { role: "story", text }];
    else { turns.current = [...turns.current, { role: "player", text: line }, { role: "story", text }]; told.current++; }
    // A rewrite starts again from her state before the beat it replaces (keeping the pictures drawn since).
    const base = steer && before.current ? applyEffect(before.current, book.id, { vars: { pictures: (latest.current.vars[book.id]?.pictures ?? 0) - (before.current.vars[book.id]?.pictures ?? 0) } }) : latest.current;
    // What the beat brought besides: the stretch's record, and her portrait (kept with her, in every book).
    const mind = minds.at(-1);
    if (mind?.memo) memo.current = mind.memo;
    // Does the moment call for a new picture: the writer's word (StoryBeat.seen; a lasting mark always does), or, when
    // it could not say, an act she wrote in *asterisks*.
    const calls = !!b.mark || (b.seen ?? said.includes("*"));
    keepLine(book.id, scene.id, "(game)", `beat ${told.current}${steer ? ` rewritten (${steer})` : ""}${at.current ? ` in ${at.current}` : ""}: ${whole ? "" : "cut off before its end; "}new picture ${calls ? "called for" : "not called for"}${b.mark ? `; lasting change: ${b.mark.what}` : ""}${b.moves.length ? `; story moves: ${b.moves.join(", ")}` : ""}${mind?.memo ? `; understood so far: ${mind.memo}` : ""}`);
    const played = applied(b, base, said);
    save(mind?.portrait ? { ...played, playerModel: mind.portrait } : played);
    // Her own play reached one of the story's fixed moments (an arrival): the film of that moment follows.
    const arrived = b.moves.map((tag) => im.moves?.[tag]).find((c) => c && (c.takes || c.ends));
    // A new picture only when the moment calls for one (owner, 2026-11-22: "no need if the context of speech from user
    // is minimal but if it calls for a sccene change or a action you can call for a new scene image"). The writer says
    // whether what she did is an action or a change to be seen (StoryBeat.seen; a lasting mark always is); when it
    // could not say, an act she wrote in *asterisks* counts. Talk alone keeps the picture; walking to another room
    // shows that room's own picture; an arrival is about to be filmed. In the game's own film look, unasked.
    const shows = got.findIndex((pg) => pg.who === NARRATOR);
    const last = !im.open && told.current >= im.maxBeats; // the stretch ends on this beat: the story's own film is next
    if (calls && !arrived && !last && !pictured && shows >= 0) { pictured = true; void draw(shows, got, said); }
    await telling;
    if (t !== token.current) return;
    if (arrived || last) { await sleep(1600); if (t === token.current) finish(arrived?.takes); return; }
    setOffers(b.offers.length === 3 ? b.offers : im.offers);
    setMine(true);
    try { localStorage.setItem(`${KEEP}${book.id}`, JSON.stringify({ scene: scene.id, paras: got, her: said, offers: b.offers, turns: turns.current.slice(-12), told: told.current, memo: memo.current, at: at.current } satisfies Kept)); } catch { /* private mode or full */ }
    if (redone.current < REDOS) { setRedo("offer"); setTimeout(() => { if (t === token.current) setRedo((r) => (r === "offer" ? null : r)); }, REDO_MS); }
  };

  const speak = (i: number) => {
    const pg = paras[i];
    if (!pg) return;
    quiet.current = token.current; // her own choice of what to hear: the beat stops reading itself aloud over it
    stopVoices();
    void playVoice((voices.current[i] ?? Promise.resolve(null)).then((v) => v ?? fetchVoice(pg.text, pg.who)), pg.text);
  };

  return (
    <section className="talk imagine" ref={panel}>
      {mine && !busy && !drawn && spots.map((s) => {
        const thing = im.things!.find((x) => x.id === s.id)!;
        return <button key={s.id} className="thing" style={{ left: s.left, top: s.top }} onClick={() => void act(thing.line)}><i aria-hidden="true" /><span>{thing.label}</span></button>;
      })}
      {!howSeen && (
        <div className="steer-how" role="note">
          <p><strong>This part is yours.</strong> Type or tap what you do, and the story writes what happens next. It moves on by itself when you reach what comes next in the story, or walk away, or tap <em>Walk on</em>.</p>
          <button className="ghost" onClick={() => { setHowSeen(true); try { localStorage.setItem("lod.steerSeen", "1"); } catch { /* private mode */ } }}>Got it</button>
        </div>
      )}
      <p className="steer-head" aria-label={im.open ? `Your part of the story${place ? `, in ${book.places?.[place]?.name ?? place}` : ""}: as long as you like` : `Your part of the story: turn ${Math.min(told.current + 1, im.maxBeats)} of ${im.maxBeats}`}>
        <span>Your turn</span>
        {im.open
          ? <span className="steer-count" aria-hidden="true">{place ? book.places?.[place]?.name ?? "" : ""}</span>
          : im.maxBeats <= 10
          ? <span className="steer-dots" aria-hidden="true">{Array.from({ length: im.maxBeats }, (_, k) => <i key={k} className={k < told.current ? "on" : ""} />)}</span>
          : <span className="steer-count" aria-hidden="true">{im.roam?.length ? "go anywhere" : ""}</span>}
        <button className="walk-on" onClick={() => finish()}>Walk on ›</button>
      </p>
      <div className="transcript beat" ref={box}>
        {!her && <p className="aside">{im.prompt}</p>}
        {her && <p className="player"><span className="who">You</span>{her}</p>}
        {paras.slice(0, shown).map((pg, i) => (
          <p key={i} className={pg.who === NARRATOR ? "told" : "character"}>
            {pg.who !== NARRATOR && <span className="who">{nameOf(pg.who)}</span>}
            {pg.text}
            <span className="beat-tools">
              <button title="Hear this again" onClick={() => speak(i)}>
                <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                <span>Hear again</span>
              </button>
              <button title={used >= PICTURES ? "Every picture is drawn" : "Draw a picture of this moment"} disabled={drawing !== null || used >= PICTURES} className={drawing === i ? "on" : ""} onClick={() => void draw(i, paras, her)}>
                <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6 16l4-4 3 3 2-2 3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                <span>{drawing === i ? "Drawing…" : "Draw this"}</span>
              </button>
            </span>
          </p>
        ))}
        {busy && <p className="typing" aria-live="polite">The house is deciding what happens<span className="dots" aria-hidden="true"><i /><i /><i /></span><WaitThread wait={20} /></p>}
        {drawing !== null && <p className="typing drawing" aria-live="polite">Ink is finding the paper<span className="dots" aria-hidden="true"><i /><i /><i /></span><WaitThread wait={50} /></p>}
      </div>
      {mine && !busy && redo === "offer" && <button className="ghost redo" onClick={() => setRedo("pick")}>Not like that</button>}
      {mine && !busy && redo === "pick" && (
        <form className="redo-pick" onSubmit={(e) => { e.preventDefault(); if (how.trim()) void act("", how.trim()); }}>
          {STEERS.map(([label, steer]) => <button type="button" key={label} onClick={() => void act("", steer)}>{label}</button>)}
          <input value={how} onChange={(e) => setHow(e.target.value)} placeholder="or say how…" maxLength={100} autoComplete="off" />
          <button type="button" className="ghost" onClick={() => setRedo(null)}>Keep it</button>
        </form>
      )}
      {mine && !busy && redo !== "pick" && (
        <ul className="offers" aria-label="Things you might do">
          {offers.map((o) => <li key={o}><button onClick={() => void act(o)}>{o}</button></li>)}
        </ul>
      )}
      {mine && !busy && redo !== "pick" && (
        <form className="say" onSubmit={(e) => { e.preventDefault(); if (input.trim()) void act(input.trim()); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Do or say anything…" enterKeyHint="send" autoComplete="off" autoCapitalize="sentences" maxLength={300} />
          <button type="submit" disabled={!input.trim()}>Do it</button>
        </form>
      )}
    </section>
  );
}
