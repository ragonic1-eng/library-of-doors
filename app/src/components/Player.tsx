"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Beat, Book, Choice, DialogueReply, Fx, Gesture, Profile, Scene } from "@/lib/story/types";
import { lean, namesIn, wearState, adjustRelation, applyConsequence, applyEffect, eraseProfile, flagOn, loadProfile, markVisited, meets, newProfile, bookOpenFor, refile, developerOn, remember, restartBook, resumeAt, route, saveProfile, visitedIn, withPlace, witness } from "@/lib/state/profile";
import { lineFile, lineId } from "@/lib/story/lines";
import { eraseLines, keepSaid, loadBacklog, loadHeard, saveBacklog, saveHeard, type Said } from "@/lib/state/backlog";
import { threadsOf } from "@/lib/story/threads";
import { getCharacter } from "@/lib/story/load";
import VERSIONS from "@/content/media-versions.json";
import { watchPlayback } from "@/lib/story/audio";
import { PcmFeed, playFeed } from "@/lib/story/pcmFeed";
import { levelVoice, routed, setVoiceVolume, unroute } from "@/lib/story/level";
import Ambience from "@/components/Ambience";
import ReactLoop from "@/components/ReactLoop";
import RotatePrompt from "@/components/RotatePrompt";
import DevMenu from "@/components/DevMenu";
import Reading from "@/components/Reading";
import Imagine, { KEEP as STRETCH_KEPT, PICTURES } from "@/components/Imagine";
import { CrisisPad, DuelPad, FindPad, HoldPad, SwipePad, TapPad, TimeBar, TracePad, useClock } from "@/components/Gestures";
import { buzz, canVibrate } from "@/lib/story/haptics";
import { keepLine } from "@/lib/state/playlog";
import WaitThread from "@/components/WaitThread";
import { DECLINED, SEX_HARM } from "@/lib/story/limits";
import { audioUrl, cachedUrl, inMemory, keepStorage, savedVoice, saveBook, saveFiles, saveVoices, scenesAhead, warm } from "@/lib/story/preload";
import { THEME_URL } from "@/components/TitleControls";

// film: narrated beats are playing. talk: a live conversation. choose: a pure decision. end: part over.
type Phase = "film" | "imagine" | "talk" | "choose" | "end";

interface Turn {
  role: "player" | "character" | "narration";
  text: string;
  who?: string; // on-screen speaker name when a character is several people (the Three)
}

interface Layer {
  url: string; // what plays: the in-memory copy when it has arrived, else the remote file
  src: string; // the remote file, which names the picture
  key: string;
  still: boolean;
  shot?: string; // the still's id (Matthew's feathers are keyed by it)
  poster?: string; // a clip's first frame, shown at once while the video loads
  drawn?: boolean; // made for her just now from what she imagined: it arrives as ink bleeding into paper
  cold: boolean; // nothing of it is in memory yet (no picture, no poster): the story waits a moment for it, with a soft ring
}

/** What the loading page counts, in her words. */
type LoadKind = "pictures" | "clips" | "voices" | "music";
const LOAD_KINDS: LoadKind[] = ["pictures", "clips", "voices", "music"];
type Tally = Record<LoadKind, number>;
const zeroTally = (): Tally => ({ pictures: 0, clips: 0, voices: 0, music: 0 });
const kindOf = (url: string): LoadKind => (/\.mp4(\?|$)/.test(url) ? "clips" : /\/audio\/lines\//.test(url) ? "voices" : /\/audio\/(music|ambience)\//.test(url) ? "music" : "pictures");

/** Where a point of a still (0..1 of its width and height) sits on the stage: stills fill it like object-fit: cover,
 *  object-position center 40%, inside the hand-held frame that overhangs the screen by 2.5% on every side. */
function featherSpot(fx: number, fy: number, w: number, h: number) {
  const W = w * 1.05, H = h * 1.05, iw = 1376, ih = 768, k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
  return { left: (W - dw) * 0.5 + fx * dw, top: (H - dh) * 0.4 + fy * dh };
}

interface Segment {
  speaker?: string; // label as written by the model, e.g. MAIDEN
  name?: string; // on-screen name, e.g. The Maiden
  text: string;
}

type MenuView = "main" | "journal" | "lines" | "chapters" | "settings" | "sync" | "confirm" | "dev";
/** A question before something that cannot be undone (start over, restart a chapter, go back to one). */
interface Confirm { title: string; text: string; yes: string; onYes: () => void }

// Clips are served from Vercel Blob in production and from /public locally.
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");
/** A media file's URL with its content fingerprint (media-versions.json), so a regenerated file is never served stale from a cache. */
const media = (path: string) => {
  const v = (VERSIONS as Record<string, string>)[path];
  return `${CLIP_BASE}/${path}${v ? `?v=${v}` : ""}`;
};
const MUSIC_VOLUME = 0.38; // bed level (15% softer by the owner's request, 2026-10-23)
const DUCK_VOLUME = 0.12; // bed level while someone speaks: 18 LU under the voice (sound audit, 2026-11-03; tools/audit_sound.py)
const FADE_MS = 2500;
const CARD_MS = 2600; // a silent time/place card
const CREDIT_MS = 4600; // a closing credit lingers longer
const LOAD_WAIT_MS = 240_000; // the loading page holds the story back this long at most (a whole chapter on a slow connection); then it says so and offers to start
const LOAD_SLOW_MS = 20_000; // after this the loading page says Lucienne is still gathering, so a long wait never looks stuck
const PIC_WAIT_MS = 8000; // longest a narrated line waits for a picture that is not on the phone yet (a soft ring shows meanwhile)
const BEAT_GAP_MS = 250; // breath between narrated lines
const HOLD_MS = 2000; // longest a clip keeps playing after its line before the next picture cuts in
const NPC_TEXT_WAIT_MS = 6000; // longest a character's line waits for its voice before it is shown anyway
const CHOICE_MS = 2600; // the "Your choice" moment
const SFX_VOLUME = 0.6; // one-shot sound effects (levelled to about -20 dBFS when made)
const AMB_VOLUME = 0.55; // looping ambience bed (made at about -26 dBFS, so it sits under the music)
const AMB_DUCK = 0.25; // ambience while someone speaks
const LINES_VERSION = "3"; // raise when narration files are re-made under the same names (3: the characters' own lines in their voice-sheet voices, 2026-11-18)
const CURTAIN_MS = 700; // dip to black between scenes; the music starts to cross-fade with it
const RETRY_TAIL = 3; // lines of a scene's lead-in played again after a dead end (owner's rule: back a few scenes, not twelve lines again)
const RECAP_MS = 7000; // the "Previously" card when she comes back
const TITLE_HOLD_MS = 2600; // through a door: the book's title over its first frame, at least this long
const HOLD_SKIP_MS = 900; // holding Skip this long skips the whole narrated stretch
const LETTER_AFTER_MS = 2 * 86_400_000; // days away before a letter waits for her
const GESTURE_GRACE_MS = 6000; // a timed hold, tap or swipe she has not touched yet starts its clock after this long
/** Words written as an action (*I lay my palm against the glass*) are shown in italics, without the asterisks. */
function acted(text: string) {
  const parts = text.split(/\*([^*]+)\*/);
  return parts.length < 3 ? text : parts.map((s, i) => (i % 2 ? <em key={i}>{s}</em> : s));
}
const OPTION_GUARD_MS = 400; // taps on freshly shown Ideas are ignored (no accidental double-tap choices)
const pref = (k: string, d: string) => { try { return localStorage.getItem(`lod.${k}`) ?? d; } catch { return d; } };
const setPref = (k: string, v: string) => { try { localStorage.setItem(`lod.${k}`, v); } catch { /* private mode */ } };

// Levels go through the Web Audio mixer where there is one: iPhone Safari ignores an element's `volume`, so music
// that should be quiet, ducked or switched off played at full level there (bug audit, 2026-10-28).
const gains = new WeakMap<HTMLMediaElement, GainNode>();
const fades = new WeakMap<HTMLMediaElement, number>();
/** A new audio element for a remote file, allowed into the mixer (the media store sends CORS headers). */
function remoteAudio(url?: string): HTMLAudioElement {
  const a = new Audio();
  a.crossOrigin = "anonymous";
  if (url) a.src = url;
  return a;
}
const blobs = new WeakMap<HTMLMediaElement, string>();
/** Give a bed (music, ambience) its source: the phone's saved copy when it has one, else the file itself, streamed. */
async function fromPhone(a: HTMLMediaElement, url: string) {
  try {
    const b = await audioUrl(url);
    blobs.set(a, b);
    a.src = b;
  } catch { a.src = url; }
}
function releaseAudio(a: HTMLMediaElement) {
  unroute(a);
  a.src = "";
  const b = blobs.get(a);
  if (b) { URL.revokeObjectURL(b); blobs.delete(a); }
}
/** Route an element through its own gain in the mixer (once). Without the CORS flag the mixer would hear silence. */
function attach(ctx: AudioContext | null, a: HTMLMediaElement) {
  if (!ctx || gains.has(a) || a.crossOrigin !== "anonymous") return;
  try {
    const g = ctx.createGain();
    g.gain.value = a.volume;
    const source = ctx.createMediaElementSource(a);
    source.connect(g).connect(ctx.destination);
    a.volume = 1;
    gains.set(a, g);
    routed.set(a, [source, g]);
  } catch { /* already routed, or no Web Audio: its own volume is used */ }
}
const levelOf = (a: HTMLMediaElement) => gains.get(a)?.gain.value ?? a.volume;
function setLevel(a: HTMLMediaElement, v: number) {
  const g = gains.get(a);
  if (g) g.gain.value = v; else a.volume = Math.min(1, Math.max(0, v));
}
/** Fade an element's level to a target over ms; resolves when done. A newer fade on the same element takes over at
 *  once, so an old fade-up can never leave the music loud under the next line. */
/** The track that plays while a clock runs on her (audio/music/danger.mp3 in each book that has such a game). */
const DANGER = "danger";
/** A scene with something she must do against the clock: a timed game, a duel, or a talk against the clock. */
const racing = (sc: Scene) => !!sc.conversation?.timeout || [...sc.beats, ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])].some((b) => b.gesture && (b.gesture.kind === "duel" || (b.gesture.within && b.gesture.fail)));

function fadeTo(a: HTMLMediaElement, target: number, ms = FADE_MS): Promise<void> {
  const id = (fades.get(a) ?? 0) + 1;
  fades.set(a, id);
  return new Promise((resolve) => {
    const start = levelOf(a), t0 = performance.now();
    const step = () => {
      if (fades.get(a) !== id) return resolve();
      const k = Math.min(1, (performance.now() - t0) / ms);
      setLevel(a, start + (target - start) * k);
      // A timer, not animation frames: frames stop in a hidden page and slow down on a phone saving power, and a fade
      // that never ends never stops its sound (2026-11-18: a scene's bed played on under every later scene).
      if (k < 1) setTimeout(step, 33); else resolve();
    };
    step();
  });
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Like sleep, but time spent paused does not count (cards and "Your choice" never run out under the menu). */
const pausableSleep = async (ms: number, paused: () => boolean) => {
  for (let left = ms; left > 0;) { await sleep(100); if (!paused()) left -= 100; }
};
/** How long a line takes to read when its audio is missing. */
// A comfortable reading pace, about two and a half words a second with a breath at the end: the least time any line
// stays on screen, whatever its voice does (owner, 2026-11-05: lines went by before they could be read).
const readingMs = (text: string) => Math.max(2600, text.split(/\s+/).length * 420 + 1000);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A voice that arrived inside a dialogue reply (base64 mp3, or WAV from the backup voice) as a playable blob. */
const b64Bytes = (b64: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};
const b64Blob = (b64: string) => {
  const bytes = b64Bytes(b64);
  return new Blob([bytes], { type: bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 ? "audio/wav" : "audio/mpeg" }); // "RIFF"
};
const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
const SLOW_MS = 7000; // after this, the typing bubble reassures her that the reply is still coming
const titleCase = (s: string) => `The ${cap(s.toLowerCase())}`;

/** "MAIDEN: Hello. CRONE: Hush." -> one segment per speaker. Plain lines stay one segment. */
function splitSpeakers(text: string, names?: Record<string, string>): Segment[] {
  const parts = text.split(/\b([A-Z]{3,}):\s*/);
  if (parts.length < 3) return [{ text }];
  const out: Segment[] = [];
  if (parts[0].trim()) out.push({ text: parts[0].trim() });
  for (let i = 1; i < parts.length; i += 2) {
    const line = (parts[i + 1] ?? "").trim();
    if (line) out.push({ speaker: parts[i], name: names?.[parts[i]] ?? titleCase(parts[i]), text: line });
  }
  return out;
}

/** Screen facts the layout depends on: true-phone portrait gets a rotate prompt; touch devices get no autofocus. */
function useViewport() {
  const [v, setV] = useState({ w: 1920, h: 1080, touch: false });
  useEffect(() => {
    const read = () => setV({ w: window.innerWidth, h: window.innerHeight, touch: matchMedia("(pointer: coarse)").matches });
    read();
    window.addEventListener("resize", read);
    window.addEventListener("orientationchange", read);
    return () => {
      window.removeEventListener("resize", read);
      window.removeEventListener("orientationchange", read);
    };
  }, []);
  const aspect = v.w / Math.max(1, v.h);
  // Phones held upright are narrower than 0.8. The Fold's inner screen (about 0.9 upright) plays fine, letterboxed.
  return { ...v, aspect, phonePortrait: aspect < 0.8 };
}

/** Fullscreen state, kept in sync with the browser (the back gesture can leave fullscreen too). */
function useFullscreen() {
  const [on, setOn] = useState(false);
  const [can, setCan] = useState(false);
  useEffect(() => {
    setCan(!!document.fullscreenEnabled);
    const read = () => setOn(!!document.fullscreenElement);
    read();
    document.addEventListener("fullscreenchange", read);
    return () => document.removeEventListener("fullscreenchange", read);
  }, []);
  return { on, can };
}

/** One tap unlocks sound, goes fullscreen and locks landscape where the browser allows it (Android Chrome does). */
async function enterImmersive() {
  try {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
    if (!document.fullscreenElement) await (el.requestFullscreen?.({ navigationUI: "hide" }) ?? el.webkitRequestFullscreen?.());
  } catch { /* fullscreen refused: play inline */ }
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> };
    await o.lock?.("landscape");
  } catch { /* orientation lock unsupported outside fullscreen or on desktop */ }
}

async function leaveFullscreen() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* already out */ }
}

/** A friendly sentence for a failed request. */
/** Calls `go` once, after the first paint: the page opened by itself because she came through a door. */
function AutoBegin({ go }: { go: () => void }) {
  const done = useRef(false);
  useEffect(() => { if (!done.current) { done.current = true; go(); } }, [go]);
  return null;
}

function describeFailure(kind: "offline" | "server" | "timeout"): string {
  if (kind === "offline") return "No internet connection. Check your signal, then tap Retry.";
  if (kind === "timeout") return "The reply is taking too long (the connection may be weak). Tap Retry.";
  return "The storyteller could not answer just now (server error). Tap Retry.";
}

/** Can the game's server actually be reached? Plane wifi can say "connected" and carry nothing (owner, 2026-11-09). */
async function reachable(ms = 4000): Promise<boolean> {
  try {
    const res = await fetch(`/api/version?ping=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(ms) });
    return res.ok && typeof ((await res.json()) as { id?: unknown }).id === "string";
  } catch {
    return false;
  }
}

export default function Player({ book, next: nextBook, before }: { book: Book; next?: { id: string; title: string; part: string }; before?: { id: string; title: string; part: string; ends: string[] } }) {
  const router = useRouter();
  const vp = useViewport();
  const fs = useFullscreen();
  const [started, setStarted] = useState(false);
  // The loading page before the story starts: the whole chapter ahead of her, counted by kind, and whether it is slow.
  const [loading, setLoading] = useState<{ done: Tally; all: Tally; slow: boolean; limit: boolean } | null>(null);
  const gateOpened = useRef(false);
  const [savedBook, setSavedBook] = useState<{ done: number; all: number; missing?: number; mute?: number } | null>(null); // the whole book saved on the phone (missing: files not saved yet; mute: opening lines whose voice is not saved yet)
  const [talkFailed, setTalkFailed] = useState(false); // a reply could not be had (no connection): the talk offers the story's choices
  const [picked, setPicked] = useState(false); // an offline answer was tapped: her line shows, then the story answers
  const savingBook = useRef(false);
  const chaptersFetched = useRef(new Set<string>()); // chapters already asked for ahead of time
  // A picture not on the phone yet: a soft ring while it arrives, never a black frame.
  const [waitingPic, setWaitingPic] = useState<string | null>(null);
  const picReady = useRef<{ keys: Set<string>; waiters: Map<string, (() => void)[]> }>({ keys: new Set(), waiters: new Map() });
  // Quiet notices about things that did not arrive (a voice, a picture): said once, softly, and the story carries on.
  const [note, setNote] = useState<string | null>(null);
  const [noteShow, setNoteShow] = useState({ n: 0, ms: 5000 });
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const softNote = (text: string, ms = 5000) => {
    setNote(text);
    // Shown for as long as asked, and shown again when the same words come twice (audit, 2026-11-25: every note faded
    // at 5 s whatever its time, and a repeated one stayed invisible).
    setNoteShow((o) => ({ n: o.n + 1, ms }));
    keepLine(book.id, sceneId, "(game)", `note on screen: ${text}`);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), ms);
  };
  // She may carry on with the phone upright (letterboxed) instead of turning it.
  const [upright, setUpright] = useState(false);
  const [confirmBox, setConfirmBox] = useState<Confirm | null>(null);
  const [gateConfirm, setGateConfirm] = useState(false); // "Start from the beginning" on the start screen asks first
  // She came through a door in the library on one continuous touch (Library.tsx): no second gate, the book opens
  // itself, and its title lands over the first frame while the pages come in. The flag is read once and cleared.
  const [entered, setEntered] = useState(false);
  const enteredAt = useRef(0);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (sessionStorage.getItem("lod.enter") === book.id) { sessionStorage.removeItem("lod.enter"); enteredAt.current = Date.now(); setEntered(true); }
      } catch { /* private mode */ }
    }, 0);
    return () => clearTimeout(t);
  }, [book.id]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sceneId, setSceneId] = useState(book.start);
  const [phase, setPhase] = useState<Phase>("film");
  const [history, setHistory] = useState<Turn[]>([]);
  const [inner, setInner] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  // What is on screen: picture layers (the outgoing one stays under the new one until it is ready),
  // a time/place card, and the narrator's subtitle, which exists only while its line is being spoken.
  const [layers, setLayers] = useState<Layer[]>([]);
  const [missing, setMissing] = useState<string | null>(null);
  const [card, setCard] = useState<{ text: string; credit?: string } | null>(null);
  const [subtitle, setSubtitle] = useState<{ text: string; hook: boolean; who?: string } | null>(null);
  const [beatFx, setBeatFx] = useState<Fx | undefined>(undefined);
  const [beatAmb, setBeatAmb] = useState<string | undefined>(undefined);
  const [beatMusic, setBeatMusic] = useState<string | undefined>(undefined); // a written beat names its own music (an imagined stretch); the scene's returns with the next scene
  // A game against the clock plays the danger track while its clock can run (owner, 2026-11-18: "make more epic music
  // or fast pace music to trigger anxiety for player... all scene that require player fast reaction").
  const [danger, setDanger] = useState(false);
  const calmTrack = useRef<string | null>(null); // the bed to go back to when the danger is over
  // The moment a decision is made, shown plainly so she always knows what she chose.
  const [chosen, setChosen] = useState<string | null>(null);
  const [curtain, setCurtain] = useState(false); // black between scenes
  // "Previously..." when she comes back to a saved story.
  const [recap, setRecap] = useState<string[] | null>(null);
  // Diegetic feedback when a consequence fires ("Somewhere above, a man begins to weep.")
  const [ripple, setRipple] = useState<string | null>(null);
  // Three ways she might answer the line just spoken, written by the model from that line (owner, 2026-11-05: "I don't
  // know how the reply can be more interesting or open a new branch"). Shown under the reply; free text stays.
  const [offers, setOffers] = useState<string[]>([]);
  // The talk has to end and her words did not plainly choose how (lib/story/ending.ts): the scene's own choices are
  // shown for her to tap, so nothing is ever recorded that she did not say or pick (owner, 2026-11-15).
  const [asked, setAsked] = useState(false);
  // Replies written ahead for the offers on screen, keyed by offer; dropped as soon as she says anything.
  const prewritten = useRef<{ token: number; size: number; map: Map<string, Promise<Ask>> } | null>(null);
  // Reaction loops: while talking, the speaking character's loop for their current mood plays over the scene.
  const [mood, setMood] = useState("neutral");
  const [reactMissing, setReactMissing] = useState<Record<string, boolean>>({});
  // True while a character's voice is audible: their "talking" loop plays instead of the listening mood.
  const [talking, setTalking] = useState(false);
  // The clip that has played out and is holding its last frame (it keeps a slow push-in so it never looks frozen).
  const [held, setHeld] = useState<string | null>(null);
  // Connection problems are said plainly, with a way to try again.
  const [netError, setNetError] = useState<string | null>(null);
  const retryRef = useRef<(() => void) | null>(null);
  const [offline, setOffline] = useState(false);
  // The pause menu.
  const [menu, setMenu] = useState<MenuView | null>(null);
  // Comfort settings, remembered on this phone.
  const [textScale, setTextScale] = useState(1);
  const [musicOn, setMusicOn] = useState(true);
  const musicOnRef = useRef(true);
  const [sfxOn, setSfxOn] = useState(true);
  const sfxOnRef = useRef(true);
  // Player volume levels (0 to 1), set in the audio panel: voices (narrator and characters), music, effects and ambience.
  const [vol, setVol] = useState({ voice: 1, music: 1, sfx: 1 });
  const volRef = useRef({ voice: 1, music: 1, sfx: 1 });
  const [audioPanel, setAudioPanel] = useState(false);
  const sfxPlaying = useRef(new Set<HTMLAudioElement>()); // one-shot sound effects still sounding
  const ambRef = useRef<{ a: HTMLAudioElement | null; id: string | null }>({ a: null, id: null }); // the looping ambience bed
  // Everything said (narrator and characters), to reread and hear again in the menu. Kept on the phone for each book,
  // so a reload loses nothing (visual-novel engines lessons, 2026-11-25; lib/state/backlog.ts). `voice`: "file" for a
  // recorded narrator line, or the character whose made voice it was.
  const backlog = useRef<Said[]>([]);
  useEffect(() => { backlog.current = loadBacklog(book.id); }, [book.id]);
  const logLine = (who: string, text: string, voice?: Said["voice"] | "file") => {
    const b = keepSaid(backlog.current, { who, text, ...(voice === "file" ? { file: true } : voice ? { voice } : {}) });
    if (b === backlog.current) return;
    backlog.current = b;
    saveBacklog(book.id, b);
    keepLine(book.id, sceneId, who, text); // kept for the owner to read afterwards (lib/state/playlog.ts)
  };
  // The narrator lines she has heard in this book (by line id): a held Skip passes those and stops at the first she has
  // not heard (Ren'Py's "skip seen text"). Held again there, it passes new lines too, to the end of that stretch.
  const heard = useRef<Set<string>>(new Set());
  const skipNew = useRef(false);
  const hear = (text: string) => {
    const id = lineId(text);
    if (heard.current.has(id)) return;
    heard.current.add(id);
    saveHeard(book.id, heard.current);
  };
  // Recent lines: one line heard again, alone (the story is paused while the menu is open); tapped again, it stops.
  const replay = useRef<{ a: HTMLAudioElement; url?: string } | null>(null);
  const replaySeq = useRef(0);
  const [hearing, setHearing] = useState<number | null>(null);
  const linesRef = useRef<HTMLUListElement>(null);
  const stopReplay = () => {
    replaySeq.current++;
    const r = replay.current;
    replay.current = null;
    setHearing(null);
    if (!r) return;
    r.a.onended = r.a.onerror = null;
    r.a.pause();
    unroute(r.a);
    if (r.url) URL.revokeObjectURL(r.url);
  };
  // Skip: tap for one line, hold for the whole stretch.
  const skipAllRef = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressing = useRef(false);
  const holdFired = useRef(false);
  const [holding, setHolding] = useState(false);
  // Playback drawer: her own pause (no menu over the picture), a faster pace, and Skip.
  const [drawer, setDrawer] = useState(true);
  // In a talk the controls tuck away so they never sit on the words (owner, 2026-11-06: "the entire screen got wall
  // of text"); the tab still opens them for that talk, without changing her remembered choice.
  const [peek, setPeek] = useState(false);
  const [onHold, setOnHold] = useState(false);
  const onHoldRef = useRef(false);
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  // Undo for a choice made by mistake, while its card is showing.
  const undoRef = useRef<(() => void) | null>(null);
  // First conversation: a hint in the input and a glowing Ideas button (never a box over the talk).
  const [tip, setTip] = useState(false);
  const optionsOpenedAt = useRef(0);
  const [slow, setSlow] = useState(false);
  // Whose words are on screen while their voice is still being made (owner, 2026-11-18: "sometime its so lag that i dont
  // even know what happen until the scene changes"): a slow bar says the voice is coming.
  const [voiceWait, setVoiceWait] = useState<string | null>(null);
  // The newer version a check found, and the one she said "Later" to: the bar comes back for any version newer than
  // that (2026-11-23: "Later" used to hide it for good, so a tab open all evening never heard of two updates).
  const [updateReady, setUpdateReady] = useState<string | null>(null);
  const [updateLater, setUpdateLater] = useState<string | null>(null);
  const [featherFall, setFeatherFall] = useState<{ key: number; left: number; top: number } | null>(null);
  // A moment done with her hand (hold or swipe); the timeline waits for it.
  const [gesture, setGesture] = useState<(Gesture & { key: number }) | null>(null);
  const [eyes, setEyes] = useState<number | null>(null); // a reveal hold: 0 shut (black) to 1 open; null when no such hold is on
  const [eyesSlow, setEyesSlow] = useState(false); // her eyes opening by themselves after a hold: a slow fade, not a cut
  const eyesTimer = useRef(0);
  const eyesClosed = useRef(false); // her eyes stay shut after a "keep them closed" hold, until the next picture
  const openEyes = () => {
    clearTimeout(eyesTimer.current);
    setEyesSlow(true);
    setEyes(1);
    eyesTimer.current = window.setTimeout(() => { setEyes((e) => (e === 1 ? null : e)); setEyesSlow(false); }, 1400);
  };
  const gestureDone = useRef<(() => void) | null>(null);
  const gestureFail = useRef<(() => void) | null>(null); // a game lost on its own terms (a duel answered wrong)
  const gestureTouched = useRef<(() => void) | null>(null); // her hand first lands on the pad
  const [gestureArmed, setGestureArmed] = useState(true); // a timed gesture's clock is running (its line is shown)
  // Vibration on key moments (Android), on unless she turns it off.
  const [vibrateOn, setVibrateOn] = useState(true);
  // The phone's own voice for a line no character voice came for. Off unless she turns it on: it was taken out on
  // 2026-10-23 because it sounds flat ("no more robot voice"), and came back as a choice on 2026-11-12, when every
  // voice at the gateway was gone and the characters were silent.
  const [phoneVoiceOn, setPhoneVoiceOn] = useState(false);
  const phoneVoiceRef = useRef(false);
  const voiceMissed = useRef(false); // the note about a missing voice is said once per visit
  // Developer only (owner, 2026-11-13: "add a skip scene button as developer... I don't need to answer the NPC"): shown
  // while the Developer menu is unlocked with the owner's code (DevMenu.tsx, this browser session only).
  const [devOn, setDevOn] = useState(false);
  const trail = useRef<string[]>([]); // the scenes played before this one, for the Developer bar's Back
  const backing = useRef(false);
  const [sealedBy, setSealedBy] = useState<{ part: string; title: string } | null>(null); // the book to finish first
  const vibrateRef = useRef(true);
  const feel = (k: Parameters<typeof buzz>[0]) => buzz(k, vibrateRef.current);
  // A letter waiting after days away, shown before "Previously".
  const [letter, setLetter] = useState<{ from: string; text: string } | null>(null);
  const letterAsk = useRef<Promise<{ character: string; from: string; text: string } | null> | null>(null);
  const letterClosed = useRef<(() => void) | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Always-current profile: async flows (timelines, replies) must never use a stale copy.
  const profileRef = useRef<Profile | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commit = useCallback((p: Profile) => {
    profileRef.current = p;
    setProfile(p);
    saveProfile(p);
    // Mirror to the cloud a few seconds after the last change, if she has a save code.
    if (p.syncCode) {
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => {
        const cur = profileRef.current;
        if (cur?.syncCode) void fetch("/api/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: cur.syncCode, profile: cur }) }).catch(() => undefined);
      }, 4000);
    }
  }, []);
  const showRipple = useCallback((text?: string) => {
    if (!text) return;
    setRipple(text);
    setTimeout(() => setRipple((r) => (r === text ? null : r)), 4500);
  }, []);

  // Matthew's feathers (owner, 2026-10-26): Lucienne's raven hides in one picture per chapter; a tap keeps his feather.
  const keepFeather = (shot: string, at?: { left: number; top: number }) => {
    const p = profileRef.current;
    if (!p) return;
    // A black feather drifts down from where he sat, so finding him feels like finding something.
    if (at) { setFeatherFall({ key: Date.now(), ...at }); setTimeout(() => setFeatherFall(null), 2600); }
    const found = [...new Set([...(p.feathers?.[book.id] ?? []), shot])];
    commit({ ...p, feathers: { ...(p.feathers ?? {}), [book.id]: found } });
    const all = Object.keys(book.feathers ?? {}).length;
    showRipple(found.length >= all ? `A black feather drifts down. That's all of them: ${all} of ${all}. Matthew looks very pleased with himself.` : `A black feather drifts down. Matthew was here. ${found.length} of ${all}.`);
  };

  // ---------- pause ----------
  const pausedRef = useRef(false);
  const resumeWaiters = useRef<(() => void)[]>([]);
  const waitUnpaused = () => new Promise<void>((r) => (pausedRef.current ? resumeWaiters.current.push(r) : r()));
  const playing = useRef(new Set<HTMLAudioElement>()); // every voice currently audible
  const mixer = useRef<AudioContext | null>(null); // evens out voice levels; unlocked by the first tap
  const pausedMedia = useRef<HTMLMediaElement[]>([]);

  // ---------- audio: music bed, narrator lines, character voices ----------
  const musicRef = useRef<{ a: HTMLAudioElement | null; track: string | null; voices: number }>({ a: null, track: null, voices: 0 });
  const bedTarget = () => (!musicOnRef.current ? 0 : (musicRef.current.voices > 0 ? DUCK_VOLUME : MUSIC_VOLUME) * volRef.current.music);
  const ambTarget = () => (!sfxOnRef.current ? 0 : (musicRef.current.voices > 0 ? AMB_DUCK : AMB_VOLUME) * volRef.current.sfx);
  const duck = () => {
    musicRef.current.voices += 1;
    if (musicRef.current.a) void fadeTo(musicRef.current.a, Math.min(DUCK_VOLUME * volRef.current.music, bedTarget()), 400);
    if (ambRef.current.a) void fadeTo(ambRef.current.a, ambTarget(), 400);
  };
  const unduck = () => {
    musicRef.current.voices = Math.max(0, musicRef.current.voices - 1);
    if (musicRef.current.a) void fadeTo(musicRef.current.a, bedTarget(), 900);
    if (ambRef.current.a) void fadeTo(ambRef.current.a, ambTarget(), 900);
  };
  /** A one-shot sound for the moment a beat starts (a door, glass, wings). Never blocks the story. */
  const playSfx = (id: string) => {
    if (!sfxOnRef.current) return;
    const a = remoteAudio(media(`${book.id}/audio/sfx/${id}.mp3`));
    attach(mixer.current, a);
    setLevel(a, SFX_VOLUME * volRef.current.sfx);
    const done = () => { sfxPlaying.current.delete(a); unroute(a); }; // its mixer nodes go with it (as the voices' do)
    a.onended = done;
    a.onerror = done;
    sfxPlaying.current.add(a);
    void a.play().catch(done);
  };
  /** Sounds from the last scene fade under the curtain instead of carrying into the next one. */
  const fadeOutSfx = () => {
    for (const a of sfxPlaying.current) void fadeTo(a, 0, 600).then(() => { a.pause(); unroute(a); });
    sfxPlaying.current.clear();
  };
  const assetUrl = (kind: "music" | "lines", id: string) => media(`${book.id}/audio/${kind}/${id}.mp3`);
  // ?v: narration files are named by their text, so a line re-made in place (levelled to -20 LUFS, 2026-11-03) needs a new address.
  const lineUrl = (text: string) => `${CLIP_BASE}/${book.id}/audio/lines/${lineFile(text)}?v=${LINES_VERSION}`;
  const clipUrl = (clip: string) => media(`${book.id}/${clip}.mp4`);
  const stillUrl = (still: string) => media(`${book.id}/stills/${still}.jpg`);
  const posterUrl = (clip: string) => media(`${book.id}/posters/${clip}.jpg`);
  /** Every picture of these scenes (narrated beats, the beats that call her back from an imagined stretch, and every
   *  choice's aftermath), each clip's poster before the clip. */
  const beatsOf = (scenes: Scene[]) => scenes.flatMap((sc) => [...sc.beats, ...(sc.imagine?.back ?? []), ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? [])]);
  const mediaOf = (scenes: Scene[]) =>
    beatsOf(scenes).flatMap((b) => (b.clip ? [posterUrl(b.clip), clipUrl(b.clip)] : b.still ? [stillUrl(b.still)] : []));
  /** Every sound of these scenes: each narrated line, the music and the ambience beds they name. */
  const soundsOf = (scenes: Scene[]) => [
    // A book whose narration is not recorded yet has no line files: asking for them was about 110 failed requests on
    // Coraline's loading screen (seen on the live site, 2026-11-13).
    ...(book.unvoiced ? [] : beatsOf(scenes).filter((b) => b.text).map((b) => lineUrl(b.text!))),
    ...scenes.filter((sc) => sc.music && sc.music !== "none").map((sc) => assetUrl("music", sc.music!)),
    ...(scenes.some(racing) ? [assetUrl("music", DANGER)] : []),
    ...[...scenes.map((sc) => sc.ambience), ...beatsOf(scenes).map((b) => b.ambience)].filter((a): a is string => !!a && a !== "none").map((a) => media(`${book.id}/audio/ambience/${a}.mp3`)),
  ];

  /** What else the book needs to play with no connection: sound effects, the characters' reaction loops, the
   *  Library theme, and the voice of each conversation's opening line (owner, 2026-11-09: a flight with no internet). */
  const extrasOf = (scenes: Scene[]) => [
    ...beatsOf(scenes).filter((b) => b.sfx).map((b) => media(`${book.id}/audio/sfx/${b.sfx}.mp3`)),
    ...scenes.flatMap((sc) => {
      const c = sc.conversation;
      const pre = c ? `${book.id}/react/${c.loop ?? c.character}-` : null;
      return pre ? Object.keys(VERSIONS).filter((k) => k.startsWith(pre) && k.endsWith(".mp4")).map(media) : [];
    }),
    THEME_URL,
  ];
  const openingsOf = (scenes: Scene[]) => scenes.flatMap((sc) => {
    const c = sc.conversation;
    return c?.opening ? splitSpeakers(c.opening, c.speakerNames).map((sg) => ({ bookId: book.id, character: c.character, speaker: sg.speaker, text: sg.text })) : [];
  });

  // Preloaded narrator lines (from the phone's saved copy when it has one), so each starts the instant its subtitle
  // appears. `ready` resolves once the element has a source; `blob` is revoked when the line has been heard.
  type LineEntry = { a: HTMLAudioElement; ready: Promise<void>; blob?: string };
  const lineCache = useRef(new Map<string, LineEntry>());
  const makeLine = (url: string): LineEntry => {
    const a = remoteAudio();
    a.preload = "auto";
    const entry: LineEntry = { a, ready: Promise.resolve() };
    // The saved copy, or the file itself after 8 s (a slow fetch must not hold the words back; the element streams it).
    // A saved copy that lands after the 8 s is let go: swapping the source under a line already playing cut it off
    // mid-sentence, with nothing heard for 30 s (audit, 2026-11-25).
    entry.ready = Promise.race([audioUrl(url).then((b) => { if (a.src) { URL.revokeObjectURL(b); return; } entry.blob = b; a.src = b; }), sleep(8000)])
      .catch(() => undefined)
      .then(() => { if (!a.src) a.src = url; });
    lineCache.current.set(url, entry);
    // Lines kept for branches never taken must not pile up.
    if (lineCache.current.size > 120) {
      const [oldest, old] = lineCache.current.entries().next().value!;
      if (old.blob) URL.revokeObjectURL(old.blob);
      lineCache.current.delete(oldest);
    }
    return entry;
  };
  const preloadLines = (texts: string[]) => {
    if (book.unvoiced) return; // a pilot's lines are not recorded yet: nothing to fetch
    for (const t of texts) {
      const url = lineUrl(t);
      if (!lineCache.current.has(url)) makeLine(url);
    }
  };

  // Everything currently speaking, so a scene change silences it at once.
  const stoppers = useRef(new Set<() => void>());
  const feedVolume = useRef<((v: number) => void) | null>(null); // the streamed voice now playing, for the voice slider
  const voiceChain = useRef(0); // bumping it stops a multi-speaker reply between speakers
  // One voice at a time (owner, 2026-11-18: "double voice narration at the same time"): a voice that becomes audible
  // silences any other still speaking, narrator or character, whatever started it.
  const audible = useRef(new Set<() => void>());
  const hush = (keep: () => void) => { for (const s of [...audible.current]) if (s !== keep) s(); audible.current.add(keep); };
  const stopAllVoices = () => {
    voiceChain.current++;
    for (const s of [...stoppers.current]) s();
    stoppers.current.clear();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  /** Speak one narrator line. Calls onStart when the voice is audible (or after a short grace if the file is slow
   *  or missing) and resolves when the line has been fully heard, or read at reading speed if there is no audio. */
  const playLine = (text: string, onStart: () => void) => new Promise<void>((resolve) => {
    const url = lineUrl(text);
    const entry: LineEntry = book.unvoiced ? { a: remoteAudio(), ready: Promise.resolve() } : lineCache.current.get(url) ?? makeLine(url);
    const a = entry.a;
    lineCache.current.delete(url);
    let finished = false, shown = false, silentMode = false, shownAt = 0;
    let readTimer: ReturnType<typeof setInterval> | undefined;
    let unwatch = () => {};
    const show = () => { if (!shown && !finished) { shown = true; shownAt = performance.now(); onStart(); } };
    // The words stay up long enough to be read even when the voice is quicker than the eye (owner, 2026-11-05:
    // "some text went off before I could even read it"): after the voice ends, the line waits out its reading time.
    const holdForReading = () => {
      if (finished) return;
      let remaining = readingMs(text) - (shown ? performance.now() - shownAt : 0) * speedRef.current;
      if (remaining <= 0) return finish();
      clearInterval(readTimer);
      readTimer = setInterval(() => {
        if (!pausedRef.current) remaining -= 250 * speedRef.current;
        if (remaining <= 0) finish();
      }, 250);
    };
    const showTimer = setTimeout(show, 2500); // a slow network must not hide the words for long
    const finish = () => {
      if (finished) return;
      finished = true;
      unwatch();
      clearInterval(readTimer);
      clearTimeout(showTimer);
      a.onplaying = a.onended = a.onerror = null;
      stoppers.current.delete(stop);
      audible.current.delete(stop);
      playing.current.delete(a);
      a.pause();
      unroute(a); // its mixer nodes go with it, heard or skipped
      if (entry.blob) URL.revokeObjectURL(entry.blob);
      unduck();
      resolve();
    };
    const stop = () => finish();
    stoppers.current.add(stop);
    duck();
    a.onplaying = () => { if (silentMode) a.pause(); else { hush(stop); show(); } };
    a.onended = holdForReading;
    // No audio for this line: show it and give time to read it.
    const silent = () => {
      if (finished || silentMode) return;
      silentMode = true;
      unwatch();
      a.pause();
      show();
      let remaining = readingMs(text);
      readTimer = setInterval(() => {
        if (!pausedRef.current) remaining -= 250 * speedRef.current;
        if (remaining <= 0) finish();
      }, 250);
    };
    // The file itself could not be played (missing, or the connection dropped): say so softly, once, and read along.
    a.onerror = () => { if (!finished && !silentMode) softNote("The narrator's voice for this line did not arrive. Read along; the story carries on."); silent(); };
    if (book.unvoiced) { silent(); return; } // not recorded yet: the line shows for its reading time
    void entry.ready.then(async () => {
      if (finished) return;
      await waitUnpaused(); // never under the menu or in the background (audit, 2026-11-25: it spoke on, unpausable)
      if (finished) return;
      a.currentTime = 0;
      attach(mixer.current, a);
      setLevel(a, volRef.current.voice);
      a.playbackRate = speedRef.current;
      playing.current.add(a);
      unwatch = watchPlayback(a, () => pausedRef.current, silent);
      a.play().catch(silent);
    });
    // Healthy playback finishes only on ended; slow delivery and pauses have no deadline.
  });

  /** Whether this phone can play a voice while it is still being made (the mixer is open and the story plays at
   *  normal speed: a streamed voice cannot be sped up without raising its pitch). */
  const canStream = () => speedRef.current === 1 && mixer.current?.state === "running" && typeof mixer.current.createScriptProcessor === "function";

  /** Fetch a character's voice for one line (or one speaker's part of a line). `live`: it is wanted now, so it comes
   *  as it is made when it can. */
  const fetchVoice = useCallback(async (text: string, character: string, speaker?: string, mood?: string, live = false): Promise<Blob | PcmFeed | null> => {
    // A line voiced ahead (a conversation's opening) plays from the phone, with or without a connection.
    if (!mood) { const kept = await savedVoice({ bookId: book.id, character, speaker, text }).catch(() => null); if (kept) return kept; }
    // Two tries: a request can fail on a passing network or gateway hiccup.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const stream = live && canStream();
        const res = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, bookId: book.id, character, speaker, mood, ...(stream ? { stream: true } : {}) }), signal: AbortSignal.timeout(95_000) });
        if (res.ok && res.body && res.headers.get("Content-Type")?.startsWith("audio/pcm")) {
          const feed = new PcmFeed();
          const reader = res.body.getReader();
          void (async () => {
            try { for (;;) { const { done, value } = await reader.read(); if (done) break; feed.push(value); } } catch { /* cut off: play what came */ }
            feed.end();
          })();
          return feed;
        }
        if (res.ok) {
          const blob = await res.blob();
          // The backup provider is another person's voice: heard once if it must be, never kept on the phone.
          return res.headers.get("X-Voice") === "backup" ? Object.assign(blob, { backup: true }) : blob;
        }
      } catch {
        /* try again */
      }
    }
    return null;
  }, [book.id]);

  /** Play one fetched voice. `started` resolves when it is audible, `ended` when it is over (or stopped). */
  const playVoice = useCallback((blob: Promise<Blob | PcmFeed | null>, text: string) => {
    let startRes!: () => void, endRes!: () => void;
    const started = new Promise<void>((r) => (startRes = r));
    const ended = new Promise<void>((r) => (endRes = r));
    let stopped = false, ducked = false;
    let a: HTMLAudioElement | null = null;
    let objectUrl: string | null = null;
    let unwatch = () => {};
    const stop = () => {
      if (stopped) return;
      stopped = true;
      unwatch();
      setTalking(false);
      if (a) {
        a.onplaying = a.onended = a.onerror = null;
        a.pause();
        playing.current.delete(a);
        unroute(a);
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (ducked) unduck();
      stoppers.current.delete(stop);
      audible.current.delete(stop);
      startRes();
      endRes();
    };
    const begin = () => {
      if (stopped) return;
      hush(stop);
      if (!ducked) { ducked = true; duck(); }
      setTalking(true);
      startRes();
    };
    stoppers.current.add(stop);
    void (async () => {
      let b = await blob.catch(() => null);
      await waitUnpaused();
      if (stopped) return;
      if (b instanceof PcmFeed) {
        const ctx = mixer.current;
        if (ctx?.state === "running") {
          // Played as it arrives; the same stall watch and overrun backstop as a whole take, in heard time.
          const f = playFeed(ctx, b, volRef.current.voice, () => pausedRef.current, begin, stop);
          const unwatchStall = watchPlayback({ get currentTime() { return f.heard(); } }, () => pausedRef.current, stop);
          const longest = text.split(/\s+/).length / 1.1 + 8;
          const overrun = setInterval(() => { if (f.heard() > longest) stop(); }, 500);
          feedVolume.current = f.setVolume;
          unwatch = () => { unwatchStall(); clearInterval(overrun); f.stop(); if (feedVolume.current === f.setVolume) feedVolume.current = null; };
          return;
        }
        b = await b.whole(); // the mixer closed meanwhile: wait for the whole take and play it as a file
        if (stopped) return;
      }
      if (b) {
        objectUrl = URL.createObjectURL(b);
        a = new Audio(objectUrl);
        const el = a;
        el.volume = volRef.current.voice;
        // The mixer applies her voice level; the element then plays at full, or 50% would come out as 25%.
        if (await levelVoice(mixer.current, el, b, volRef.current.voice)) el.volume = 1;
        await waitUnpaused(); // decoding can finish while the menu is open
        if (stopped) return;
        el.playbackRate = speedRef.current;
        el.onplaying = begin;
        el.onended = stop;
        el.onerror = stop;
        playing.current.add(el);
        const unwatchStall = watchPlayback(el, () => pausedRef.current, stop);
        // Backstop for a take the server's check missed: no real reading of these words lasts this long.
        // Measured in playback time, so a paused game never trips it.
        const longest = text.split(/\s+/).length / 1.1 + 8;
        const overrun = setInterval(() => { if (el.currentTime > longest) stop(); }, 500);
        unwatch = () => { unwatchStall(); clearInterval(overrun); };
        el.play().catch(stop);
        return;
      }
      // No usable take. Said once, so silence never looks like a fault of her phone.
      if (!voiceMissed.current && navigator.onLine) {
        voiceMissed.current = true;
        softNote(phoneVoiceRef.current ? "The characters' own voices are resting. Your phone reads their lines for now." : "The characters' voices are resting just now. Their words are on screen; the story carries on.", 7000);
      }
      // The phone's own voice, only if she switched it on in Settings (flat, but never silent).
      if (phoneVoiceRef.current && "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function") {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-GB";
        u.rate = Math.min(1.6, 0.95 * speedRef.current);
        u.volume = volRef.current.voice;
        const done = () => { u.onend = u.onerror = null; stop(); };
        u.onstart = begin;
        u.onend = u.onerror = done;
        unwatch = () => { u.onend = u.onerror = null; window.speechSynthesis.cancel(); };
        window.speechSynthesis.speak(u);
        // Some phones never report the end: no reading of these words lasts longer than this.
        let most = (text.split(/\s+/).length / 1.6 + 6) * 1000;
        while (most > 0 && !stopped) { await sleep(250); if (!pausedRef.current) most -= 250; }
        stop();
        return;
      }
      // Otherwise the line stays on screen as text for as long as it would take to say it (no talking mouth).
      startRes();
      let left = (text.split(/\s+/).length / 2.6 + 1) * 1000;
      while (left > 0 && !stopped) {
        await sleep(250);
        if (!pausedRef.current) left -= 250;
      }
      stop();
    })();
    return { started, ended };
  }, []);

  /** A whole reply, one speaker after another, each in their own voice. All voices are fetched at once. */
  const speakAll = useCallback((segments: Segment[], character: string, given?: (Promise<Blob | PcmFeed | null> | undefined)[]) => {
    let startRes!: () => void, endRes!: () => void;
    const started = new Promise<void>((r) => (startRes = r));
    const ended = new Promise<void>((r) => (endRes = r));
    const chain = ++voiceChain.current;
    const blobs = segments.map((s, i) => given?.[i] ?? fetchVoice(s.text, character, s.speaker));
    void (async () => {
      for (let i = 0; i < segments.length; i++) {
        if (chain !== voiceChain.current) break;
        const v = playVoice(blobs[i], segments[i].text);
        if (i === 0) void v.started.then(startRes);
        await v.ended;
        if (i < segments.length - 1) await sleep(250);
      }
      startRes();
      endRes();
    })();
    return { started, ended };
  }, [fetchVoice, playVoice]);

  /** A talking character's name on screen: the scene's own, else (beyond the Sandman, whose short names read well)
   *  the character card's ("The old woman", not "Oldwoman"; bug audit, 2026-10-28). */
  // Her own thought is hers: the card for it is named "Aurie, thinking" for the writers, and shown as "Your thought".
  const nameOf = (character: string) => (book.id !== "sandman" ? getCharacter(book.id, character)?.name?.replace(/^.+, thinking$/, "Your thought") : undefined) ?? cap(character.split("-")[0]);

  // ---------- pictures ----------
  // Whether the clip on screen has finished, so a narrated line never cuts a clip off mid-move.
  const clipDone = useRef<{ key: string | null; done: boolean; waiters: (() => void)[] }>({ key: null, done: true, waiters: [] });
  const markClipDone = (key: string) => {
    const c = clipDone.current;
    if (c.key !== key) return;
    c.done = true;
    c.waiters.splice(0).forEach((w) => w());
  };
  const waitClip = () => new Promise<void>((r) => {
    if (clipDone.current.done) r(); else clipDone.current.waiters.push(r);
  });
  const layerSeq = useRef(0);
  const topLayer = useRef<Layer | null>(null);
  /** The picture of a beat goes up. Returns the new layer, or null when the picture was already on screen. */
  // `held`: a clip waits on its first frame (behind her shut eyes) until she opens them, so it does not play unseen.
  const show = (b: Beat, held = false): Layer | null => {
    if (b.fx) setBeatFx(b.fx);
    if (b.ambience) setBeatAmb(b.ambience);
    const src = b.clip ? (held ? posterUrl(b.clip) : clipUrl(b.clip)) : b.still ? stillUrl(b.still) : null;
    if (!src || topLayer.current?.src === src) return null; // nothing new, or already on screen: keep holding it
    const poster = b.clip && !held ? posterUrl(b.clip) : undefined;
    const cold = !inMemory(src) && !(poster && inMemory(poster));
    const layer: Layer = { url: cachedUrl(src), src, key: `${src}#${++layerSeq.current}`, still: !!b.still || held, shot: b.still, poster: poster && cachedUrl(poster), cold };
    topLayer.current = layer;
    clipDone.current.waiters.splice(0).forEach((w) => w());
    clipDone.current = { key: layer.key, done: layer.still, waiters: [] };
    setMissing(null);
    setLayers((ls) => [...ls.slice(-1), layer]);
    // Not on the phone yet: after a moment, a soft ring says it is on its way (a picture that is quick never shows it).
    if (cold) setTimeout(() => { if (topLayer.current?.key === layer.key && !picReady.current.keys.has(layer.key)) setWaitingPic(layer.key); }, 500);
    return layer;
  };
  /** A picture drawn for her just now (an imagined moment) goes up as the scene's picture. */
  const showPicture = (picture: Blob) => {
    const url = URL.createObjectURL(picture);
    const layer: Layer = { url, src: url, key: `${url}#${++layerSeq.current}`, still: true, cold: false, drawn: true };
    topLayer.current = layer;
    clipDone.current.waiters.splice(0).forEach((w) => w());
    clipDone.current = { key: layer.key, done: true, waiters: [] };
    setMissing(null);
    setLayers((ls) => [...ls.slice(-1), layer]);
  };
  /** The picture has a frame on screen: the ring goes, and a line waiting for it may begin. */
  const markPicReady = (key: string) => {
    const r = picReady.current;
    if (r.keys.has(key)) return;
    r.keys.add(key);
    if (r.keys.size > 40) r.keys.delete(r.keys.values().next().value!);
    r.waiters.get(key)?.forEach((w) => w());
    r.waiters.delete(key);
    setWaitingPic((w) => (w === key ? null : w));
  };
  const waitPic = (key: string) => new Promise<void>((res) => {
    const r = picReady.current;
    if (r.keys.has(key)) return res();
    r.waiters.set(key, [...(r.waiters.get(key) ?? []), res]);
  });
  const layerReady = (key: string) => {
    markPicReady(key);
    setTimeout(() => setLayers((ls) => (ls[ls.length - 1]?.key === key ? ls.slice(-1) : ls)), 1000);
  };
  // A picture that fails to load (not made yet, or a network hiccup) never blanks the screen: the previous picture stays
  // up. Only when there is nothing earlier to hold does the scene-title placeholder appear.
  const pictureFailed = (key: string) => {
    markPicReady(key); // nothing more to wait for
    softNote("One picture did not arrive. The story carries on.");
    setLayers((ls) => {
      if (ls[ls.length - 1]?.key !== key) return ls;
      if (ls.length > 1) { topLayer.current = ls[ls.length - 2]; return ls.slice(0, -1); }
      setMissing(key); return ls;
    });
  };

  // ---------- the timeline: beats played in order, words and voice together ----------
  const runRef = useRef(0); // bumping it cancels whatever timeline is running
  const skipRef = useRef<(() => void) | null>(null);
  const [skippable, setSkippable] = useState(false);

  // Where each flag came from, in words: what she chose (her own words, not the scene's working title, which read
  // "at Alex Burgess"), or who she said it to.
  const brief = (t: string) => { const s = t.replace(/\*/g, "").trim(); return s.length > 72 ? `${s.slice(0, 70).replace(/\s+\S*$/, "")}\u2026` : s; };
  const origins = useMemo(() => {
    const m = new Map<string, string>();
    for (const sc of Object.values(book.scenes)) {
      for (const c of sc.choices ?? []) for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v && !m.has(f)) m.set(f, `Because you chose: \u201c${brief(c.text)}\u201d`);
      for (const c of Object.values(sc.conversation?.consequences ?? {})) for (const [f, v] of Object.entries(c.effects?.flags ?? {})) if (v && !m.has(f)) m.set(f, `Because of what you said to ${sc.conversation!.name ?? nameOf(sc.conversation!.character)}.`);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book]);
  const paidOff = useRef(new Set<string>()); // deeds already pointed out this sitting
  // A notice that is not about the scene in front of her waits here for a quiet moment (a chapter card, an end card).
  const heldNote = useRef<string | null>(null);
  const tellHeld = () => {
    if (!heldNote.current) return;
    softNote(heldNote.current, 7000);
    heldNote.current = null;
    setPref(`offline.${book.id}`, "1");
  };
  // A dead end sent her back to this scene: its lead-in is not played again line by line, only its last few lines.
  const retried = useRef<string | null>(null);
  // The talk she was in when she left (its last lines), given back when she returns to that scene.
  const keptTalk = useRef<{ scene: string; history: Turn[] } | null>(null);
  useEffect(() => {
    if (phase !== "talk" || !history.length) return;
    try { localStorage.setItem(`lod.talk.${book.id}`, JSON.stringify({ scene: sceneId, history: history.slice(-12) })); } catch { /* private mode */ }
  }, [phase, history, sceneId, book.id]);

  const passes = (b: Beat, p: Profile | null) => {
    const on = (f: string) => !!p && flagOn(p, book.id, f);
    if (b.if && !b.if.every(on)) return false;
    if (b.unless && b.unless.some(on)) return false;
    return true;
  };

  /** Plays beats in order. Resolves true when finished, false when cancelled by a newer timeline. */
  const runTimeline = async (beats: Beat[], token: number, tail = 0): Promise<boolean> => {
    // A "mark" beat speaks of the latest lasting thing she did in an imagined stretch; with none, it is not played.
    const mark = profileRef.current?.marks?.[book.id]?.at(-1);
    const list = beats.filter((b) => passes(b, profileRef.current) && (!b.mark || !!mark)).map((b) => (b.mark ? { ...b, text: mark!.later } : b));
    preloadLines(list.filter((b) => b.text).map((b) => b.text!));
    // `tail`: only the last few beats are played; the ones before pass at once, leaving their picture and sound.
    const quiet = tail ? Math.max(0, list.length - tail) : 0;
    setSkippable(true);
    try {
      for (let i = 0; i < list.length; i++) {
        await waitUnpaused();
        if (token !== runRef.current) return false;
        const b = list[i];
        const next = list[i + 1];
        // Held Skip passes what she has heard, and stops at the first line she has not (held again, it passes those too).
        if (skipAllRef.current && i >= quiet && b.text && !skipNew.current && !heard.current.has(lineId(b.text))) {
          skipAllRef.current = false;
          skipNew.current = true;
          softNote("A line you have not heard yet: Skip stops here. Hold Skip again to pass new lines too.", 6000);
        }
        // Held Skip: run straight through to the end of this stretch, keeping the last picture.
        if (skipAllRef.current || i < quiet) {
          if (b.gesture?.reveal || b.gesture?.eyes) { setEyes(null); eyesClosed.current = false; } // passed over: her eyes are open
          show(b);
          if (b.text) logLine("Narrator", b.text, book.unvoiced ? undefined : "file");
          continue;
        }
        // Her eyes open on this beat (a reveal hold): the dark comes first, the picture waits behind it, and its line is
        // said once she can see (owner, 2026-11-18: the scene was lit before she was asked to open her eyes).
        const revealFirst = !!b.gesture?.reveal;
        if (revealFirst) { clearTimeout(eyesTimer.current); setEyesSlow(false); setEyes(0); eyesClosed.current = false; }
        // Shut eyes open again with the next picture.
        else if (eyesClosed.current && (b.still || b.clip)) { eyesClosed.current = false; openEyes(); }
        const layer = show(b, revealFirst);
        if (b.sfx) playSfx(b.sfx);
        if (b.haptic) feel(b.haptic);
        // A beat that plays because of an earlier deed says so, once per deed: the payoff is seen at the moment it
        // lands, not only stored (Detroit's players replay for exactly this; production/immersion-research.md).
        for (const f of b.if ?? []) {
          const o = origins.get(f);
          // Two deeds from the same choice are one payoff: the same words are not shown twice.
          if (o && !paidOff.current.has(f) && !paidOff.current.has(o)) { paidOff.current.add(f).add(o); showRipple(o); break; }
          if (o) paidOff.current.add(f);
        }
        // A tap skips the rest of this beat.
        let skipRes!: () => void;
        const skipped = new Promise<void>((r) => (skipRes = r));
        skipRef.current = () => { skipRes(); stopAllVoices(); };
        // A picture that is not on the phone yet: the words wait a moment for it (a soft ring shows), never over black.
        if (layer?.cold) await Promise.race([waitPic(layer.key), sleep(PIC_WAIT_MS), skipped]);
        if (token !== runRef.current) return false;
        if (b.card) {
          setCard({ text: b.card, credit: b.credit });
          await Promise.race([pausableSleep((b.credit ? CREDIT_MS : CARD_MS) / speedRef.current, () => pausedRef.current), skipped]);
          if (token === runRef.current) setCard(null); // an old card's timer must not clear the next scene's card
        }
        const say = async (cut: Promise<void>) => {
          if (!b.text || token !== runRef.current) return;
          await Promise.race([playLine(b.text, () => { if (token === runRef.current) { const who = b.who ? nameOf(b.who) : undefined; setSubtitle({ text: b.text!, hook: b.style === "hook", who }); logLine(who ?? "Narrator", b.text!, book.unvoiced ? undefined : "file"); hear(b.text!); } }), cut]);
          setSubtitle(null);
        };
        // "You close your eyes": the picture darkens while the line is said, and her hold keeps them shut.
        if (b.gesture?.eyes === "closed") { clearTimeout(eyesTimer.current); setEyesSlow(true); setEyes(1); eyesTimer.current = window.setTimeout(() => setEyes(0.1), 60); }
        if (!revealFirst) await say(skipped);
        // Her hand: the story waits for the hold or the swipe (Skip passes it, so it can never trap her).
        if (b.gesture && token === runRef.current) {
          const done = new Promise<void>((r) => (gestureDone.current = r));
          const lost = new Promise<void>((r) => (gestureFail.current = r));
          // Her first touch of the pad (owner, 2026-11-15: the first minute of the game ended in "Too slow").
          const touched = new Promise<void>((r) => (gestureTouched.current = r));
          // Its own Skip: a tap that cut the line short must not also pass the gesture that follows it.
          let gestureSkip!: () => void;
          const gestureSkipped = new Promise<void>((r) => (gestureSkip = r));
          skipRef.current = () => gestureSkip();
          if (b.gesture.reveal) setEyes(0);
          if (b.gesture.eyes) setEyesSlow(false); // her hand keeps them shut; letting go opens them
          setGesture({ ...b.gesture, key: Date.now() });
          // A timed gesture (the nightmare already coming at her): a jolt as it appears, and when her time runs out,
          // or she skips it, the story goes to its dead end, which shows what happened and sends her back.
          const timed = !!(b.gesture.within && b.gesture.fail && book.scenes[b.gesture.fail]);
          if (timed) feel("jolt");
          if (timed || b.gesture.kind === "duel") setDanger(true);
          // A duel keeps its own time, round by round; every other timed gesture has one clock for the whole of it.
          const clock = timed && b.gesture.kind !== "duel";
          // The clock on a hold, a tap or a swipe starts when her hand first touches the pad: she is never beaten
          // before she has understood what to do. If she does nothing at all, it starts by itself after a while, except
          // the first time she ever meets that kind of gesture, which waits for her however long she takes.
          const byHand = clock && ["hold", "tap", "swipe"].includes(b.gesture.kind);
          const seenKey = `gestureSeen:${b.gesture.kind}`, firstEver = byHand && pref(seenKey, "") !== "1";
          if (byHand) setPref(seenKey, "1");
          const armed = !byHand ? Promise.resolve() : Promise.race([touched, ...(firstEver ? [] : [pausableSleep(GESTURE_GRACE_MS, () => pausedRef.current)]), done.then(() => undefined), gestureSkipped]);
          setGestureArmed(!byHand);
          const outcome = await Promise.race([
            done.then(() => "done" as const),
            lost.then(() => "fail" as const),
            gestureSkipped.then(() => (timed ? "fail" : "done") as "done" | "fail"),
            ...(clock ? [armed.then(() => { if (token === runRef.current) setGestureArmed(true); return pausableSleep(b.gesture!.within!, () => pausedRef.current); }).then(() => "fail" as const)] : []),
          ]);
          gestureDone.current = null;
          gestureFail.current = null;
          gestureTouched.current = null;
          setGesture(null);
          setDanger(false);
          if (b.gesture.reveal) setEyes(null);
          // Eyes kept shut stay shut: black before a hold that opens them, otherwise dark until the next picture.
          if (b.gesture.eyes === "closed") { setEyes(next?.gesture?.reveal ? 0 : 0.1); eyesClosed.current = true; }
          if (token !== runRef.current) return false;
          if (outcome === "fail") {
            feel("jolt");
            goTo(b.gesture.fail!);
            return false;
          }
        }
        if (token !== runRef.current) return false;
        // Her eyes are open now: the clip moves, and the line is said over what she sees.
        if (revealFirst) {
          if (b.clip) show(b);
          let cut!: () => void;
          const again = new Promise<void>((r) => (cut = r));
          skipRef.current = () => { cut(); stopAllVoices(); };
          await say(again);
          if (token !== runRef.current) return false;
        }
        // Let the clip breathe a moment before the next picture replaces it, but never leave dead air:
        // a silent beat plays its clip in full; after a spoken line the picture holds at most HOLD_MS more.
        const pictureChanges = !next || !!next.clip || !!next.still;
        if (!b.text && !b.card && !b.gesture) await Promise.race([waitClip(), skipped, sleep(15000)]);
        else if (pictureChanges) await Promise.race([waitClip(), skipped, sleep(HOLD_MS)]);
        if (next) await sleep(BEAT_GAP_MS);
      }
      return token === runRef.current;
    } finally {
      skipAllRef.current = false;
      skipNew.current = false;
      if (token === runRef.current) { setSkippable(false); skipRef.current = null; }
    }
  };

  // ---------- story flow ----------
  const scene: Scene = book.scenes[sceneId];
  const order = useMemo(() => Object.keys(book.scenes), [book]);
  /** Scenes a dead end can send her back to. */
  const retryTargets = useMemo(() => new Set(Object.values(book.scenes).map((s) => s.retryFrom).filter((x): x is string => !!x)), [book]);
  /** The chapter a scene belongs to: the nearest scene at or before it that opens a chapter. */
  const chapterOf = useCallback((id: string) => {
    for (let i = order.indexOf(id); i >= 0; i--) if (book.scenes[order[i]].episodeTitle) return order[i];
    return book.start;
  }, [order, book]);
  /** The scenes of a chapter from this scene to the chapter's end (story order), plus anything reachable in two steps
   *  (a branch that leaves the strict order). From a chapter opening, this is the whole chapter. */
  const chapterScenes = useCallback((from: string): Scene[] => {
    const i = order.indexOf(from);
    const out: Scene[] = [];
    for (let j = Math.max(0, i); j < order.length; j++) {
      if (j > i && book.scenes[order[j]].episodeTitle) break;
      out.push(book.scenes[order[j]]);
    }
    for (const s of scenesAhead(book, from, 2)) if (!out.includes(s)) out.push(s);
    return out;
  }, [order, book]);

  /** Remember what happened here, for "Story so far". */
  const logJournal = (sid: string, choice?: string) => {
    const p = profileRef.current;
    const sc = book.scenes[sid];
    // A scene without a recap still records her choice (the Reading is written from these); its title stands in.
    if (!p || !sc || (!sc.recap && !choice)) return;
    // Only this book's entry for the scene is replaced: the same id in another book is another scene.
    const journal = [...(p.journal ?? []).filter((j) => !(j.scene === sid && (j.book ?? book.id) === book.id)), { scene: sid, book: book.id, recap: sc.recap ?? sc.title, ...(choice ? { choice } : {}) }];
    commit({ ...p, journal });
  };

  type Voiced = DialogueReply["voice"];
  type Ask = { reply: DialogueReply; later?: Promise<Voiced | PcmFeed | null> } | { error: "offline" | "server" | "timeout" };
  const askAI = useCallback(
    async (sid: string, mode: "talk" | "inner", playerLine: string | undefined, hist: Turn[], intent?: string, prefetch = false): Promise<Ask> => {
      const p = profileRef.current;
      if (!p) return { error: "server" };
      if (typeof navigator !== "undefined" && !navigator.onLine) return { error: "offline" };
      // A slow reply gets the line checked after 10 s: a dead line gives up then, not after the full 45 s.
      const ctl = new AbortController();
      let cut: "timeout" | "offline" | null = null;
      let heard = false;
      setTimeout(() => { cut ??= "timeout"; ctl.abort(); }, 45_000);
      if (mode === "talk" && !prefetch) setTimeout(() => void reachable().then((ok) => { if (!ok && !heard) { cut ??= "offline"; ctl.abort(); } }), 10_000);
      try {
        const res = await fetch("/api/dialogue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: book.id, sceneId: sid, mode, history: hist.filter((t) => t.role !== "narration").map((t) => ({ role: t.role, text: t.who ? `${(Object.entries(book.scenes[sid]?.conversation?.speakerNames ?? {}).find(([, n]) => n === t.who)?.[0]) ?? t.who.replace(/^The /, "").toUpperCase()}: ${t.text}` : t.text })), playerLine, intent, profile: lean(p), ...(prefetch ? { prefetch: true } : mode === "talk" && canStream() ? { stream: true } : {}) }),
          signal: ctl.signal,
        });
        if (!res.ok || !res.body) return { error: "server" };
        // The reply is one JSON line; when its voice is still being made, a second line brings it later.
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        const nextLine = async (): Promise<string | null> => {
          for (;;) {
            const nl = buf.indexOf("\n");
            if (nl >= 0) { const l = buf.slice(0, nl); buf = buf.slice(nl + 1); if (l.trim()) return l; continue; }
            const { done, value } = await reader.read();
            if (done) { const l = buf; buf = ""; return l.trim() ? l : null; }
            buf += dec.decode(value, { stream: true });
          }
        };
        const first = await nextLine();
        heard = true;
        if (!first) return { error: "server" };
        const reply = JSON.parse(first) as DialogueReply;
        if (!reply.voicePending) return { reply };
        // The voice follows either whole ({voice}) or as it is made ({pcm} pieces, then {pcmEnd}).
        type Next = { voice?: Voiced | null; pcm?: string; pcmEnd?: boolean };
        const later = nextLine().then((l): Voiced | PcmFeed | null => {
          const n = l ? (JSON.parse(l) as Next) : null;
          if (!n?.pcm) return n?.voice ?? null;
          const feed = new PcmFeed();
          feed.push(b64Bytes(n.pcm));
          void (async () => {
            try {
              for (let m = await nextLine(); m; m = await nextLine()) {
                const x = JSON.parse(m) as Next;
                if (x.pcm) feed.push(b64Bytes(x.pcm));
                if (x.pcmEnd) break;
              }
            } catch { /* cut off: play what came */ }
            feed.end();
          })();
          return feed;
        }).catch(() => null);
        return { reply, later };
      } catch (e) {
        if (cut) return { error: cut };
        return { error: typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "server" };
      }
    },
    [book.id],
  );

  /** Show a character's reply: their voice starts, and the words appear with it (one line per speaker). */
  const deliver = async (text: string, character: string, token: number, before: Turn[] = [], extra: Turn[] = [], voiced?: DialogueReply["voice"], pre?: Promise<Blob | PcmFeed | null>[], later?: Promise<Voiced | PcmFeed | null>, mood?: string) => {
    const segs = splitSpeakers(text, book.scenes[sceneId]?.conversation?.speakerNames);
    // Voices already made on the server (with the reply) or fetched ahead (openings) play at once.
    // A voice still being made on the server plays when it lands; if it never comes, it is fetched as usual.
    const given = voiced && voiced.length === segs.length
      ? voiced.map((v) => (v.audio ? Promise.resolve(b64Blob(v.audio)) : undefined))
      : later
        ? segs.map((s, i) => later.then((vs) => (vs instanceof PcmFeed ? (i === 0 ? vs : null) : vs && vs.length === segs.length && vs[i].audio ? b64Blob(vs[i].audio) : fetchVoice(s.text, character, s.speaker, mood, true))))
        : pre && pre.length === segs.length ? pre : undefined;
    const v = speakAll(segs, character, given);
    // Words that came ahead of their voice show at once: that is the point of sending them first.
    if (!later) await Promise.race([v.started, sleep(NPC_TEXT_WAIT_MS)]);
    if (token !== runRef.current) return v;
    setBusy(false);
    setHistory([...before, ...extra, ...segs.map((s) => ({ role: "character" as const, text: s.text, who: s.name }))]);
    const fallback = book.scenes[sceneId]?.conversation?.name ?? nameOf(character);
    for (const sg of segs) logLine(sg.name ?? fallback, sg.text, { character, ...(sg.speaker ? { speaker: sg.speaker } : {}) });
    // The words are up; if the voice is not, a bar says it is on its way, until it is heard (or never comes).
    const who = segs[0]?.name ?? fallback;
    let heard = false;
    void Promise.race([v.started, v.ended]).then(() => { heard = true; setVoiceWait((w) => (w === who ? null : w)); });
    setTimeout(() => { if (!heard && token === runRef.current) setVoiceWait(who); }, 700);
    return v;
  };

  /** After a scene's beats: talk, decide, or move on. */
  async function afterFilm(sc: Scene, token: number) {
    if (token !== runRef.current) return;
    if (!sc.choices?.length) logJournal(sc.id);
    if (sc.type === "end") { tellHeld(); return setPhase("end"); }
    // A stretch she steers herself comes first, once, and only with a connection (offline, the canon beats carry on).
    if (sc.imagine && !imagined.current.has(sc.id)) {
      imagined.current.add(sc.id);
      if (navigator.onLine && await reachable()) { if (token === runRef.current) setPhase("imagine"); return; }
      if (token !== runRef.current || !(await runTimeline(sc.imagine.back, token))) return;
    }
    if (sc.conversation) {
      setPhase("talk");
      // Before she types, check the line really works; if not, the talk opens as the story's choices at once.
      if (navigator.onLine) void reachable().then((ok) => { if (!ok && token === runRef.current) setTalkFailed(true); });
      if (pref("tipSeen", "") !== "1") {
        setPref("tipSeen", "1");
        setTip(true); // first conversation: the hint lives in the input and on the Ideas button, never over the talk
        setTimeout(() => setTip(false), 25000);
      }
      const back = keptTalk.current?.scene === sc.id ? keptTalk.current.history : null;
      keptTalk.current = null;
      if (back) { setHistory(back); return; }
      const opening = sc.conversation.opening;
      if (opening) {
        setBusy(true);
        const pre = openingVoice.current?.scene === sc.id ? openingVoice.current.blobs : undefined;
        await deliver(opening, sc.conversation.character, token, [], [], undefined, pre);
      }
      return;
    }
    if (sc.choices?.length) {
      setPhase("choose");
      if (sc.innerVoice) {
        setBusy(true);
        const r = await askAI(sc.id, "inner", undefined, []);
        setBusy(false);
        if ("reply" in r && r.reply.dialogue && token === runRef.current) {
          setInner(r.reply.dialogue);
          void speakAll([{ text: r.reply.dialogue }], "dream");
        }
      }
      return;
    }
    const to = route(profileRef.current, book.id, sc);
    if (to) goTo(to);
  }

  /** Her imagined stretch is over: the story calls her back in its own voice, then the scene goes on as written. */
  const imagined = useRef(new Set<string>());
  async function afterImagine(taken?: string) {
    const sc = scene, token = runRef.current;
    if (!sc.imagine) return;
    // Her own play arrived at one of the scene's fixed moments: it plays as if she had picked that choice.
    const arrived = taken ? sc.choices?.find((c) => c.id === taken) : undefined;
    setPhase("film");
    if (!(await runTimeline(sc.imagine.back, token))) return;
    if (arrived) return void choose(arrived);
    await afterFilm(sc, token);
  }

  const openingVoice = useRef<{ scene: string; blobs: Promise<Blob | PcmFeed | null>[] } | null>(null);
  async function playScene(id: string, token: number) {
    const sc = book.scenes[id];
    imagined.current.delete(id); // a scene played again offers its imagined stretch again
    clearTimeout(eyesTimer.current); setEyes(null); setEyesSlow(false); eyesClosed.current = false; setDanger(false); setVoiceWait(null); // a new scene never opens behind shut eyes, or to danger music
    // The opening line of the coming conversation is voiced while she watches, so it plays the instant the talk begins.
    if (sc.conversation?.opening && openingVoice.current?.scene !== id) {
      const segs = splitSpeakers(sc.conversation.opening, sc.conversation.speakerNames);
      openingVoice.current = { scene: id, blobs: segs.map((sg) => fetchVoice(sg.text, sc.conversation!.character, sg.speaker)) };
    }
    setPhase("film");
    const p = profileRef.current;
    if (p) {
      // A scene a dead end can send her back to keeps a copy of her state on arrival, so going back undoes
      // everything since (flags, traits, relics, what the world remembers) and not only the last choice.
      // Chapter openings keep one too, so "Restart this chapter" really starts it again (bug audit, 2026-10-28).
      const cp = retryTargets.has(id) || sc.episodeTitle
        ? { ...(p.checkpoints ?? {}), [`${book.id}:${id}`]: { traits: { ...p.traits }, relics: [...p.relics], flags: { ...(p.flags[book.id] ?? {}) }, vars: { ...(p.vars[book.id] ?? {}) }, relations: structuredClone(p.relations ?? {}), echoes: [...(p.echoes ?? [])], journal: [...(p.journal ?? [])], memory: [...(p.memory ?? [])], recall: [...(p.recall?.[book.id] ?? [])] } }
        : p.checkpoints;
      commit({ ...withPlace(markVisited(p, book.id, id), book.id, id), lastPlayed: Date.now(), ...(cp ? { checkpoints: cp } : {}) });
    }
    // Lines the player may hear next (every possible aftermath, and the opening of every scene that can follow)
    // load while she watches, so no line ever waits on the network.
    const p0 = profileRef.current;
    const following = [route(p0, book.id, sc), ...(sc.choices ?? []).map((c) => route(p0, book.id, c))].filter((x): x is string => !!x && !!book.scenes[x]);
    const ahead = [
      ...(sc.choices ?? []).flatMap((c) => c.aftermath ?? []),
      ...[...new Set(following)].flatMap((nid) => book.scenes[nid].beats.slice(0, 4)),
    ];
    setTimeout(() => preloadLines(ahead.filter((b) => b.text).map((b) => b.text!)), 1500);
    // Pictures of the next few scenes load quietly in the background, two at a time, so a slow connection
    // has them ready before she gets there.
    void warm(mediaOf(scenesAhead(book, id, 3)), undefined, 2);
    // Near the end of a chapter, the next one is saved on the phone (pictures and sounds), so its first page opens at once.
    const coming = scenesAhead(book, id, 2).map((s) => s.id).find((n) => n !== id && book.scenes[n].episodeTitle && chapterOf(n) !== chapterOf(id));
    if (coming && !chaptersFetched.current.has(coming)) {
      chaptersFetched.current.add(coming);
      const scs = chapterScenes(coming);
      void saveFiles([...mediaOf(scs), ...soundsOf(scs)], undefined, 2);
    }
    if (sc.episodeTitle) tellHeld();
    const tail = retried.current === id ? RETRY_TAIL : 0;
    retried.current = null;
    if (await runTimeline(sc.beats, token, tail)) await afterFilm(sc, token);
  }

  function goTo(next: string) {
    const token = ++runRef.current;
    keptTalk.current = null; // a kept talk is only for the scene she came back to, not a later visit
    try { localStorage.removeItem(`lod.talk.${book.id}`); localStorage.removeItem(`${STRETCH_KEPT}${book.id}`); } catch { /* private mode */ }
    setPhase("film"); // the old talk or choices go at once, so nothing can be sent into the next scene
    fadeOutSfx();
    undoRef.current = null; // the last choice can no longer be taken back once the next scene begins
    stopAllVoices();
    setSkippable(false);
    setChosen(null);
    setShowOptions(false);
    setBusy(false);
    // Dip to black. If the music changes with the scene, it starts to leave with the picture.
    setCurtain(true);
    const m = musicRef.current;
    const nextTrack = book.scenes[next]?.music;
    if (m.a && nextTrack && nextTrack !== m.track) void fadeTo(m.a, 0, CURTAIN_MS + 600);
    const amb = ambRef.current;
    if (amb.a && (book.scenes[next]?.ambience ?? null) !== amb.id) void fadeTo(amb.a, 0, CURTAIN_MS + 600);
    // The road here, for the Developer bar's Back (the scenes actually played, newest last).
    if (backing.current) backing.current = false;
    else if (sceneId !== next) { trail.current.push(sceneId); if (trail.current.length > 300) trail.current.shift(); }
    void sleep(CURTAIN_MS).then(() => {
      if (token !== runRef.current) return;
      setSceneId(next);
      setHistory([]);
      setOffers([]);
      setAsked(false);
      setPeek(false);
      setMood("neutral");
      setInner(null);
      setSubtitle(null);
      setCard(null);
      setNetError(null);
      setBeatFx(undefined);
      setBeatAmb(undefined);
      setBeatMusic(undefined);
      const p = profileRef.current;
      if (p) commit(withPlace(p, book.id, next));
      void playScene(next, token);
      setTimeout(() => { if (token === runRef.current) setCurtain(false); }, 350);
    });
  }

  /** `said`: what she did, when it is not the choice's own words (a freeze-frame she let run out: she hesitated).
   *  `seen`: those with her keep it (a talk's deciding line was kept when she said it; a freeze-frame was not said). */
  async function choose(choice: Choice, said = choice.text, seen = !scene.conversation) {
    const sc0 = scene;
    keepLine(book.id, sc0.id, "You", `(choice ${choice.id}) ${said}`);
    const current = profileRef.current;
    if (!current) return;
    let p = applyEffect(current, book.id, choice.effects);
    // Earlier deeds change what this choice costs or earns (a broken promise, a remembered confession).
    for (const e of choice.effectsIf ?? []) {
      if (current.flags[book.id]?.[e.flag]) {
        p = applyEffect(p, book.id, e.effects);
        showRipple(e.ripple);
      }
    }
    // A plain choice is remembered by whoever is in the scene (a talk's deciding line was kept when she said it).
    const by = sc0.conversation ? [sc0.conversation.character, ...(sc0.conversation.watchers ?? [])] : [...(sc0.imagine?.cast ?? []), ...(sc0.imagine?.watchers ?? [])];
    if (seen) p = witness(p, book.id, sc0, by, said);
    commit(p);
    showRipple(choice.remembered);
    logJournal(sceneId, said);
    const token = ++runRef.current;
    stopAllVoices();
    setShowOptions(false);
    setInner(null);
    setTalkFailed(false);
    setPicked(false);
    setNetError(null); // a reply that could not be had belongs to the talk she has just left
    retryRef.current = null;
    setPhase("film");
    // Say plainly what she chose, so a decision never passes unnoticed, and let a mistaken tap be undone.
    const backTo: Phase = sc0.conversation ? "talk" : "choose";
    // What Undo puts back besides her state: the picture, its effect and sound, and the talk before her last line.
    const before = { layers, top: topLayer.current, fx: beatFx, amb: beatAmb, history };
    setChosen(said);
    let skipRes!: () => void;
    const skipped = new Promise<void>((r) => (skipRes = r));
    skipRef.current = skipRes;
    setSkippable(true);
    undoRef.current = () => {
      undoRef.current = null;
      runRef.current++;
      stopAllVoices();
      commit(current);
      setChosen(null);
      setSubtitle(null);
      setCard(null);
      setSkippable(false);
      skipRef.current = null;
      setLayers(before.layers);
      topLayer.current = before.top;
      clipDone.current = { key: before.top?.key ?? null, done: true, waiters: [] };
      setBeatFx(before.fx);
      setBeatAmb(before.amb);
      // In a talk, her deciding line is taken back too, so the character does not count it and force a decision.
      const lastMine = before.history.map((t) => t.role).lastIndexOf("player");
      if (backTo === "talk") setHistory(lastMine >= 0 ? before.history.slice(0, lastMine) : before.history);
      setAsked(false);
      setBusy(false);
      setPhase(backTo);
    };
    await Promise.race([pausableSleep(CHOICE_MS + 1400, () => pausedRef.current), skipped]);
    setChosen(null);
    if (token !== runRef.current) return;
    if (await runTimeline(choice.aftermath ?? [], token)) goTo(route(profileRef.current, book.id, choice) ?? choice.next);
  }

  // Talks draw too (owner, 2026-11-23, a screenshot of the cat's talk: "there is no button to generate image nether did
  // you create another image after use input new convo!"): "Draw this" on a line, and after each answer a picture when
  // a reader finds something new to see (api/picture, auto: words alone keep the picture). The same forty pictures a
  // book as free play, counted in the same place.
  const [drawingTalk, setDrawingTalk] = useState<number | null>(null);
  // Owner's play, 2026-11-26: a picture being made after her last answer swallowed her own "Draw this" (nothing
  // happened), so her own request always goes; whichever was asked for last is the one that stays up.
  const drawingRef = useRef(0), talkAsked = useRef(0), talkUp = useRef(0), talkShot = useRef("");
  // The talk's lines scroll inside it (globals.css, .talk:not(.imagine)): a new line or wait note brings the newest into view.
  const transcriptRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = transcriptRef.current; if (el) el.scrollTop = el.scrollHeight; }, [history.length, busy, drawingTalk, voiceWait, inner]);
  async function drawTalk(turns: Turn[], line: string, auto: boolean, at = -1) {
    const p = profileRef.current, sc = scene;
    if (!p || !sc.conversation || (auto && drawingRef.current > 0)) return;
    if ((p.vars[book.id]?.pictures ?? 0) >= PICTURES) { if (!auto) softNote("That is every picture this book can hold. They are kept for you."); return; }
    const who = sc.conversation.character, token = runRef.current;
    const said = turns.slice(Math.max(0, turns.map((t) => t.role).lastIndexOf("player") + 1)).filter((t) => t.role !== "player");
    const beat = said.slice(-4).map((t) => ({ who: t.role === "narration" ? "narrator" : who, text: t.text }));
    const seen = [...said].reverse().find((t) => t.role === "narration")?.text ?? said.at(-1)?.text ?? "";
    if (!seen && !line) return;
    drawingRef.current++;
    const n = ++talkAsked.current;
    if (!auto) setDrawingTalk(at); // a sure picture shows its wait; the reader's quick no would only flash it
    try {
      const marks = (p.marks?.[book.id] ?? []).map((m) => m.what);
      const res = await fetch("/api/picture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, sceneId: sc.id, auto, line: line || undefined, beat, marks, lastShot: talkShot.current || undefined, text: `${line ? `She has just done or said this: ${line.replace(/\*/g, "")} ` : ""}${seen}` }), signal: AbortSignal.timeout(95_000) });
      if (res.status === 204) return; // nothing new to see: the picture stays
      if (res.status === 429) { const why = await res.json().catch(() => ({})); if (token === runRef.current) softNote(why.reason === "pictures" ? `Today's ${why.cap ?? 125} pictures are all drawn; more come tomorrow. The talk carries on.` : "No more pictures today. The story carries on.", 7000); return; }
      if (res.status === 422) { if (!auto && token === runRef.current) softNote("The picture service will not draw this moment. The talk carries on.", 7000); return; }
      if (!res.ok) throw new Error(String(res.status));
      const picture = await res.blob();
      if (token !== runRef.current || n < talkUp.current) return;
      talkUp.current = n;
      talkShot.current = res.headers.get("X-Shot") ?? "";
      showPicture(picture);
      keepLine(book.id, sc.id, "(game)", `talk picture ${auto ? "drawn after the answer" : "asked for"}: ${(line || seen).slice(0, 160)}`);
      commit(wearState(applyEffect(profileRef.current ?? p, book.id, { vars: { pictures: 1 } }), book.id, namesIn(res.headers.get("X-Undressed")), namesIn(res.headers.get("X-Dressed"))));
    } catch {
      if (!auto && token === runRef.current) softNote("The picture did not come out right. Tap Draw this to try again.");
    } finally {
      drawingRef.current--;
      if (!auto) setDrawingTalk(null);
    }
  }

  /** Ask the character to answer what she just said (also used by Retry, without repeating her line). */
  async function respond(hist: Turn[], line: string, intent?: string, pre?: Promise<Ask>) {
    const sc = scene;
    if (!sc.conversation) return;
    const token = runRef.current;
    setNetError(null);
    retryRef.current = null;
    setBusy(true);
    // A tapped offer whose reply was written while she read: use it (its voice is made now, with its mood);
    // if that pre-write failed, ask live as always.
    const ready = pre ? await pre : undefined;
    const r: Ask = ready && !("error" in ready) ? { reply: ready.reply, later: Promise.resolve(null) } : await askAI(sc.id, "talk", line, hist, intent);
    if (token !== runRef.current) return;
    const who = sc.conversation.character;
    // A reply with no spoken line is a failed reply, asked again, never a crash (the robot player, 2026-11-29: an answer
    // without "dialogue" stopped the talk on splitSpeakers).
    if ("error" in r || typeof r.reply?.dialogue !== "string") {
      const why = "error" in r ? r.error : "server";
      setBusy(false);
      setTalkFailed(true);
      if (why !== "offline") setNetError(describeFailure(why)); // offline: the story's choices are on screen instead
      retryRef.current = () => void respond(hist, line, intent);
      return;
    }
    const reply = r.reply;
    setTalkFailed(false);
    const extra: Turn[] = reply.narration ? [{ role: "narration", text: reply.narration }] : [];
    const v = await deliver(reply.dialogue, who, token, hist, extra, reply.voice, undefined, r.later, reply.mood);
    if (token !== runRef.current) return;
    if (reply.mood) setMood(reply.mood);
    if (reply.inner_thought) {
      setInner(reply.inner_thought); // stays until she answers, or taps it away
    }
    // Consequences: her words change the story. Apply fired consequences, the speaker's feelings and memory together.
    let p = profileRef.current;
    if (p) {
      for (const tag of reply.consequences ?? []) {
        const c = sc.conversation.consequences?.[tag];
        if (!c) continue;
        p = applyConsequence(p, book.id, who, tag, c);
        // In a talk the world's answer joins the talk itself, under the line that caused it (owner's play, 2026-11-27:
        // floating at the top, "Burgess orders the wards doubled" was drawn over Burgess's own words).
        if (c.ripple) { const said = c.ripple; setHistory((h) => [...h, { role: "narration", text: said }]); }
      }
      p = adjustRelation(p, who, reply.trust_delta ?? 0, reply.fear_delta ?? 0);
      p = remember(p, reply.memory_note);
      // Her line and the answer it got, kept for whoever she was talking to (and anyone the talk names as listening).
      if (line?.trim()) p = witness(p, book.id, sc, [who, ...(sc.conversation.watchers ?? [])], line, `${sc.conversation.name ?? nameOf(who)} answered: ${reply.dialogue}`);
      commit(p);
    }
    // Her words decided the scene: let the character finish speaking, then the story moves on.
    const c = reply.decision ? sc.choices?.find((x) => x.id === reply.decision) : undefined;
    setOffers(c ? [] : reply.offers ?? []);
    setAsked(!c && !!reply.ask);
    // The talk exactly as it now stands on screen (what deliver showed), so a pre-written reply sees what a live one would.
    const shown: Turn[] = [...hist, ...extra, ...splitSpeakers(reply.dialogue, sc.conversation.speakerNames).map((s) => ({ role: "character" as const, text: s.text, who: s.name }))];
    if (!c && reply.offers?.length) prewrite(sc.id, shown, reply.offers, token, v.started);
    // A talk that ends on a freeze-frame (scene.crisis) stands still after the answer to her line before the last.
    const freeze = !c && !!sc.crisis && sc.conversation.maxTurns > 0 && hist.filter((t) => t.role === "player").length >= sc.conversation.maxTurns - 1;
    // Something new to see in what she did and what came back: a picture follows (the reader on the server decides).
    // An act she wrote in *asterisks* is always drawn, as in free play; anything else goes to the reader first.
    if (!c && !freeze && line?.trim()) void drawTalk(shown, line, !line.includes("*"));
    if (c) {
      setBusy(true); // her next line cannot be lost while the scene is about to move on
      // The character finishes speaking before the story moves on (owner, 2026-11-18: "npc haven speak finish it got
      // cut off to next scene"): a voice still being made is waited for (the voice server gives up at 30 s), then
      // heard to its end. It used to be cut at the reading time plus ten seconds, however late it had started.
      const began = await Promise.race([v.started.then(() => true), v.ended.then(() => true), sleep(32_000).then(() => false)]);
      if (began) await Promise.race([v.ended, sleep(90_000)]);
      await waitUnpaused();
      await sleep(700);
      if (token === runRef.current) void choose(c);
    } else if (freeze) {
      // A talk that ends on a freeze-frame (scene.crisis): when the character has answered her line before the one
      // that must decide, the moment stands still, and she answers with her thumbs, or hesitates.
      setBusy(true);
      const began = await Promise.race([v.started.then(() => true), v.ended.then(() => true), sleep(32_000).then(() => false)]);
      if (began) await Promise.race([v.ended, sleep(90_000)]);
      await waitUnpaused();
      await sleep(500);
      if (token !== runRef.current) return;
      setBusy(false);
      setOffers([]);
      setAsked(false);
      setPhase("choose");
    }
  }

  /** Offline, her tapped answer is still heard: it shows as her line in the talk, a beat passes with the character
   *  listening, then the story answers with what the book wrote for that road (owner, 2026-11-09: keep it reactive). */
  function answerOffline(c: Choice) {
    if (busy || picked) return;
    setPicked(true);
    setInner(null);
    stopAllVoices();
    feel("tap");
    setHistory((h) => [...h, { role: "player", text: c.text }]);
    logLine("You", c.text);
    const token = runRef.current;
    setTimeout(() => { if (token === runRef.current) void choose(c); }, 1400);
  }

  /** Her line (typed, or a tapped idea; a tapped exit carries its id as intent) goes to the character. */
  function send(line: string, intent?: string) {
    if (!line || busy || !scene.conversation) return;
    if (SEX_HARM.test(line)) { keepLine(book.id, scene.id, "(game)", `declined (sexual harm): ${line}`); setInput(line); return softNote(DECLINED, 7000); }
    // Her own words that are one of the scene's ways out, word for word, are that way out, as if tapped (owner,
    // 2026-11-23: she typed "No. I'm going home." and was then asked to tap "No. I'm going home.").
    const plain = (t: string) => t.replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
    intent ??= scene.choices?.find((c) => Object.hasOwn(scene.conversation?.exits ?? {}, c.id) && plain(c.text) === plain(line))?.id;
    setInput("");
    setShowOptions(false);
    setOffers([]);
    setAsked(false);
    setTip(false);
    setInner(null);
    inputRef.current?.blur(); // drop the phone keyboard so the reaction loop is visible
    stopAllVoices();
    const hist: Turn[] = [...history, { role: "player", text: line }];
    setHistory(hist);
    logLine("You", line);
    const w = prewritten.current;
    prewritten.current = null;
    const pre = !intent && w && w.token === runRef.current && w.size === history.length ? w.map.get(line) : undefined;
    void respond(hist, line, intent, pre);
  }

  /**
   * While she reads, write the character's reply to each of the three offers (words only, the same request a tap
   * would make), so a tapped offer answers at once; its voice is made only if she taps it. Starts once the current
   * line's voice is playing, so the pre-writes never crowd that voice out at the gateway (owner, 2026-11-06).
   */
  function prewrite(sid: string, shown: Turn[], offers: string[], token: number, after: Promise<void>) {
    const map = new Map<string, Promise<Ask>>();
    const w = { token, size: shown.length, map };
    prewritten.current = w;
    void after.then(() => {
      offers.slice(0, 3).forEach((o, i) => {
        map.set(o, sleep(i * 400).then(() =>
          prewritten.current === w && token === runRef.current
            ? askAI(sid, "talk", o, [...shown, { role: "player", text: o }], undefined, true)
            : ({ error: "server" } as const)));
      });
    });
  }

  // The clock on a timed talk: it starts when the character has spoken and she is free to answer, stops the moment she
  // sends a line, and when it runs out the scene takes its timeout exit.
  // A talk against the clock (the Oldest Game): after the character's line she has so long to answer, or the scene
  // takes its timeout exit (the loss the book already wrote). The line over the box is drawn from the same facts.
  const timeoutExit = useMemo(() => {
    const to = scene.conversation?.timeout;
    const last = history[history.length - 1];
    const exit = to ? scene.choices?.find((c) => c.id === to.exit) : undefined;
    return phase === "talk" && !busy && to && exit && last && last.role !== "player" ? { exit, within: to.within } : null;
  }, [phase, busy, history, scene]);
  // The talk's clock waits under the menu, on hold and behind another app (audit, 2026-11-25: the Oldest Game was lost
  // to a phone call).
  useClock(timeoutExit?.within ?? 0, !!menu || onHold, () => { if (timeoutExit) void choose(timeoutExit.exit); }, [timeoutExit], !timeoutExit);

  // ---------- pause menu ----------
  function pauseAll() {
    if (!pausedRef.current) {
      pausedRef.current = true;
      const media: HTMLMediaElement[] = [...playing.current, ...sfxPlaying.current];
      if (musicRef.current.a && !musicRef.current.a.paused) media.push(musicRef.current.a);
      if (ambRef.current.a && !ambRef.current.a.paused) media.push(ambRef.current.a);
      document.querySelectorAll("video").forEach((v) => { if (!v.paused) media.push(v); });
      media.forEach((m) => m.pause());
      pausedMedia.current = media;
      if ("speechSynthesis" in window) window.speechSynthesis.pause();
    }
  }
  function resumeAll() {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    // Back from a locked screen or another app: the phone may have put the voice mixer to sleep, and only phones with the
    // keep-awake lock woke it again (voices would play unheard). Her tap to carry on wakes it.
    if (mixer.current && mixer.current.state !== "running" && mixer.current.state !== "closed") void mixer.current.resume().catch(() => undefined);
    // Only what is still alive: a voice she skipped while paused is over, and must not speak again (audit, 2026-11-25).
    const alive = (m: HTMLMediaElement) => m instanceof HTMLVideoElement || m === musicRef.current.a || m === ambRef.current.a || playing.current.has(m as HTMLAudioElement) || sfxPlaying.current.has(m as HTMLAudioElement);
    pausedMedia.current.filter(alive).forEach((m) => void m.play().catch(() => undefined));
    pausedMedia.current = [];
    if ("speechSynthesis" in window) window.speechSynthesis.resume();
    resumeWaiters.current.splice(0).forEach((r) => r());
  }
  function openMenu(view: MenuView = "main") {
    pauseAll();
    setMenu(view);
  }
  function closeMenu() {
    stopReplay();
    setMenu(null);
    setSyncNote(null);
    if (!onHoldRef.current) resumeAll(); // paused from the drawer: closing the menu leaves it paused
  }
  /** The drawer's Play/Pause: stops voices, music, sounds and clips where they are, with nothing over the picture. */
  function togglePause() {
    const hold = !onHoldRef.current;
    onHoldRef.current = hold;
    setOnHold(hold);
    if (hold) pauseAll(); else resumeAll();
  }
  /** The drawer's fast forward: 1x, 1.5x, 2x for narration, voices, clips and cards (pitch kept). */
  function cycleSpeed() {
    const next = speedRef.current >= 2 ? 1 : speedRef.current + 0.5;
    speedRef.current = next;
    setSpeed(next);
    setPref("speed", String(next));
    playing.current.forEach((a) => { a.playbackRate = next; });
    document.querySelectorAll("video.film").forEach((v) => { (v as HTMLVideoElement).playbackRate = next; });
  }
  function toggleDrawer() {
    setDrawer((o) => { setPref("drawer", o ? "closed" : "open"); return !o; });
  }
  function jump(to: string) {
    onHoldRef.current = false; // a new place starts playing, even if the drawer had paused the old one
    setOnHold(false);
    closeMenu();
    goTo(to);
  }
  function playAgain() {
    // Only this book starts again: the other books keep their place and what was done in them.
    commit(restartBook(profileRef.current ?? newProfile(), book.id, book.start));
    jump(book.start);
  }
  /** Every book forgotten on this phone, then the library as on a first visit (loaded whole, so nothing kept in
   *  memory can write the old save back). */
  function eraseAll() {
    if (syncTimer.current) clearTimeout(syncTimer.current);
    stopAllVoices();
    eraseProfile();
    eraseLines(); // her recent and heard lines in every book go too
    window.location.assign("/");
  }
  /** Developer: leave this scene now for the one that follows it, without answering or choosing. Nothing is earned or
   *  lost on the way: no choice's effects are applied, so a later scene that reads this scene's choice sees none. */
  function devSkip() {
    const sc = book.scenes[sceneId], p = profileRef.current;
    const open = (sc.choices ?? []).find((c) => !c.requires || (p && meets(p, book.id, c.requires)));
    const to = route(p, book.id, sc) ?? (open ? route(p, book.id, open) : undefined) ?? order[order.indexOf(sceneId) + 1];
    if (to && book.scenes[to]) jump(to);
    else softNote("Developer: this is the last scene of the book.");
  }
  /** Developer: back to the scene she came from (the road actually played; with none, the scene before in the book). */
  function devBack() {
    const to = trail.current.pop() ?? order[order.indexOf(sceneId) - 1];
    if (!to || !book.scenes[to]) { softNote("Developer: this is the first scene of the book."); return; }
    backing.current = true;
    jump(to);
  }
  /** The end of a book leads straight on to the next one, with no walk back through the library. */
  function onward(id: string) {
    try { sessionStorage.setItem("lod.enter", id); } catch { /* private mode: the next book shows its own gate */ }
    router.push(`/play/${id}`);
  }
  /** A dead end: back to an earlier scene with her state as it was when she first arrived there. */
  function retryFrom(to: string) {
    retried.current = to;
    restoreCheckpoint(to);
    jump(to);
  }
  /** Her state as it was when she first arrived at this scene (a dead end's retry point or a chapter opening). */
  function restoreCheckpoint(at: string) {
    const p = profileRef.current;
    const cp = p?.checkpoints?.[`${book.id}:${at}`];
    if (p && cp) commit({ ...p, traits: { ...cp.traits }, relics: [...cp.relics], flags: { ...p.flags, [book.id]: { ...cp.flags } }, vars: { ...p.vars, [book.id]: { ...cp.vars } }, relations: structuredClone(cp.relations), echoes: [...cp.echoes], journal: [...cp.journal], ...(cp.memory ? { memory: [...cp.memory] } : {}), ...(cp.recall ? { recall: { ...(p.recall ?? {}), [book.id]: [...cp.recall] } } : {}) });
  }
  /** Restart a chapter (or go back to an earlier one): what she did since it opened is undone. */
  function restartAt(id: string) {
    restoreCheckpoint(id);
    jump(id);
  }
  async function makeCode() {
    const p = profileRef.current;
    if (!p) return;
    setSyncNote("Making your code…");
    try {
      const res = await fetch("/api/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: p.syncCode, profile: p }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      commit({ ...p, syncCode: j.code });
      setSyncNote(null);
    } catch {
      setSyncNote(navigator.onLine ? "Could not reach the cloud save. Try again in a moment." : "No internet connection. Connect, then try again.");
    }
  }
  async function loadCode(raw: string) {
    setSyncNote("Looking for your story…");
    try {
      const res = await fetch(`/api/save?code=${encodeURIComponent(raw.trim())}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      const loaded = { ...newProfile(), ...(j.profile as Profile), syncCode: j.code };
      commit(loaded);
      setSyncNote(null);
      setCodeInput("");
      return resumeAt(loaded, book);
    } catch (e) {
      const msg = (e as Error).message;
      setSyncNote(!navigator.onLine ? "No internet connection. Connect, then try again." : /^[A-Z][^<{]*[.!]?$/.test(msg) && msg.length < 80 ? msg : "No save found for that code. Check it and try again.");
      return null;
    }
  }

  // ---------- lifecycle ----------
  // Load the saved profile and resume position once.
  useEffect(() => {
    const p = refile(loadProfile(), book);
    // Test-play from the Developer menu (/play/<book>?from=<scene>) starts at that scene, even in a book still being built.
    const from = new URLSearchParams(window.location.search).get("from");
    if (from && book.scenes[from]) setSceneId(from);
    else setSceneId(resumeAt(p, book));
    // Heard lines; a save from before they were kept counts what she reached before as heard, all but where she is now.
    const kept = loadHeard(book.id);
    // Coming back to the scene she left (play as her, 2026-12-02: the fog's opening twelve times in five days, and her
    // talk with Miss Forcible gone each time): a lead-in she has heard to its end plays only its last few lines, as after
    // a dead end, and the talk she was in comes back as she left it.
    if (!from && kept) {
      const here = resumeAt(p, book), sc = book.scenes[here];
      // (a line that plays only on some roads, or a mark, may never have been heard: it does not count)
      const always = sc?.beats.filter((b) => b.text && !b.if && !b.unless && !b.mark) ?? [];
      if (always.length && always.every((b) => kept.has(lineId(b.text!)))) retried.current = here;
      try { const t = JSON.parse(localStorage.getItem(`lod.talk.${book.id}`) ?? "null") as { scene?: string; history?: Turn[] } | null; if (t?.scene === here && t.history?.length) keptTalk.current = { scene: here, history: t.history }; } catch { /* none kept */ }
    }
    if (kept) heard.current = kept;
    else {
      const here = resumeAt(p, book);
      const reached = visitedIn(p, book.id).filter((id) => id !== here).map((id) => book.scenes[id]).filter(Boolean);
      heard.current = new Set(beatsOf(reached).filter((b) => b.text && !b.if && !b.unless).map((b) => lineId(b.text!)));
      saveHeard(book.id, heard.current);
    }
    profileRef.current = p;
    setProfile(p);
    // The books open in order: reached by a bookmark or a typed address before the book before it is finished, the page
    // says so instead of opening (a test-play from the Developer menu, and the owner's code, always open it).
    if (!from && !developerOn() && !bookOpenFor(p, book.id, before)) setSealedBy(before ? { part: before.part, title: before.title } : null);
  }, [book, before]);

  // The developer's skip button follows the Developer menu's lock: read again each time a menu opens or closes.
  useEffect(() => {
    const t = setTimeout(() => { try { setDevOn(sessionStorage.getItem("lod.devUnlocked") === "1"); } catch { setDevOn(false); } }, 0);
    return () => clearTimeout(t);
  }, [menu]);

  // A reply that takes a while gets a reassuring word, so a wait never looks like a freeze.
  useEffect(() => {
    if (!busy) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [busy]);

  // A tab left open keeps running the old game; when a newer version is live, say so and offer to update.
  useEffect(() => {
    if (BUILD_ID === "dev") return;
    const check = () => {
      void fetch("/api/version", { cache: "no-store" }).then((r) => r.json()).then((j: { id?: string }) => {
        if (j.id && j.id !== "dev" && j.id !== BUILD_ID) setUpdateReady(j.id);
      }).catch(() => undefined);
    };
    check();
    const every = setInterval(check, 5 * 60_000);
    const onShow = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { clearInterval(every); document.removeEventListener("visibilitychange", onShow); };
  }, []);

  // Comfort settings from this phone.
  useEffect(() => {
    setTextScale(Number(pref("textScale", "1")) || 1);
    const on = pref("music", "on") !== "off";
    setMusicOn(on);
    musicOnRef.current = on;
    const sp = Number(pref("speed", "1"));
    speedRef.current = sp === 1.5 || sp === 2 ? sp : 1;
    setSpeed(speedRef.current);
    setDrawer(pref("drawer", "open") !== "closed");
    const vib = pref("vibrate", "on") !== "off";
    phoneVoiceRef.current = pref("phoneVoice", "off") === "on";
    setPhoneVoiceOn(phoneVoiceRef.current);
    setVibrateOn(vib);
    vibrateRef.current = vib;
    const fx = pref("sfx", "on") !== "off";
    setSfxOn(fx);
    sfxOnRef.current = fx;
    const level = (k: string) => Math.min(1, Math.max(0, Number(pref(k, "1"))));
    const v = { voice: level("volVoice"), music: level("volMusic"), sfx: level("volSfx") };
    volRef.current = v;
    setVol(v);
  }, []);

  // The gate breathes: the opening scene's ambience plays softly under the title (the title page's tap has already
  // unlocked sound) and fades as the story begins, so the book is never a silent page of words (owner, 2026-11-04).
  useEffect(() => {
    if (started) return;
    const id = book.scenes[book.start]?.ambience;
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (!id || !active || !sfxOnRef.current) return;
    // A mixer closed by an earlier unmount (dev strict mode, or a return to the page) is no mixer at all.
    if (mixer.current?.state === "closed") mixer.current = null;
    try { mixer.current ??= new AudioContext(); } catch { /* no Web Audio */ }
    const a = remoteAudio(media(`${book.id}/audio/ambience/${id}.mp3`));
    a.loop = true;
    a.volume = 0;
    attach(mixer.current, a);
    setLevel(a, 0);
    void a.play().then(() => fadeTo(a, AMB_VOLUME * volRef.current.sfx, 3000)).catch(() => undefined);
    return () => { void fadeTo(a, 0, 1500).then(() => { a.pause(); releaseAudio(a); }); };
  }, [started, book]);

  // Online and offline are shown as they happen.
  useEffect(() => {
    const read = () => setOffline(!navigator.onLine);
    read();
    // Said as it happens, so she knows why the talks change (owner, 2026-11-09: tell her offline is not AI-driven).
    const lost = () => { read(); softNote("Offline. The story carries on from this phone, but the characters cannot answer in their own words: conversations become choices until you are back online.", 12_000); };
    const back = () => { read(); setTalkFailed(false); softNote("Back online. The characters answer in their own words again."); };
    window.addEventListener("online", back);
    window.addEventListener("offline", lost);
    return () => { window.removeEventListener("online", back); window.removeEventListener("offline", lost); };
  }, []);

  // The first tap starts the current scene; coming back to a saved story opens with "Previously...".
  const resumeFrom = useRef<string | null>(null);
  useEffect(() => {
    if (!started) return;
    const token = ++runRef.current;
    void (async () => {
      const id = resumeFrom.current ?? sceneId;
      // After days away, a letter from someone she met waits first, in their voice (owner, 2026-10-28).
      const l = letterAsk.current ? await Promise.race([letterAsk.current, sleep(9000).then(() => null)]) : null;
      letterAsk.current = null;
      if (l && token === runRef.current) {
        const p = profileRef.current;
        if (p) commit({ ...p, lettersRead: Date.now() });
        setLetter({ from: l.from, text: l.text });
        const closed = new Promise<void>((r) => (letterClosed.current = r));
        speakAll([{ text: l.text }], l.character);
        await closed;
        letterClosed.current = null;
        stopAllVoices();
        setLetter(null);
        if (token !== runRef.current) return;
      }
      const lines = (profileRef.current?.journal ?? []).filter((j) => { const s = book.scenes[j.scene]; return !!s && (s.recap ?? s.title) === j.recap; }).slice(-3).map((j) => j.recap);
      if (id !== book.start && lines.length) {
        setRecap(lines);
        let skipRes!: () => void;
        const skipped = new Promise<void>((r) => (skipRes = r));
        skipRef.current = skipRes;
        setSkippable(true);
        await Promise.race([pausableSleep(RECAP_MS, () => pausedRef.current), skipped]);
        setRecap(null);
        if (token !== runRef.current) return;
      }
      if (id !== sceneId) setSceneId(id);
      void playScene(id, token);
    })();
    return () => { runRef.current++; stopAllVoices(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  // Music follows the scene; a scene without a track keeps the previous one, "none" stops it. While a clock runs on her
  // (a timed game, a duel, a talk against the clock) the danger track plays instead, and the scene's comes back after.
  const dangerNow = danger || (phase === "talk" && !!scene.conversation?.timeout);
  const wantedTrack = dangerNow ? DANGER : beatMusic ?? scene.music ?? calmTrack.current;
  useEffect(() => {
    if (!started) return;
    const m = musicRef.current;
    const next = wantedTrack === "none" ? null : wantedTrack ?? null;
    if (next !== DANGER) calmTrack.current = next;
    if (next === m.track) return;
    const sharp = next === DANGER || m.track === DANGER; // danger cuts in and out fast
    const old = m.a;
    if (old) void fadeTo(old, 0, sharp ? 350 : FADE_MS).then(() => { old.pause(); releaseAudio(old); });
    m.track = next;
    m.a = null;
    if (!next) return;
    const a = remoteAudio();
    a.loop = true;
    a.volume = 0;
    attach(mixer.current, a);
    m.a = a;
    // From the phone's saved copy when it has one (the loading page put it there), else streamed.
    void fromPhone(a, assetUrl("music", next)).then(() => {
      if (m.a !== a) return; // the scene moved on before the track arrived
      a.play().then(() => void fadeTo(a, bedTarget(), sharp ? 450 : FADE_MS)).catch(() => { /* missing track or blocked: silence */ });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedTrack, started]);

  // Ambience belongs to a place: it plays only where the scene (or a beat) names it, and cross-fades between places.
  const wantedAmb = beatAmb ?? scene.ambience ?? null;
  useEffect(() => {
    if (!started) return;
    const m = ambRef.current;
    const next = wantedAmb === "none" ? null : wantedAmb;
    if (next === m.id) return;
    const old = m.a;
    if (old) void fadeTo(old, 0, 1500).then(() => { old.pause(); releaseAudio(old); });
    m.id = next;
    m.a = null;
    if (!next) return;
    const a = remoteAudio();
    a.loop = true;
    a.volume = 0;
    attach(mixer.current, a);
    m.a = a;
    void fromPhone(a, media(`${book.id}/audio/ambience/${next}.mp3`)).then(() => {
      if (m.a !== a) return;
      a.play().then(() => void fadeTo(a, ambTarget(), 2000)).catch(() => { /* missing bed or blocked: silence */ });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedAmb, started]);

  // Keep the screen awake while the story plays: long clips and narration go by with no touches,
  // and a phone that dims mid-scene breaks the spell. The phone drops the lock whenever the page is
  // hidden, so it is asked for again each time the game comes back into view.
  useEffect(() => {
    if (!started || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const hold = async () => {
      if (document.visibilityState === "visible") void mixer.current?.resume().catch(() => {});
      if (gone || document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try { lock = await navigator.wakeLock.request("screen"); } catch { /* low battery or not allowed: the phone may dim as usual */ }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release().catch(() => {});
    };
  }, [started]);

  // Stop the bed when leaving the page, and let the phone have its audio mixer back.
  useEffect(() => () => { musicRef.current.a?.pause(); ambRef.current.a?.pause(); void mixer.current?.close().catch(() => undefined); }, []);

  // The story waits when it cannot be watched: the app sent to the background, or the phone turned upright
  // (bug audit, 2026-10-28: narration played on behind other apps and behind the "turn your phone" card).
  useEffect(() => {
    if (!started) return;
    // On an ending page no menu opens, but its music must not play on behind another app (audit, 2026-11-25): the beds
    // wait while the page is hidden and come back with it.
    let held: HTMLMediaElement[] = [];
    const away = () => {
      if (phase !== "end") { if (document.visibilityState === "hidden" && !pausedRef.current) openMenu(); return; }
      if (document.visibilityState === "hidden") { held = [musicRef.current.a, ambRef.current.a].filter((m): m is HTMLAudioElement => !!m && !m.paused); held.forEach((m) => m.pause()); }
      else { held.forEach((m) => void m.play().catch(() => undefined)); held = []; }
    };
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, phase]);
  useEffect(() => {
    if (started && vp.phonePortrait && !upright && !pausedRef.current && phase !== "end") openMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vp.phonePortrait, started]);

  // A held Skip ends with its stretch: the button goes, and so does the hold (it would skip the next stretch).
  useEffect(() => {
    if (skippable) return;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    pressing.current = false;
    setHolding(false);
  }, [skippable]);

  // On a computer, the talk box is ready for her next line as soon as the character has answered.
  useEffect(() => {
    if (phase === "talk" && !busy && !vp.touch) inputRef.current?.focus();
  }, [phase, busy, vp.touch]);

  // The pause menu: Escape goes back (or closes it), and the keyboard lands on its first button.
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu || menu === "dev") return;
    menuRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { if (menu === "main") closeMenu(); else { stopReplay(); setMenu("main"); } } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);
  // Recent lines open on the newest line.
  useEffect(() => { if (menu === "lines") linesRef.current?.lastElementChild?.scrollIntoView({ block: "end" }); }, [menu]);
  /** Recent lines: hear one line again. A recorded line plays from the phone's copy (or its file); a character's line
   *  is asked for again. Only one plays; the story stays paused under the menu. */
  const hearAgain = async (l: Said, i: number) => {
    const again = hearing === i;
    stopReplay();
    if (again) return;
    const seq = replaySeq.current;
    setHearing(i);
    let src: string | null = null, url: string | undefined;
    try {
      if (l.file) { url = await audioUrl(lineUrl(l.text)).catch(() => undefined); src = url ?? lineUrl(l.text); }
      else if (l.voice) { const v = await fetchVoice(l.text, l.voice.character, l.voice.speaker); if (v instanceof Blob) src = url = URL.createObjectURL(v); }
    } catch { /* told below */ }
    if (seq !== replaySeq.current) { if (url) URL.revokeObjectURL(url); return; }
    if (!src) { setHearing(null); return softNote("That line cannot be heard again just now."); }
    // Through the mixer like every voice: an iPhone ignores an element's own volume (audit, 2026-11-25).
    const a = remoteAudio(src);
    attach(mixer.current, a);
    setLevel(a, volRef.current.voice);
    replay.current = { a, url };
    const done = () => { if (replay.current?.a === a) stopReplay(); };
    const lost = () => { if (replay.current?.a !== a) return; stopReplay(); softNote("That line cannot be heard again just now."); };
    a.onended = done;
    a.onerror = lost;
    void a.play().catch(lost);
  };

  // A picture drawn in the talk replaces the speaker's loop: the loop would cover it (2026-11-23).
  const talker = phase === "talk" && !layers[layers.length - 1]?.drawn ? scene.conversation?.character : undefined;
  // A talk can have its own loops (Neverwhere: one per scene, so the set behind the speaker matches the scene).
  const loopKey = scene.conversation?.loop ?? talker;
  const reactFor = (m: string) => (talker ? media(`${book.id}/react/${loopKey}-${m}.mp4`) : undefined);
  // Prefer the exact mood, then neutral; if neither exists, the scene's last frame stays on screen.
  // Two layers: the listening loop (mood, else neutral) and the talking loop, which cross-fades in while the voice is
  // audible. A character with only a talking loop keeps it on screen, held still, between lines.
  const okSrc = (u?: string) => (u && !reactMissing[u] ? u : undefined);
  const restSrc = okSrc(reactFor(mood)) ?? okSrc(reactFor("neutral"));
  const talkSrc = okSrc(reactFor("talking"));
  const missReact = (u: string) => setReactMissing((m) => ({ ...m, [u]: true }));
  // With no connection the characters cannot answer: the talk offers the scene's own choices instead (owner, 2026-11-09).
  const noTalk = offline || talkFailed;
  const pictures = profile?.vars[book.id]?.pictures ?? 0;
  const lastMine = [...history].reverse().find((t) => t.role === "player")?.text ?? "";
  const bookOnPhone = !!savedBook && savedBook.done >= savedBook.all && !savedBook.missing;
  // Choices closed off by earlier events are hidden (and the AI cannot steer to them either).
  const options = useMemo(() => (scene.choices ?? []).filter((c) => !profile || meets(profile, book.id, c.requires)), [scene, profile, book.id]);
  // Ideas: questions first, then the lines that decide the scene; never the same words twice.
  const ideas = useMemo(() => {
    const seen = new Set<string>();
    const out: { text: string; intent?: string }[] = [];
    for (const c of options) seen.add(norm(c.text));
    for (const q of scene.conversation?.suggestions ?? []) {
      const k = norm(q);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ text: q });
    }
    return [...out, ...options.map((c) => ({ text: c.text, intent: c.id }))];
  }, [options, scene]);
  // A choice made with her hand, when both of its choices are open to her (else the ordinary buttons).
  const holdChoice = scene.holdChoice && options.some((o) => o.id === scene.holdChoice!.hold) && options.some((o) => o.id === scene.holdChoice!.release) ? scene.holdChoice : undefined;
  // A freeze-frame: on each side the first answer open to her, and what hesitating amounts to (else the ordinary buttons).
  const crisis = useMemo(() => {
    const cr = scene.crisis;
    if (!cr) return undefined;
    const [a, b] = cr.sides.map((ids) => ids.map((id) => options.find((o) => o.id === id)).find((c) => !!c));
    const late = options.find((o) => o.id === cr.late);
    return a && b && late ? { a, b, late, froze: cr.froze, within: cr.within ?? 10_000 } : undefined;
  }, [scene, options]);
  const frozen = phase === "choose" && !!crisis && !holdChoice;
  // Hide the words (owner, 2026-11-23: "I dont get to hide all messages and text. I cant see the full scene picture as
  // its covered with text!"): one tap clears everything that floats over the picture, a tap anywhere brings it back.
  // It holds only where it was asked for: when the scene or its part moves on, the words come back by themselves; and
  // never while she must answer in time (the freeze), in the menu, or at an ending.
  const [clearAt, setClearAt] = useState<string | null>(null);
  const here = `${scene.id}|${phase}`;
  const bare = clearAt === here && !menu && !frozen && phase !== "end";
  // A freeze-frame holds its breath: the music sinks under a heartbeat until she answers (or hesitates).
  useEffect(() => {
    if (!frozen) return;
    duck();
    if (book.sounds?.sfx?.heartbeat) playSfx("heartbeat");
    return () => unduck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frozen]);
  // While she types (a talk, or free play) or plays a game, the playback drawer stays folded to its tab unless she peeks:
  // open, it sat on "Your turn" and the story's words in free play, and on the spot to find in the 2.4 search game (the
  // robot player, 2026-11-29; "find spots always on screen").
  const deckOpen = phase === "talk" || phase === "imagine" || !!gesture ? peek : drawer;
  const speakerName = scene.conversation ? scene.conversation.name ?? nameOf(scene.conversation.character) : "";
  const fx = beatFx ?? scene.fx;
  const chapters = useMemo(() => order.filter((id) => book.scenes[id].episodeTitle), [order, book]);
  // Where she is: this chapter's scenes in story order, and which of them is playing ("scene 3 of 7").
  const chapterId = chapterOf(sceneId);
  const chapterList = useMemo(() => {
    const i = order.indexOf(chapterId);
    const out: string[] = [];
    for (let j = Math.max(0, i); j < order.length; j++) {
      if (j > i && book.scenes[order[j]].episodeTitle) break;
      out.push(order[j]);
    }
    return out;
  }, [chapterId, order, book]);
  const sceneNo = chapterList.indexOf(sceneId) + 1;
  const chapterTitleNow = book.scenes[chapterId]?.episodeTitle ?? book.title;
  // Every scene of the book in order, under its chapter, for the Developer bar's list.
  const devGroups = useMemo(() => {
    const out: { head: string; title: string; ids: string[] }[] = [];
    for (const id of order) {
      const t = book.scenes[id].episodeTitle;
      if (t || !out.length) out.push({ head: id, title: t ?? "Opening", ids: [] });
      out[out.length - 1].ids.push(id);
    }
    return out;
  }, [order, book]);
  /** Ask before something that cannot be undone. */
  const ask = (c: Confirm) => { setConfirmBox(c); setMenu("confirm"); };
  /** Every menu page has the same top row: its name, and one close that always resumes the story. */
  const menuHead = (title: string) => (
    <div className="menu-head">
      <h2>{title}</h2>
      <button className="menu-x" aria-label="Close the menu and carry on" title="Close (Esc)" onClick={closeMenu}>×</button>
    </div>
  );

  const skipDown = () => {
    if (!skipRef.current) return;
    pressing.current = true;
    holdFired.current = false;
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      // Only while still held on a live Skip: if the stretch ended under her finger, the next one must not be skipped.
      if (!pressing.current || !skipRef.current) return;
      holdFired.current = true;
      setHolding(false);
      skipAllRef.current = true;
      skipRef.current?.();
    }, HOLD_SKIP_MS);
  };
  const skipUp = () => {
    if (!pressing.current) return;
    pressing.current = false;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setHolding(false);
    if (!holdFired.current) skipRef.current?.();
  };
  const skipCancel = () => {
    if (!pressing.current) return;
    pressing.current = false;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setHolding(false);
  };
  const toggleMusic = () => {
    const on = !musicOnRef.current;
    musicOnRef.current = on;
    setMusicOn(on);
    setPref("music", on ? "on" : "off");
    // Off means paused, not only quiet, so the bed truly stops whatever the phone does with levels.
    const a = musicRef.current.a;
    if (a && on) { void a.play().catch(() => undefined); void fadeTo(a, bedTarget(), 600); }
    if (a && !on) void fadeTo(a, 0, 600).then(() => { if (!musicOnRef.current) a.pause(); });
  };
  const toggleSfx = () => {
    const on = !sfxOnRef.current;
    sfxOnRef.current = on;
    setSfxOn(on);
    setPref("sfx", on ? "on" : "off");
    if (!on) fadeOutSfx();
    const amb = ambRef.current.a;
    if (amb && on) { void amb.play().catch(() => undefined); void fadeTo(amb, ambTarget(), 600); }
    if (amb && !on) void fadeTo(amb, 0, 600).then(() => { if (!sfxOnRef.current) amb.pause(); });
  };
  const changeText = (v: number) => { setTextScale(v); setPref("textScale", String(v)); };
  /** One volume slider moved: remembered, and applied at once to whatever is playing. */
  const changeVol = (k: "voice" | "music" | "sfx", v: number) => {
    const next = { ...volRef.current, [k]: v };
    volRef.current = next;
    setVol(next);
    setPref({ voice: "volVoice", music: "volMusic", sfx: "volSfx" }[k], String(v));
    if (k === "music" && musicRef.current.a) { fades.delete(musicRef.current.a); setLevel(musicRef.current.a, bedTarget()); }
    if (k === "sfx") {
      if (ambRef.current.a) { fades.delete(ambRef.current.a); setLevel(ambRef.current.a, ambTarget()); }
      for (const a of sfxPlaying.current) setLevel(a, SFX_VOLUME * v);
    }
    // The line in flight follows the slider: a levelled voice through its own gain (its element stays at full, or 50%
    // came out as 25% and iPhone ignored it), a streamed voice through its feed (audit, 2026-11-25).
    if (k === "voice") { for (const a of playing.current) if (!setVoiceVolume(a, v)) setLevel(a, v); feedVolume.current?.(v); }
  };

  if (!profile) return <main className="stage" />;

  // Before the first tap: a still gate. The tap is what lets a phone browser play sound and go fullscreen.
  if (sealedBy) {
    return (
      <main className="title">
        <div className="gate">
          <Link href="/" className="gate-back">‹ The Library</Link>
          <div className="gate-title">{book.title}</div>
          <span className="gate-sub">This door opens after {sealedBy.part}</span>
          <Link href="/" className="gate-cta">Finish {sealedBy.title} first</Link>
        </div>
      </main>
    );
  }
  if (!started) {
    const resuming = sceneId !== book.start;
    const begin = (from?: string) => {
      void enterImmersive();
      // The tap that starts the story is what lets a phone open the audio mixer.
      try {
        if (mixer.current?.state === "closed") mixer.current = null;
        mixer.current ??= new AudioContext();
        void mixer.current.resume();
      } catch { /* no Web Audio: voices play at their recorded level */ }
      // Wake the dialogue and voice functions now, so the first real reply is not a cold start.
      void fetch("/api/dialogue?warm=1").catch(() => undefined);
      void fetch("/api/tts").catch(() => undefined);
      resumeFrom.current = from ?? null;
      // A letter-while-away is asked for now, so it is ready by the time the pages have loaded.
      const pl = profileRef.current;
      const away = pl?.lastPlayed ? Date.now() - pl.lastPlayed : 0;
      const forced = new URLSearchParams(window.location.search).get("letter") === "1"; // test: ?letter=1
      if (pl && (pl.journal ?? []).length && (forced || (away > LETTER_AFTER_MS && (pl.lettersRead ?? 0) < (pl.lastPlayed ?? 0)))) {
        letterAsk.current = fetch("/api/letter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId: book.id, profile: lean(pl), days: Math.max(1, Math.round(away / 86_400_000)) }), signal: AbortSignal.timeout(15_000) })
          .then((r) => (r.ok ? r.json() : null)).catch(() => null);
      }
      // The whole chapter ahead of her loads first, behind a loading page, so nothing in it waits for the network:
      // the next scenes' pictures into memory, the rest of the chapter's pictures and every sound (narration, music,
      // ambience) onto the phone. The page opens the story by itself when all of it is in. On a very slow connection
      // it says so after LOAD_SLOW_MS, and after LOAD_WAIT_MS it offers to start with what has arrived (never silently).
      const startAt = from ?? sceneId;
      const chapter = chapterScenes(startAt);
      const near = mediaOf(scenesAhead(book, startAt, 3));
      const rest = [...mediaOf(chapter).filter((u) => !near.includes(u)), ...soundsOf(chapter)];
      const all = zeroTally(), done = zeroTally();
      for (const u of new Set([...near, ...rest])) all[kindOf(u)] += 1;
      gateOpened.current = false;
      setLoading({ done: { ...done }, all, slow: false, limit: false });
      const tick: Parameters<typeof warm>[1] = (_d, _a, url) => { done[kindOf(url)] += 1; setLoading((l) => (l ? { ...l, done: { ...done } } : l)); };
      const ready = Promise.all([warm(near, tick, 3), saveFiles(rest, tick, 2)]).then(() => undefined);
      const slowTimer = setTimeout(() => setLoading((l) => (l ? { ...l, slow: true } : l)), LOAD_SLOW_MS);
      const limitTimer = setTimeout(() => setLoading((l) => (l ? { ...l, limit: true } : l)), LOAD_WAIT_MS);
      void ready.then(() => { clearTimeout(slowTimer); clearTimeout(limitTimer); openGate(); });
      // Then the whole book is saved on the phone in story order (what lies ahead of her first, then the rest),
      // so no scene ever waits for the network when she reaches it, and the next visit starts at once.
      if (!savingBook.current) {
        savingBook.current = true;
        const ahead = scenesAhead(book, startAt, 999);
        const later = Object.values(book.scenes).filter((s) => !ahead.includes(s));
        const inOrder = [...ahead, ...later];
        const lines = openingsOf(inOrder);
        keepStorage();
        void ready.then(async () => {
          const lost = await saveBook([...mediaOf(inOrder), ...soundsOf(inOrder), ...extrasOf(inOrder)], `${CLIP_BASE}/${book.id}/`, (d, a) => setSavedBook({ done: d, all: a + lines.length }));
          const mute = await saveVoices(lines, async (v) => {
            if (!navigator.onLine) return null;
            const b = await fetchVoice(v.text, v.character, v.speaker);
            return b instanceof Blob && !(b as Blob & { backup?: boolean }).backup ? b : null;
          }, (d) => setSavedBook((s) => (s ? { done: s.all - lines.length + d, all: s.all } : s)));
          setSavedBook((s) => (s ? { ...s, done: s.all, missing: lost, mute } : s));
          // Said once on this phone, the first time the whole book is really on it: she knows it is ready for a flight.
          // It waits for the next chapter card or end card: it used to land over a scene's first lines (2026-11-15).
          if (lost + mute === 0 && pref(`offline.${book.id}`, "") !== "1") heldNote.current = "The whole book is on this phone now. It will play without internet.";
        });
      }
    };
    /** The story begins (once): when every page is in, or when she chooses to start on a slow connection. */
    const openGate = () => {
      if (gateOpened.current) return;
      // Through a door, the title holds over the first frame for a moment even when every page is already here.
      const hold = enteredAt.current ? TITLE_HOLD_MS - (Date.now() - enteredAt.current) : 0;
      if (hold > 0) { setTimeout(openGate, hold); return; }
      gateOpened.current = true;
      setLoading(null);
      setStarted(true);
    };
    const startOver = () => {
      const p = profileRef.current;
      // Only this book starts again (audit, 2026-11-25: this button wiped every book, so a finished Sandman was
      // forgotten by Neverwhere and Coraline; the menu's own "Start over" already kept them).
      commit(restartBook(p ?? newProfile(), book.id, book.start));
      setSceneId(book.start);
      begin(book.start);
    };
    const chapterTitle = book.scenes[chapterOf(sceneId)]?.episodeTitle ?? scene.title;
    // The start screen never shows the picture she has to open her eyes on (owner, 2026-11-19: "Player already saw
    // aurie scene before eye open?!"): a book that opens behind shut eyes has a dark start screen.
    const firstPicture = (id: string) => { for (const b of book.scenes[id]?.beats ?? []) { if (b.still || b.clip) return b.gesture?.reveal ? null : b.still ? stillUrl(b.still) : posterUrl(b.clip!); } return null; };
    const art = firstPicture(resuming ? chapterOf(sceneId) : book.start) ?? firstPicture(book.start);
    if (entered && !loading && !gateOpened.current) return <main className="stage"><AutoBegin go={() => begin()} />{art && <div className="gate art waiting"><img className="gate-art" src={art} alt="" /><div className="gate-title">{book.title}</div></div>}</main>;
    if (loading) {
      const sum = (t: Tally) => LOAD_KINDS.reduce((n, k) => n + t[k], 0);
      const pct = Math.round((sum(loading.done) / Math.max(sum(loading.all), 1)) * 100);
      const parts = LOAD_KINDS.filter((k) => loading.all[k] > 0).map((k) => `${k} ${Math.min(loading.done[k], loading.all[k])} of ${loading.all[k]}`);
      return (
        <main className="stage">
          <div className={`gate waiting ${art ? "art" : ""}`}>
            {art && <img className="gate-art" src={art} alt="" />}
            <div className="gate-title">{book.title}</div>
            <div className="loading" role="status" aria-live="polite">
              <p className="loading-line">{loading.slow ? "Lucienne is still gathering the pages…" : "Lucienne is gathering the pages…"}</p>
              <p className="loading-what">{chapterTitle}</p>
              <WaitThread pct={pct} />
              {loading.limit && <p className="loading-detail">{parts.join(" · ")}</p>}
              {/* No "Begin now" while the pages are coming (owner, 2026-10-29: starting before the bar is full defeats the
                  preloader). The story opens by itself when the chapter is in. Only after LOAD_WAIT_MS on a very slow
                  connection does it say so and let her choose. */}
              {loading.slow && !loading.limit && <p className="loading-slow">Your connection is a little slow today. The whole chapter is being saved on this phone, so once it starts nothing will stop to load.</p>}
              {loading.limit && (
                <div className="loading-slow">
                  <p>Your connection is slow today. Lucienne has {sum(loading.done)} of {sum(loading.all)} pages so far, and keeps gathering.</p>
                  <button className="gate-cta small" onClick={openGate}>Start with what is here</button>
                  <p className="loading-note">Or wait: the story opens by itself when every page is in.</p>
                </div>
              )}
            </div>
          </div>
        </main>
      );
    }
    return (
      <main className="stage">
        <div className={`gate ${art ? "art" : ""}`}>
          {art && <img className="gate-art" src={art} alt="" />}
          <Link href="/" className="gate-back">‹ The Library</Link>
          <div className="gate-title">{book.title}</div>
          {resuming && !gateConfirm && (
            <>
              <button className="gate-cta" onClick={() => begin()}>Continue</button>
              <div className="gate-where">{chapterTitle}{scene.title && !chapterTitle.endsWith(scene.title) ? ` · ${scene.title}` : ""}</div>
              <div className="gate-links">
                <button className="ghost" onClick={() => { restoreCheckpoint(chapterOf(sceneId)); begin(chapterOf(sceneId)); }}>Restart this chapter</button>
                <button className="ghost" onClick={() => setGateConfirm(true)}>Start from the beginning</button>
              </div>
            </>
          )}
          {resuming && gateConfirm && (
            <div className="gate-confirm" role="alertdialog" aria-label="Start from the beginning?">
              <p>Start from the beginning? Your choices and what the characters remember will be forgotten.</p>
              <div className="gate-links">
                <button className="primary" onClick={startOver}>Yes, start over</button>
                <button onClick={() => setGateConfirm(false)}>No, keep my place</button>
              </div>
            </div>
          )}
          {!resuming && <button className="gate-cta" onClick={() => begin()}>{vp.touch ? "Touch the glass to begin" : "Click to begin"}</button>}
          <details className="gate-code gate-more">
            <summary>Playing on another phone? Enter your save code</summary>
            <form onSubmit={async (e) => { e.preventDefault(); const to = await loadCode(codeInput); if (to) { setSceneId(to); begin(to); } }}>
              <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="e.g. abcde-fghjk" autoCapitalize="none" autoComplete="off" />
              <button type="submit" disabled={!codeInput.trim()}>Load</button>
            </form>
            {syncNote && <p className="gate-note">{syncNote}</p>}
            {syncNote?.endsWith("…") && <WaitThread wait={8} />}
          </details>
          {offline && (
            <p className="gate-note gate-offline">
              You are offline. The book plays from this phone, but it is not the full experience: the characters cannot
              answer in their own words without internet, so in conversations you choose your answer from the story&apos;s paths. Free talk comes back when you are online.
            </p>
          )}
        </div>
      </main>
    );
  }

  const top = layers[layers.length - 1];
  const code = profile.syncCode ? `${profile.syncCode.slice(0, 5)}-${profile.syncCode.slice(5)}` : null;
  return (
    <main className={`stage ${vp.touch ? "touch" : ""} ${bare ? "bare" : ""} ${menu || onHold ? "halted" : ""}`} style={{ ["--ts" as string]: textScale }}>
      {vp.phonePortrait && !upright && <RotatePrompt onDismiss={() => { setUpright(true); closeMenu(); }} />}

      {/* While she is choosing (buttons, offers, a talk, a hand gesture) the camera holds still, so nothing drifts under
          what she is about to press (owner, 2026-11-20: "There is no need for camera movement"). */}
      <div className={`sway ${top?.still ? "handheld" : ""} ${phase === "choose" || phase === "talk" || phase === "imagine" || gesture ? "steady" : ""} ${frozen ? "frozen" : ""}`}>
        {layers.map((l) => {
          const isTop = l === top;
          if (l.still) {
            const at = isTop && l.shot ? book.feathers?.[l.shot] : undefined;
            const spot = at && !(profile.feathers?.[book.id] ?? []).includes(l.shot!) ? featherSpot(at[0], at[1], vp.w, vp.h) : null;
            return (
              <Fragment key={l.key}>
                <img className={`film still ${isTop ? "" : "prev"} ${l.drawn ? "drawn" : ""}`} src={l.url} alt="" onLoad={() => isTop && layerReady(l.key)} onError={() => isTop && pictureFailed(l.key)} />
                {spot && (
                  <div className="feather-layer">
                    <button className="feather-spot" style={{ left: spot.left, top: spot.top }} aria-label="A raven" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); keepFeather(l.shot!, { left: r.left + r.width / 2, top: r.top + r.height / 2 }); }} />
                  </div>
                )}
              </Fragment>
            );
          }
          return (
            <video
              key={l.key}
              className={`film ${isTop ? "" : "prev"} ${held === l.key ? "held" : ""}`}
              src={l.url}
              poster={l.poster}
              autoPlay={isTop}
              playsInline
              muted
              preload="auto"
              ref={isTop ? (el) => {
                // iOS Low Power Mode blocks muted autoplay: the clip then counts as a still, so the story never hangs on it.
                if (!el || el.dataset.tried) return;
                el.dataset.tried = "1";
                el.playbackRate = speedRef.current;
                void el.play().catch(() => setTimeout(() => markClipDone(l.key), 1500));
              } : undefined}
              onLoadedData={() => markPicReady(l.key)}
              onPlaying={(e) => {
                // A clip that starts loading under the pause menu must not play behind it.
                if (pausedRef.current) { e.currentTarget.pause(); pausedMedia.current.push(e.currentTarget); return; }
                if (isTop) layerReady(l.key);
              }}
              onEnded={() => { markClipDone(l.key); setHeld(l.key); }}
              onError={() => { markClipDone(l.key); if (isTop) pictureFailed(l.key); }}
            />
          );
        })}
        {top && missing === top.key && <div className="film placeholder"><div className="placeholder-title">{scene.title}</div></div>}
        {top && waitingPic === top.key && (
          <div className="soft-wait" role="status" aria-live="polite">
            <span>The next page is on its way…</span>
            <WaitThread wait={15} />
          </div>
        )}
        {restSrc && <ReactLoop src={restSrc} onMissing={missReact} />}
        {talkSrc && <ReactLoop src={talkSrc} className={`talk ${talking || !restSrc ? "on" : ""}`} paused={!talking && !restSrc} onMissing={missReact} />}
        <Ambience fx={fx} frozen={frozen} paused={!!menu || onHold} />
        {eyes !== null && <div className={`eyelids ${eyesSlow ? "slow" : ""}`} style={{ opacity: 1 - Math.min(1, eyes) }} aria-hidden="true" />}
        <div className="vignette" />
      </div>
      <div className={`curtain ${curtain ? "on" : ""}`} aria-hidden="true" />

      {/* Left edge: the playback drawer. Its tab hides or shows Play/Pause, fast forward and Skip. */}
      {phase !== "end" && !menu && (
        <div className={`deck ${deckOpen ? "open" : ""}`}>
          <div className="deck-tray" id="deck-tray" aria-hidden={!deckOpen}>
            <button className={`deck-btn ${onHold ? "on" : ""}`} tabIndex={deckOpen ? 0 : -1} aria-label={onHold ? "Play" : "Pause"} title={onHold ? "Play" : "Pause"} onClick={togglePause}>
              {onHold
                ? <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
                : <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6.5" y="5.5" width="4" height="13" rx="1" fill="currentColor" /><rect x="13.5" y="5.5" width="4" height="13" rx="1" fill="currentColor" /></svg>}
            </button>
            <button className={`deck-btn speed ${speed > 1 ? "on" : ""}`} tabIndex={deckOpen ? 0 : -1} aria-label={`Fast forward, now ${speed} times`} title="Fast forward: 1x, 1.5x, 2x" onClick={cycleSpeed}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3.5 6v12l8-6zM12.5 6v12l8-6z" fill="currentColor" /></svg>
              <b>{speed}x</b>
            </button>
            <button
              className={`deck-btn skip ${holding ? "holding" : ""}`}
              tabIndex={deckOpen ? 0 : -1}
              disabled={!skippable || onHold}
              aria-label="Skip. Hold to skip this whole part."
              title="Tap: next line. Hold: skip this part."
              onPointerDown={skipDown}
              onPointerUp={skipUp}
              onPointerLeave={skipCancel}
              onPointerCancel={skipCancel}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => { if (e.detail === 0) skipRef.current?.(); }} /* Enter or Space: pointer events never fire */
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 6v12l9-6z" fill="currentColor" /><rect x="15.5" y="6" width="3" height="12" rx="1" fill="currentColor" /></svg>
            </button>
          </div>
          <button className="deck-tab" aria-expanded={deckOpen} aria-controls="deck-tray" aria-label={deckOpen ? "Hide the playback controls" : "Show the playback controls"} title={deckOpen ? "Hide controls" : "Show controls"} onClick={phase === "talk" ? () => setPeek((v) => !v) : toggleDrawer}>
            <svg viewBox="0 0 12 24" width="10" height="20" aria-hidden="true"><path d="M3 5l6 7-6 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {onHold && <span className="deck-paused" aria-live="polite">Paused</span>}
        </div>
      )}

      {/* Top-right controls: hide the words, fullscreen and the pause menu */}
      <div className="hud">
        {phase !== "end" && !frozen && (
          <button className={`hud-btn words ${bare ? "on" : ""}`} aria-pressed={bare} aria-label={bare ? "Show the words" : "Hide the words to see the picture"} title={bare ? "Show the words" : "Hide the words"} onClick={() => setClearAt(bare ? null : here)}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="12" r="3" fill="currentColor" /></svg>
          </button>
        )}
        {fs.can && (
          <button className="hud-btn" aria-label={fs.on ? "Exit full screen" : "Full screen"} title={fs.on ? "Exit full screen" : "Full screen"} onClick={() => void (fs.on ? leaveFullscreen() : enterImmersive())}>
            {fs.on ? "⤡" : "⤢"}
          </button>
        )}
        <button className={`hud-btn ${audioPanel ? "on" : ""}`} aria-label="Sound levels" aria-expanded={audioPanel} title="Sound levels" onClick={() => setAudioPanel((o) => !o)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <button className="hud-btn" aria-label="Menu" title="Menu" onClick={() => openMenu()}>☰</button>
      </div>
      {bare && (
        <button className="clear-catch" autoFocus aria-label="Show the words again" onClick={() => setClearAt(null)}>
          <span>Tap anywhere to bring the words back</span>
        </button>
      )}
      {audioPanel && (
        <div className="audio-panel" role="dialog" aria-label="Sound levels">
          {([["voice", "Narration & voices"], ["music", "Background music"], ["sfx", "Sound effects"]] as const).map(([k, label]) => (
            <label key={k} className="audio-row">
              <span className="audio-label">{label}<b>{Math.round(vol[k] * 100)}%</b></span>
              <input type="range" min={0} max={1} step={0.05} value={vol[k]} onChange={(e) => changeVol(k, Number(e.target.value))} />
            </label>
          ))}
          <button className="audio-done" onClick={() => setAudioPanel(false)}>Done</button>
        </div>
      )}

      {scene.episodeTitle && <div key={`ep-${scene.id}`} className="eptag">{scene.episodeTitle}</div>}

      {card && !card.credit && <div key={card.text} className="timecard">{card.text}</div>}
      {card?.credit && (
        <div key={card.credit + card.text} className="timecard credit">
          <span className="credit-role">{card.credit}</span>
          <span className="credit-name">{card.text}</span>
        </div>
      )}

      {subtitle && !subtitle.hook && <div key={subtitle.text} className={subtitle.who ? "subtitle said" : "subtitle"}>{subtitle.who && <span className="who">{subtitle.who}</span>}{subtitle.text}</div>}
      {subtitle?.hook && <div key={subtitle.text} className="hook">{subtitle.text}</div>}

      {chosen && (
        <div className="chosen" key={chosen}>
          <div className="chosen-label">Your choice</div>
          <div className="chosen-text">{chosen}</div>
          {/* A mistaken tap is one tap to take back while the card is up (and from the menu until the next scene). */}
          <button className="undo-now" onClick={() => undoRef.current?.()}>Undo</button>
        </div>
      )}

      {recap && (
        <div className="recapcard">
          <div className="chosen-label">Previously</div>
          {recap.map((r, i) => <p key={i}>{r}</p>)}
        </div>
      )}

      {/* Her thought and a ripple share one column at the top, so they stack instead of overlapping. */}
      <div className="topnotes">
        {inner && phase === "choose" && (
          <div className="inner" role="button" tabIndex={0} title="Tap to dismiss" onClick={() => setInner(null)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setInner(null); } }}>
            <span className="inner-who">Your thought</span>{inner}
          </div>
        )}
        {ripple && <div key={ripple} className="ripple">{ripple}</div>}
      </div>

      {featherFall && (
        <div key={featherFall.key} className="feather-fall" style={{ left: featherFall.left, top: featherFall.top }} aria-hidden="true">
          <svg viewBox="0 0 24 48" width="22" height="44"><path d="M12 2c5 6 7 14 5 24-1 6-3 11-5 18-2-7-4-12-5-18C5 16 7 8 12 2z" fill="#0b0a12" stroke="rgba(201,162,74,0.7)" strokeWidth="0.8" /><path d="M12 6v38" stroke="rgba(201,162,74,0.6)" strokeWidth="0.7" /></svg>
        </div>
      )}

      {updateReady && updateLater !== updateReady && (
        <div className="updatebar" role="status">
          <span>A newer version of the book is ready. Your place is saved; updating takes a moment.</span>
          <button onClick={() => location.reload()}>Update now</button>
          <button className="ghost" onClick={() => setUpdateLater(updateReady)}>Later</button>
        </div>
      )}

      {note && <div className={`toast ${phase === "talk" || phase === "choose" || phase === "imagine" ? "up" : ""}`} role="status" key={noteShow.n} style={{ animationDuration: `${noteShow.ms}ms` }}>{note}</div>}

      {(netError || (offline && !bookOnPhone && phase !== "talk")) && (
        <div className="netbar" role="alert">
          <span>{offline ? "No connection. Parts of this book not yet saved on this phone are missing until it comes back." : netError}</span>
          {netError && !offline && retryRef.current && <button onClick={() => retryRef.current?.()}>Retry</button>}
        </div>
      )}

      {phase === "imagine" && scene.imagine && (
        <Imagine
          key={scene.id}
          book={book}
          scene={scene}
          im={scene.imagine}
          profile={profile}
          commit={commit}
          nameOf={nameOf}
          fetchVoice={fetchVoice}
          playVoice={playVoice}
          stopVoices={stopAllVoices}
          playSfx={playSfx}
          setSound={(s) => { if (s.ambience) setBeatAmb(s.ambience); if (s.music) setBeatMusic(s.music); }}
          showPicture={showPicture}
          showStill={(still) => { show({ still } as Beat); }}
          logLine={logLine}
          softNote={softNote}
          ripple={showRipple}
          onDone={(taken) => void afterImagine(taken)}
        />
      )}

      {phase === "talk" && scene.conversation && (
        <section className="talk">
          <div className="transcript" ref={transcriptRef}>
            {/* Only the exchange in front of her: her last line (one line, dimmed) and what was said back. Everything
                earlier is in the menu's "Lines so far" (owner, 2026-11-06: the whole screen was a wall of text). */}
            {history.slice(Math.max(0, history.map((h) => h.role).lastIndexOf("player"))).slice(vp.h < 520 ? -3 : -4).map((t, i) => (
              <p key={i} className={t.role === "narration" ? "aside" : t.role}>
                {t.role === "character" ? <span className="who">{t.who ?? speakerName}</span> : t.role === "player" ? <span className="who">You</span> : null}
                {acted(t.text)}
                {t.role !== "player" && !noTalk && (
                  <span className="beat-tools">
                    <button title={pictures >= PICTURES ? "Every picture is drawn" : "Draw a picture of this moment"} disabled={drawingTalk !== null || pictures >= PICTURES} className={drawingTalk === i ? "on" : ""} onClick={() => void drawTalk(history, lastMine, false, i)}>
                      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6 16l4-4 3 3 2-2 3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                      <span>{drawingTalk === i ? "Drawing…" : "Draw this"}</span>
                    </button>
                  </span>
                )}
              </p>
            ))}
            {drawingTalk !== null && <p className="typing drawing" aria-live="polite">Ink is finding the paper<span className="dots" aria-hidden="true"><i /><i /><i /></span><WaitThread wait={50} /></p>}
            {inner && !busy && (
              <p className="thought" role="button" tabIndex={0} title="Tap to dismiss" onClick={() => setInner(null)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setInner(null); } }}>{inner}</p>
            )}
            {/* "Thinking" only while her line waits for its answer: once the answer is on screen (its voice may still
                be coming, or the scene is about to move on) there is nothing left to think about (owner, 2026-11-06). */}
            {noTalk && !busy && !picked && options.length > 0 && (
              <p className="aside offline-talk">
                <strong>Offline.</strong> Without internet, {speakerName} cannot reply freely, so this talk works differently: choose what you do, and the story answers. Every choice still changes what happens.
              </p>
            )}
            {busy && history[history.length - 1]?.role !== "character" && (
              <p className="typing" aria-live="polite">
                <span className="who">{speakerName}</span> {/^The (Three|Fates|Graces|Kindly Ones)\b| and /i.test(speakerName) ? "are" : "is"} thinking<span className="dots" aria-hidden="true"><i /><i /><i /></span>
                {slow && <span className="slow">still coming, one moment…</span>}
                <WaitThread wait={30} />
              </p>
            )}
            {/* one wait note at a time: the picture's, while it draws (2026-12-02: both showed and pushed the talk up) */}
            {!busy && voiceWait && phase === "talk" && drawingTalk === null && (
              <p className="typing voicing" aria-live="polite">
                <span className="who">{voiceWait}</span> is about to speak<span className="dots" aria-hidden="true"><i /><i /><i /></span>
                <span className="slow later">the voice is slow today: the words are above</span>
                <WaitThread wait={20} />
              </p>
            )}
          </div>
          {noTalk && !busy && !picked && options.length > 0 && (
            <ul className="options">
              {options.map((c) => (
                <li key={c.id}>
                  <button onClick={() => answerOffline(c)}>{c.text}</button>
                </li>
              ))}
            </ul>
          )}
          {!noTalk && !busy && !showOptions && asked && options.length > 0 && (
            <>
              <p className="ask-line">What do you do?</p>
              <ul className="offers asked" aria-label="How the scene ends">
                {options.map((c) => (
                  <li key={c.id}>
                    <button onClick={() => send(c.text, c.id)} disabled={busy}>{acted(c.text)}</button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {!noTalk && !busy && !showOptions && !asked && offers.length > 0 && (
            <ul className="offers" aria-label="Ways to answer">
              {offers.map((o) => (
                <li key={o}>
                  <button onClick={() => send(o)} disabled={busy}>{acted(o)}</button>
                </li>
              ))}
            </ul>
          )}
          {!noTalk && showOptions && (
            <ul className="options">
              {ideas.map((o) => (
                <li key={o.intent ?? o.text}>
                  <button onClick={() => { if (performance.now() - optionsOpenedAt.current > OPTION_GUARD_MS) send(o.text, o.intent); }} disabled={busy}>{acted(o.text)}</button>
                </li>
              ))}
            </ul>
          )}
          {timeoutExit && <TimeBar key={`${scene.id}:${history.length}`} ms={timeoutExit.within} />}
          {!noTalk && <form
            className="say"
            onSubmit={(e) => {
              e.preventDefault();
              send(input.trim());
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tip ? "Type what you say or do… or tap Ideas" : "Say or do anything…"}
              autoFocus={!vp.touch}
              disabled={busy}
              enterKeyHint="send"
              autoComplete="off"
              autoCapitalize="sentences"
            />
            <button type="submit" disabled={busy || !input.trim()}>Say</button>
            {ideas.length > 0 && (
              <button type="button" className={`ghost ${tip && !showOptions ? "glow" : ""}`} onClick={() => { optionsOpenedAt.current = performance.now(); setTip(false); setShowOptions((v) => !v); }}>
                {showOptions ? "Hide" : "Ideas"}
              </button>
            )}
          </form>}
        </section>
      )}

      {phase === "choose" && holdChoice && (
        <section className="choose held-choice">
          <HoldPad
            key={scene.id}
            prompt={holdChoice.prompt}
            ms={holdChoice.ms}
            whispers={holdChoice.whispers}
            onPulse={() => feel("heartbeat")}
            onDone={() => { const c = options.find((o) => o.id === holdChoice.hold); if (c) void choose(c); }}
            onLetGo={() => { feel("jolt"); const c = options.find((o) => o.id === holdChoice.release); if (c) void choose(c); }}
          />
          {options.filter((c) => c.id !== holdChoice.hold && c.id !== holdChoice.release).map((c) => (
            <button key={c.id} className="ghost hold-alt" onClick={() => void choose(c)}>or: {c.text}</button>
          ))}
        </section>
      )}
      {frozen && crisis && (
        <section className="choose crisis" key={scene.id}>
          <CrisisPad
            a={crisis.a.text}
            b={crisis.b.text}
            ms={crisis.within}
            paused={!!menu}
            onPulse={() => feel("heartbeat")}
            onPick={(side) => { const c = side === 0 ? crisis.a : crisis.b; feel("jolt"); void choose(c, c.text, true); }}
            onLate={() => { feel("shiver"); void choose(crisis.late, crisis.froze, true); }}
          />
        </section>
      )}
      {phase === "choose" && !holdChoice && !frozen && (
        <section className="choose">
          <ul className="options">
            {options.map((c) => (
              <li key={c.id}>
                <button onClick={() => void choose(c)}>{c.text}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {gesture && (
        <section className={`gesture-layer ${gesture.within && gesture.fail ? "urgent" : ""} ${gesture.kind === "find" ? "finding" : ""}`} key={gesture.key}>
          {gesture.kind === "hold"
            ? <HoldPad calm={!!gesture.reveal || !!gesture.fail} prompt={gesture.prompt} ms={gesture.ms ?? 4500} within={gesture.fail && gestureArmed ? gesture.within : undefined} onStart={() => gestureTouched.current?.()} whispers={gesture.whispers} holdingPrompt={gesture.reveal ? "Keep them open…" : gesture.eyes === "closed" ? "Keep them shut…" : undefined} onProgress={gesture.reveal ? setEyes : gesture.eyes === "closed" ? (k: number) => setEyes(k > 0 ? 0.1 : 1) : undefined} onPulse={() => feel("heartbeat")} onDone={() => { feel("tap"); gestureDone.current?.(); }} />
            : gesture.kind === "tap"
              ? <TapPad prompt={gesture.prompt} count={gesture.count ?? 10} within={gesture.fail && gestureArmed ? gesture.within : undefined} onStart={() => gestureTouched.current?.()} onTap={() => feel("tap")} onDone={() => { feel("jolt"); gestureDone.current?.(); }} />
              : gesture.kind === "find" && gesture.spot
                ? <><FindPad prompt={gesture.prompt} spot={gesture.spot} done={gesture.done} onMiss={() => feel("shiver")} onDone={() => { feel("tap"); gestureDone.current?.(); }} />{gesture.within && gesture.fail && <TimeBar ms={gesture.within} />}</>
                : gesture.kind === "trace"
                  ? <><TracePad prompt={gesture.prompt} shape={gesture.shape ?? "circle"} done={gesture.done} onBreak={() => feel("shiver")} onDone={() => { feel("jolt"); gestureDone.current?.(); }} />{gesture.within && gesture.fail && <TimeBar ms={gesture.within} />}</>
                  : gesture.kind === "duel" && gesture.rounds?.length
                    ? <DuelPad paused={!!menu || onHold} prompt={gesture.prompt} done={gesture.done} foe={gesture.by ? (/\s/.test(gesture.by) ? gesture.by : nameOf(gesture.by)) : "The dark"} rounds={gesture.rounds} within={gesture.within ?? 10000} onWrong={() => feel("jolt")} onFail={gesture.fail && book.scenes[gesture.fail] ? () => gestureFail.current?.() : undefined} onDone={() => { feel("jolt"); gestureDone.current?.(); }} />
                    : <SwipePad prompt={gesture.prompt} cut={gesture.look === "cut"} within={gesture.fail && gestureArmed ? gesture.within : undefined} onStart={() => gestureTouched.current?.()} onDone={() => { feel(gesture.look === "cut" ? "jolt" : "tap"); gestureDone.current?.(); }} />}
        </section>
      )}

      {letter && (
        <div className="letter" role="dialog" aria-label={`A letter from ${letter.from}`}>
          <div className="letter-paper">
            <p className="letter-kicker">While you were away</p>
            <p className="letter-text">{letter.text}</p>
            <button className="primary" onClick={() => letterClosed.current?.()}>Fold the letter away</button>
          </div>
        </div>
      )}

      {phase === "end" && scene.retryFrom && book.scenes[scene.retryFrom] && (
        <section className="endcard dead">
          <h2>{scene.title}</h2>
          <p className="why">{scene.beats.filter((b) => b.text).slice(-1)[0]?.text}</p>
          <div className="endactions">
            <button className="primary" onClick={() => retryFrom(scene.retryFrom!)}>Go back to “{book.scenes[scene.retryFrom].title}” and choose again</button>
            <button onClick={playAgain}>Start the book again</button>
            <Link href="/">Return to the library</Link>
          </div>
        </section>
      )}
      {phase === "end" && scene.report && profile && (
        <Reading book={book} profile={profile} sceneId={scene.id} onReading={(r) => { const p = profileRef.current; if (p) commit({ ...p, readings: { ...(p.readings ?? {}), [book.id]: r } }); }}>
          {nextBook && <button className="primary" onClick={() => onward(nextBook.id)}>Go on to {nextBook.part}: {nextBook.title}</button>}
          <button onClick={playAgain}>Play again, choose differently</button>
          <Link href="/">Return to the library</Link>
        </Reading>
      )}
      {phase === "end" && !scene.report && !(scene.retryFrom && book.scenes[scene.retryFrom]) && (
        <section className="endcard">
          <h2>{scene.title}</h2>
          {(() => {
            // The roads she took this part, the ones she did not, and how the people she met now stand toward her.
            const { threads, standing } = threadsOf(book, profile, scene.id, nameOf, visitedIn(profile, book.id));
            return (
              <div className="endcols">
                {threads.length > 0 && (
                  <div>
                    <p className="meta">The roads you took</p>
                    <ul className="threads">
                      {threads.map((t) => (
                        <li key={t.scene}>
                          <span className="took">{t.chose}</span>
                          {t.others.length > 0 && <span className="other">You could have: {t.others.join(" · ")}</span>}
                        </li>
                      ))}
                      {standing.length > 0 && <li className="standing">{standing.join(" ")}</li>}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="meta">What the world remembers about you</p>
                  <ul className="echoes">
                    {(profile.echoes ?? []).length
                      ? profile.echoes.slice(-4).reverse().map((e) => <li key={e.text}>{e.text}</li>)
                      : <li>You passed through quietly. No one remembers you yet.</li>}
                  </ul>
                </div>
              </div>
            );
          })()}
          <p className="meta">{profile.traits.mercy > 0 ? "So far, the Dreaming has counted more mercy in you than hardness." : profile.traits.mercy < 0 ? "So far, the Dreaming has counted more hardness in you than mercy." : "The Dreaming is watching what you become."}</p>
          <div className="endactions">
            {scene.next && book.scenes[scene.next] && <button className="primary" onClick={() => goTo(route(profileRef.current, book.id, scene) ?? scene.next!)}>Continue the story</button>}
            <button onClick={playAgain}>Play again, choose differently</button>
            <Link href="/">Return to the library</Link>
          </div>
        </section>
      )}

      {/* The Developer bar (owner, 2026-11-25: "I should be able to skip scene to scene or go back prev scene. I should
          have full control of what scene I want to go to"): back, any scene by name, on, and the map; shown as soon as
          the code is entered. A direct child of the stage, so the eye button hides it like every overlay. */}
      {devOn && !menu && started && (
        <div className="dev-strip" role="toolbar" aria-label="Developer">
          <button onClick={devBack} aria-label="Developer: back to the scene before" title="Back to the scene before">◀ Back</button>
          <select value={sceneId} onChange={(e) => jump(e.target.value)} aria-label="Developer: go to any scene">
            {devGroups.map((g) => (
              <optgroup key={g.head} label={g.title}>
                {g.ids.map((id) => <option key={id} value={id}>{id} · {book.scenes[id].title}{book.scenes[id].conversation ? " 💬" : ""}{book.scenes[id].type === "end" ? " ■" : ""}</option>)}
              </optgroup>
            ))}
          </select>
          <button onClick={() => jump(sceneId)} aria-label="Developer: play this scene again" title="Play this scene again">↻</button>
          <button onClick={devSkip} aria-label="Developer: on to the next scene" title="On to the next scene">Next ▶</button>
          <button onClick={() => openMenu("dev")} aria-label="Developer: the map of every scene" title="Map and storyboard">Map</button>
        </div>
      )}
      {menu === "dev" && (
        <DevMenu book={book} current={sceneId} clipUrl={clipUrl} stillUrl={stillUrl} onPlay={(id) => jump(id)} onClose={() => setMenu("settings")} />
      )}
      {menu && menu !== "dev" && (
        <div className="menu" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) closeMenu(); }}>
          <div className="menu-panel" ref={menuRef}>
            {menu === "main" && (
              <>
                {menuHead("Paused")}
                <div className="where">
                  <p className="where-chapter">{chapterTitleNow}</p>
                  {sceneNo > 0 && (
                    <p className="where-scene">
                      <span>{scene.title}</span>
                      <span className="where-count">scene {sceneNo} of {chapterList.length}</span>
                    </p>
                  )}
                  {sceneNo > 0 && chapterList.length > 1 && (
                    <div className="scene-dots" aria-hidden="true">
                      {chapterList.map((id, i) => <i key={id} className={i < sceneNo ? "on" : ""} />)}
                    </div>
                  )}
                </div>
                <button className="primary" onClick={closeMenu}>Carry on</button>
                {undoRef.current && <button onClick={() => { const undo = undoRef.current; closeMenu(); undo?.(); }}>Undo my last choice</button>}
                <button onClick={() => setMenu("journal")}>Story so far</button>
                <button onClick={() => setMenu("lines")}>Recent lines</button>
                <button onClick={() => setMenu("chapters")}>Chapters</button>
                <button onClick={() => setMenu("settings")}>Settings · text, sound, vibration</button>
                <button onClick={() => setMenu("sync")}>Play on another phone</button>
                <button className="ghost" onClick={() => ask({ title: "Restart this chapter?", text: `${chapterTitleNow} starts again from its first page. What you did in it is undone; earlier chapters are kept.`, yes: "Yes, restart the chapter", onYes: () => restartAt(chapterId) })}>Restart this chapter</button>
                <button className="ghost" onClick={() => ask({ title: "Start over?", text: `${book.title} starts again from its first page. Your choices in it and what its people remember will be forgotten. Your other books are kept.`, yes: "Yes, start over", onYes: playAgain })}>Start over from the beginning</button>
                <button className="ghost" onClick={() => ask({ title: "Erase everything?", text: "Every book starts again as if never opened: your place, your choices, your Readings and all the characters remember, on this phone. Your settings and the books saved for offline play are kept. This cannot be undone.", yes: "Yes, erase everything", onYes: eraseAll })}>Erase all my progress · every book</button>
                <Link href="/" className="menu-link">‹ Back to the Library</Link>
                {savedBook && savedBook.all > 0 && (
                  <p className="menu-where">
                    {savedBook.done < savedBook.all
                      ? `Saving the book on this phone… ${Math.round((savedBook.done / savedBook.all) * 100)}%. It will play without internet once done.`
                      : savedBook.missing
                        ? `${savedBook.missing} pieces of this book are not on this phone yet. Open it once more with internet to finish saving.`
                        : savedBook.mute
                          ? `The book is saved on this phone. ${savedBook.mute} of the characters' first lines have no voice saved yet, so offline they show as words; open the book once more with internet to fetch them.`
                          : "The whole book is saved on this phone. It plays without internet, even on a plane."}
                  </p>
                )}
                {book.feathers && Object.keys(book.feathers).length > 0 && (
                  <p className="menu-where">Matthew&apos;s feathers: {(profile.feathers?.[book.id] ?? []).length} of {Object.keys(book.feathers).length}</p>
                )}
              </>
            )}
            {menu === "journal" && (
              <>
                {menuHead("Story so far")}
                <ol className="journal">
                  {(profile.journal ?? []).length
                    ? profile.journal!.map((j) => (
                        <li key={j.scene}>
                          {j.recap}
                          {j.choice && <span className="journal-choice">You: {j.choice}</span>}
                        </li>
                      ))
                    : <li>Nothing yet. The story has only just begun.</li>}
                </ol>
                <button onClick={() => setMenu("main")}>‹ Back</button>
              </>
            )}
            {menu === "lines" && (
              <>
                {menuHead("Recent lines")}
                <ul className="backlog" ref={linesRef}>
                  {backlog.current.length
                    ? backlog.current.map((l, i) => (
                        <li key={i}>
                          {(l.file || l.voice) && (
                            <button className={`hear${hearing === i ? " on" : ""}`} aria-label={hearing === i ? "Stop" : "Hear this line again"} onClick={() => void hearAgain(l, i)}>{hearing === i ? "■" : "▶"}</button>
                          )}
                          <span>{l.who && <span className="who">{l.who}</span>} {l.text}</span>
                        </li>
                      ))
                    : <li>Nothing has been said yet.</li>}
                </ul>
                <button onClick={() => { stopReplay(); setMenu("main"); }}>‹ Back</button>
              </>
            )}
            {menu === "settings" && (
              <>
                {menuHead("Settings")}
                <p className="menu-note">Text size</p>
                <div className="seg">
                  {([[1, "Normal"], [1.15, "Large"], [1.3, "Larger"]] as const).map(([v, label]) => (
                    <button key={label} className={textScale === v ? "primary" : ""} onClick={() => changeText(v)}>{label}</button>
                  ))}
                </div>
                <p className="sample">The Dreaming remembers everything.</p>
                <p className="menu-note">Sound levels</p>
                {([["voice", "Narration & voices"], ["music", "Background music"], ["sfx", "Sound effects & ambience"]] as const).map(([k, label]) => (
                  <label key={k} className="audio-row">
                    <span className="audio-label">{label}<b>{Math.round(vol[k] * 100)}%</b></span>
                    <input type="range" min={0} max={1} step={0.05} value={vol[k]} onChange={(e) => changeVol(k, Number(e.target.value))} />
                  </label>
                ))}
                <button onClick={toggleMusic}>Background music: {musicOn ? "On" : "Off"}</button>
                <button onClick={toggleSfx}>Sound effects and ambience: {sfxOn ? "On" : "Off"}</button>
                {canVibrate() && (
                  <button onClick={() => { const on = !vibrateRef.current; vibrateRef.current = on; setVibrateOn(on); setPref("vibrate", on ? "on" : "off"); if (on) feel("tap"); }}>
                    Vibration: {vibrateOn ? "On" : "Off"}
                  </button>
                )}
                <button onClick={() => { const on = !phoneVoiceRef.current; phoneVoiceRef.current = on; setPhoneVoiceOn(on); setPref("phoneVoice", on ? "on" : "off"); }}>
                  When a voice is down, my phone reads the line: {phoneVoiceOn ? "On" : "Off"}
                </button>
                {fs.can && <button onClick={() => void (fs.on ? leaveFullscreen() : enterImmersive())}>{fs.on ? "Leave full screen" : "Full screen"}</button>}
                <button onClick={() => setMenu("main")}>‹ Back</button>
                <button className="ghost dev-entry" onClick={() => setMenu("dev")}>Developer</button>
              </>
            )}
            {menu === "chapters" && (
              <>
                {menuHead("Chapters")}
                <p className="menu-note">Tap a chapter you have reached to start it again from its first page.</p>
                <ul className="chapters">
                  {chapters.map((id, i) => {
                    const open = id === book.start || visitedIn(profile, book.id).includes(id);
                    const here = id === chapterId;
                    const title = book.scenes[id].episodeTitle!;
                    return (
                      <li key={id}>
                        <button
                          className={here ? "current" : ""}
                          disabled={!open}
                          aria-current={here ? "true" : undefined}
                          onClick={() => ask({ title: here ? "Restart this chapter?" : `Go back to ${title}?`, text: here ? "It starts again from its first page. What you did in it is undone." : "The story goes back there as it was when you first arrived. What you did after it is undone.", yes: here ? "Yes, restart it" : "Yes, go back", onYes: () => restartAt(id) })}
                        >
                          <span className="chapter-no">{i + 1}</span>
                          <span className="chapter-title">{title}</span>
                          <span className="chapter-state">{here ? "you are here" : open ? "" : "not yet reached"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <button onClick={() => setMenu("main")}>‹ Back</button>
              </>
            )}
            {menu === "sync" && (
              <>
                {menuHead("Play on another phone")}
                {code ? (
                  <>
                    <p>Your save code. Type it on the other phone, on the start screen:</p>
                    <p className="sync-code">{code}</p>
                    <p className="menu-note">Your story is saved to it automatically as you play.</p>
                  </>
                ) : (
                  <>
                    <p>Make a save code, then type it on the other phone to carry on from exactly here.</p>
                    <button className="primary" onClick={() => void makeCode()}>Make my save code</button>
                  </>
                )}
                <form className="sync-load" onSubmit={async (e) => { e.preventDefault(); const to = await loadCode(codeInput); if (to) jump(to); }}>
                  <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Or enter a code from another phone" autoCapitalize="none" autoComplete="off" />
                  <button type="submit" disabled={!codeInput.trim()}>Load</button>
                </form>
                {syncNote && <p className="menu-note">{syncNote}</p>}
                {syncNote?.endsWith("…") && <WaitThread wait={8} />}
                <button onClick={() => setMenu("main")}>‹ Back</button>
              </>
            )}
            {menu === "confirm" && confirmBox && (
              <>
                {menuHead(confirmBox.title)}
                <p>{confirmBox.text}</p>
                <button className="primary" onClick={() => { const go = confirmBox.onYes; setConfirmBox(null); go(); }}>{confirmBox.yes}</button>
                <button onClick={() => { setConfirmBox(null); setMenu("main"); }}>No, go back</button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

