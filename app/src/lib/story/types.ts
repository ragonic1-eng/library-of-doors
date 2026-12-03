// Shared scene-graph schema for every book in the series.
// One engine, one content pack per book (see ../../../../series-bible.md §8).

export type Trait = "mercy" | "loyalty" | "courage" | "faith";

export interface Effect {
  traits?: Partial<Record<Trait, number>>; // added to profile.traits
  flags?: Record<string, boolean>; // set on profile.flags[bookId]
  vars?: Record<string, number>; // added to profile.vars[bookId] (e.g. dreaming, power)
  relic?: string; // pushed to profile.relics
}

/** A gate on a choice or exit. All listed minimums must hold. */
export interface Requires {
  traits?: Partial<Record<Trait, number>>; // minimum trait values
  flags?: string[]; // all must be set (book flags)
  notFlags?: string[]; // none may be set
  vars?: Record<string, number>; // minimum running totals (e.g. allies earned across the story)
  relation?: Record<string, { trust?: number; fear?: number }>; // minimum trust/fear with a character
}

/** Light ambient motion drawn over a picture, so stills feel filmed: falling rain, rising embers, drifting dust... */
export type Fx = "rain" | "embers" | "sparks" | "ash" | "dust" | "glitter" | "snow" | "frost" | "flicker" | "mist";

/** One moment of the film: a picture, and at most one narrated sentence shown exactly while it is spoken. */
export interface Beat {
  text?: string; // narrator line; its audio file is audio/lines/<lineId(text)>.mp3
  // The line is said by this character (a key in the book's characters file), recorded in their own voice and shown
  // under their name, so a scene can play as dialogue before the talk opens (owner, 2026-11-06: "3 lines of dialog").
  who?: string;
  clip?: string; // video to show; it holds on its last frame until another picture is named
  still?: string; // still image to show instead (slow push-in); file stills/<id>.jpg
  card?: string; // silent full-screen time/place card ("England · 1916"), about 2.5 s
  credit?: string; // makes the card a closing credit: this small line ("Aurie") above the card's text as a name, about 4.5 s
  sfx?: string; // one-shot sound effect played as this beat starts; file audio/sfx/<id>.mp3
  ambience?: string; // looping background bed from this beat on (overrides the scene's); file audio/ambience/<id>.mp3
  style?: "hook"; // show the text as a large centred cliffhanger line
  fx?: Fx; // ambient motion over the picture from this beat on (overrides the scene's)
  if?: string[]; // play only when all these flags are set ("FLAG", or another book's: "sandman:FLAG", "sandman:@scene")
  unless?: string[]; // skip when any of these is set (same forms; see flagOn in lib/state/profile.ts)
  cast?: string[]; // who is in the picture (planning and identity locks); "aurie" marks the hero on screen
  haptic?: Haptic; // the phone answers this moment in her hand (Android; iPhones ignore it)
  gesture?: Gesture; // the story waits for her to do this with her hand (Skip always passes it)
  mark?: boolean; // the line is the latest thing she left behind in an imagined stretch (its "later" sentence); skipped when she left nothing
}

/** Vibration patterns for moments that should land in her hand (owner, 2026-10-28). */
export type Haptic = "jolt" | "heartbeat" | "shiver" | "tap";
/** A moment she does with her hand: hold her finger down for `ms`, or swipe across to open. The games between the story
 *  (owner, 2026-11-07: "I still don't see a lot of interactive games in between story") are gestures too: find something
 *  in the picture, trace a sigil, or win a battle of wits. */
export interface Gesture {
  kind: "hold" | "swipe" | "tap" | "find" | "trace" | "duel";
  prompt: string; // what to do, in the story's words: "Hold on.", "Open it."
  ms?: number; // a hold's length (default 4500)
  count?: number; // a tap: how many taps get her through (a fight she must keep pressing at)
  // A sudden moment with real stakes (owner, 2026-11-05: the nightmare is already coming at her): she has `within` ms
  // to finish the gesture, shown as a thinning line; when it runs out the story goes to `fail`, a dead end
  // (type "end", retryFrom) that shows the consequence on video and sends her back. Skip is the fail here, not a pass.
  within?: number;
  fail?: string;
  whispers?: string[]; // during a hold: what the dark says to make her let go
  look?: "cut"; // a swipe drawn as a blade (silver edge, trail, a slash across the screen) instead of a door opening
  reveal?: boolean; // the picture is dark until she holds: it brightens as she does (opening her eyes); letting go closes them again
  // Her eyes on a hold (owner, 2026-11-18: "the scene was already lighted up before I need to click and hold to open
  // aurie eyes"): "closed", the picture darkens while the line is said ("You close your eyes"), stays dark while she
  // holds (letting go opens them), and stays dark after until the next picture or the hold that opens them.
  eyes?: "closed";
  // find: where the thing is in the picture on screen, in the picture's own terms (x, y from its top-left, 0..1 of its
  // width and height; r, how near a tap must land, as a share of its height). Untimed, it glows after a while as a hint.
  spot?: { x: number; y: number; r: number };
  shape?: "circle" | "star" | "triangle" | "spiral" | "door"; // trace: the sigil she draws in one stroke over its faint guide
  // duel: a battle of wits against `by` (a character key): each round the foe says something and she picks the one
  // answer that beats it, before the line thins away (`within` here is each round's time, default 10 s). A wrong or late
  // answer goes to `fail` when there is one; otherwise the foe laughs and the duel starts again.
  by?: string;
  rounds?: DuelRound[];
  done?: string; // find, trace, duel: what the screen says when she wins (the result, shown, not narrated)
}
export interface DuelRound {
  line: string; // what the foe says
  options: string[]; // her three answers, shown shuffled
  answer: number; // which of `options` wins
  // other answers that also hold her ground, in another way (playthrough C25, 2026-11-15: a gentler or cheekier Aurie
  // was told "Wrong" for an answer that stood up to them)
  also?: number[];
}
/** A choice made with the body: keep holding to the end for one choice, let go early for another. */
export interface HoldChoice {
  prompt: string;
  ms: number;
  hold: string; // choice id taken by holding to the end
  release: string; // choice id taken by letting go
  whispers?: string[];
}

/** The freeze-frame choice (owner, 2026-11-21: "make player go into tough situation and then pause to give player 2
 *  option what to do before going to next scene"; "Hesitating is a choice"): at the scene's choice the picture stands
 *  still, two answers appear, one under each thumb, and a line drains. If it runs out she has hesitated: `late` plays.
 *  Each side lists choice ids, and the first she can take is the one shown (the stone, when she has it at home). */
export interface Crisis {
  sides: [string[], string[]];
  late: string; // the choice hesitating amounts to: the moment passes, or someone else acts
  froze: string; // what hesitating is, as her act like any choice ("*I hesitate in the doorway.*"): shown, journalled, remembered
  within?: number; // ms she has (default 10 s, as long as a duel's round)
}

export interface Choice {
  id: string; // e.g. "1.2.A" — also the conversation exit id
  text: string; // what Aurie says or does, first person; tapping it says it to the character
  aftermath?: Beat[]; // what happens next because of this choice, narrated
  effects?: Effect;
  effectsIf?: { flag: string; effects: Effect; ripple?: string }[]; // extra effects when an earlier flag is set
  requires?: Requires; // hidden when not met; the AI cannot steer to it either
  next: string; // scene id
  remembered?: string; // shown as the choice is made when it will matter later ("Hob will remember that.")
  branch?: Branch[]; // go somewhere else instead of next when an earlier deed qualifies (first match wins)
}

/** An alternate route: taken instead of `next` when the player's earlier deeds meet `requires`. */
export interface Branch {
  requires: Requires;
  next: string;
}

/** Something the player's words or actions can cause, chosen live by the AI from this authored menu. */
export interface Consequence {
  when: string; // what the player must say or do to earn it (shown to the AI)
  effects?: Effect;
  trust?: number; // change to the speaking character's trust in Aurie (in free play: whoever was with her)
  fear?: number; // change to the speaking character's fear of Aurie (in free play: whoever was with her)
  who?: string[]; // free play: of those with her, only these feel it (the other mother, not the other father)
  ripple?: string; // a diegetic line shown when it fires ("Somewhere above, a man begins to weep.")
  echo?: { text: string; knownBy: string[] }; // a story fact later characters may know and mention
  requires?: Requires; // only on the menu when earlier events make it possible
  // In a stretch she steers herself (Imagine.moves) a move may be an ARRIVAL: her own play has reached one of the
  // story's fixed moments. `takes` names a choice of the scene: the stretch ends and that choice plays as if she had
  // picked it (its filmed aftermath, its effects, its next). `ends` ends the stretch with no choice taken: the scene
  // goes on to its talk, its choices or its next (a `branch` can read the flag this move set).
  takes?: string;
  ends?: boolean;
}

export interface Conversation {
  character: string; // key into the book's character cards
  loop?: string; // reaction-loop file key when this talk has its own set (react/<loop>-<mood>.mp4); defaults to character
  name?: string; // on-screen name when it differs from the character key ("The Three")
  speakerNames?: Record<string, string>; // on-screen names for labelled speakers ("DESIRE" -> "Desire")
  maxTurns: number; // 0 = open-ended (hub)
  canon: string[]; // facts the character may never contradict
  exits: Record<string, string>; // choice id -> what reaching it looks like
  opening?: string; // the character's first line if the player stays silent
  possibilities?: string[]; // likely approaches and how the scene bends to each (keeps improvisation on-story)
  suggestions?: string[]; // extra lines offered under Ideas that keep the talk going (questions, not exits)
  senses?: string[]; // what can be smelt, touched or heard in this room (second reply rules: one in every reply)
  watchers?: string[]; // who else remembers this talk: the people a joint character is made of, or someone listening
  // Where the talk itself happens when it is not the scene's room (a dream she reaches into): memories of it are filed
  // here (play, 2026-11-15 C24: old Alex placed the boy's kite "in the cellar, not the garden").
  where?: string;
  // Sure-fire exits checked by the server after the model answers: when her line matches `player` (and the
  // character's previous line matches `afterCharacter`, if given), the scene ends on `exit` whatever the model said.
  triggers?: { exit: string; player: string; afterCharacter?: string }[];
  consequences?: Record<string, Consequence>; // tag -> consequence; each fires at most once per playthrough
  // A talk against the clock (the Oldest Game): after each of the character's lines she has `within` ms to answer,
  // shown as a thinning line over the box; when it runs out the scene takes `exit` (one of its own choices).
  timeout?: { within: number; exit: string };
}

/** A stretch she steers herself (owner, 2026-11-11, from his wife's Emochi play: "they generate the next thing that
 *  happens"): after the scene's beats she says, types or taps what she does, and the story answers with a short written
 *  beat of several voices, two or three times, before the authored story calls her back (plan-coraline.md, section 5). */
export interface Imagine {
  prompt: string; // what the screen asks her
  // The other side of the door, a dream, or (owner, 2026-11-14: "the game can be leading but the player gets to
  // generate its subsequent scene") the real house, which stays ordinary: nothing there is magic or answers her.
  where: "other" | "dream" | "real";
  place: string; // the room as it stands, for the writer and for a picture of it: what is here, how it looks
  cast: string[]; // who is here and may speak (character keys); the narrator always may
  offers: string[]; // her first three ways in; after that each beat brings three new ones
  things?: ImagineThing[]; // things in the picture she can tap
  senses: string[]; // what can be smelt, touched or heard here: every beat uses one
  maxBeats: number; // 2 to 12 beats at most, then the story calls her back (she may arrive sooner: see Consequence.takes)
  goal?: string; // where the story is leading her: the fixed moment this stretch ends at (needed past 3 beats)
  back: Beat[]; // how the story calls her back, in its own voice
  moves?: Record<string, Consequence>; // what her acts here can change in the story (each at most once)
  watchers?: string[]; // who comes to know what she does here without being in the room (the other mother, in her own house)
  // Free play (owner, 2026-11-18: "the AI writes the next scene and follows you anywhere"): the places of the book she
  // may go to from here (Book.places keys, the first being where the stretch starts); the picture follows her and
  // whoever is there may speak. `away`: people not at home this time; `leanFrom`: the beat from which the place leans
  // toward the goal (half of maxBeats if not given).
  roam?: string[];
  away?: string[];
  leanFrom?: number;
  // The open house (module 1, owner 2026-11-21: "start module 1"): no beat limit and nothing leading her. She plays until
  // she taps Walk on or her own acts reach one of the story's filmed moments (a move with takes / ends). `maxBeats` is
  // then only how far the reply check walks it, and `goal` only tells the writer what is still ahead.
  open?: true;
}
/** A place of the book's world she may walk to in free play. */
export interface Place { name: string; where: "other" | "dream" | "real"; describe: string; still: string; people: string[] }
/** A thing in the picture she can tap: where it is (as a find's spot: 0..1 of the picture) and what tapping it does. */
/** One thing she said or did: where, who saw or heard it, her own words, and what came of it. */
export interface Recall { id?: string; at: string; by: string[]; her: string; then?: string } // id: the scene; at: the place, in plain words
export interface ImagineThing { id: string; label: string; line: string; x: number; y: number; r: number }

/** One written beat of an imagined stretch: a few short paragraphs, each the narrator's or one character's spoken words. */
export interface StoryBeat {
  paragraphs: { who: string; text: string }[]; // who: "narrator" or a character key
  mood: string;
  mark: { what: string; later: string } | null; // something lasting she did, and how someone deals with it later
  moves: string[]; // tags from the scene's moves her act has earned
  ambience: string | null; // from the book's own lists (Book.sounds), so a made-up beat is never silent
  music: string | null;
  sfx: { id: string; at: number }[]; // at: the paragraph it belongs to
  offers: string[];
  seen?: boolean; // what she did is an action or a change to be seen: its picture is drawn unasked (unsaid: not judged)
}

export interface Scene {
  id: string;
  title: string;
  type?: "scene" | "hub" | "end";
  pov: "3P" | "POV";
  beats: Beat[]; // the scene as narrated moments, played in order before any conversation
  holdChoice?: HoldChoice; // the decision is a hold, not buttons (the other choices stay as small links)
  crisis?: Crisis; // the decision is a freeze-frame: two answers against a draining line, and hesitating is an answer
  summary?: string; // what the AI should know has just happened (defaults to the beats' text)
  recap?: string; // one line for "Story so far" once the scene has been played
  fx?: Fx; // ambient motion for the whole scene
  music?: string; // music track id for this scene (plays until a scene names another; "none" stops it)
  ambience?: string; // looping background bed for this scene only (rain, fire, crowd); file audio/ambience/<id>.mp3
  episodeTitle?: string; // micro-episode title shown as a card when this scene opens
  innerVoice?: boolean; // ask the AI for Aurie's private thought before choices
  imagine?: Imagine; // a stretch she steers herself, after the beats and before the talk or the choices
  conversation?: Conversation;
  choices?: Choice[];
  next?: string; // for scenes with no choices
  branch?: Branch[]; // alternate routes instead of next, for players whose earlier deeds qualify
  retryFrom?: string; // a dead end (type "end"): the story goes back to this earlier scene, undoing everything since
  report?: boolean; // the book's final end card: show her Reading (a personality report from her choices)
  ending?: boolean; // one of the book's endings, named on her Reading (part ends are not)
  source?: string; // where the scene comes from in the planning documents ("story map 4.3")
  where?: string; // the place in plain words, as a character would name it later ("the garden of the real house"): memories are filed under it
}

export interface Book {
  id: string;
  title: string;
  narrator?: "you"; // the narrator speaks to her ("you"), never of her ("she", "Aurie"): set by scripts/you-apply.mjs with the book's words
  hero: string;
  trait: Trait;
  relic: string;
  start: string;
  scenes: Record<string, Scene>;
  status?: "planning"; // a branch skeleton: visible in the Developer menu, its door still locked on the title page
  signedOff?: Record<string, string>; // batch letter -> when and by whom it was signed off (plan rule 12: no narration before)
  dense?: string[]; // batches rebuilt to the Sandman's density: one short sentence per beat, a picture on most beats
  unvoiced?: boolean; // a pilot: its narration is not recorded yet, so lines show for their reading time with no "voice did not arrive" note
  replyWaiver?: string; // the "at" of a failed reply check the owner accepted; or "<at>+<fingerprint>" for prompts changed after it (check-story.mjs)
  replyRules?: 2; // the second set of reply rules (plan-coraline.md, section 2): the character's own mask, her turn left to her, the senses
  places?: Record<string, Place>; // the world she may roam in free play (Imagine.roam)
  sounds?: { music: string[]; ambience: string[]; sfx: Record<string, string> }; // every sound the book owns (sfx: id -> what it is), the lists a written beat may pick from
  renamed?: Record<string, string>; // a scene id that was changed -> its new id, so a save made before the change lands in the same place (scripts/check-saves.mjs)
  feathers?: Record<string, [number, number]>; // Matthew the raven hidden in one still per chapter: still id -> his centre (0..1 of the picture's width, height)
}

/** What research found of a person (production/profiles, owner 2026-11-27): lib/story/profile.ts gives it to the writers. */
export interface Profiled {
  mind?: string; // how they think: values, fears, what they notice, how they size her up
  speech?: string; // how they talk on the page: words, rhythm, habits, what they never say
  sayLike?: string[]; // three lines of our own in their voice, for the sound only
  reacts?: { kindness?: string; hostility?: string; flirting?: string; magic?: string; fear?: string; questions?: string };
  bonds?: string; // their ties to the others of the book
  young?: boolean; // under eighteen: nothing sexual, ever
}

export interface CharacterCard extends Profiled {
  name: string;
  voice: string; // how they speak
  wants: string;
  knows: string[];
  secrets: string[]; // revealed only when earned
  redLines: string[]; // things they can never do or grant
  noOrders?: boolean; // they never tell her what to do, where to go or where to look: such sentences are cut (lib/story/orders.ts)
  misnames?: string; // they never get her name right: in their words her name becomes this (lib/story/misname.ts)
  address: string; // how they address Aurie
  person?: string; // the card of the same person at another age or in another state (Alex at eight is "alex"): they share one memory of her
  look?: string; // how they look, in words, for a picture made while she plays (until an approved sheet is attached instead)
  ttsVoice?: string; // gateway voice id
  voiceDirection?: string; // how the voice actor should deliver this character's lines
  // Characters who are several people (the Three): replies label each part "MAIDEN: ...", and each label has
  // its own on-screen name and voice.
  speakers?: Record<string, Profiled & { name: string; ttsVoice?: string; voiceDirection?: string; misnames?: string }>;
}

export interface PlayerModel {
  playStyle?: string;
  leans?: Record<string, number>;
  interests?: string[];
  favouriteCharacters?: string[];
  dislikes?: string[];
  memorableLines?: string[];
  humour?: string;
}

export interface Profile {
  name: string;
  traits: Record<Trait, number>;
  relics: string[];
  completed: string[];
  flags: Record<string, Record<string, boolean>>;
  vars: Record<string, Record<string, number>>;
  memory: string[]; // episodic notes, newest last
  // What she said and did, and who was there (book id -> newest last). Each character is told only what they witnessed,
  // so each has a memory of their own; the storyteller is told all of it. Owner's wife, of games like this: "what she
  // answers, later in the game the game doesn't remember there is a pre-context" (2026-11-14).
  recall?: Record<string, Recall[]>;
  relations: Record<string, { trust: number; fear: number }>; // each character's feeling toward Aurie, -5..5
  echoes: { text: string; knownBy: string[] }[]; // story facts her choices created, for later characters
  playerModel: PlayerModel;
  position: { book: string; scene: string } | null; // where she last played: the book she is in now
  places?: Record<string, string>; // book id -> the scene she is at in that book (each book keeps its own place)
  journal?: { scene: string; recap: string; choice?: string; book?: string }[]; // `book` since 2026-11-25: scene ids repeat across books // what she has lived through, for "Story so far"
  visited?: string[]; // Sandman scene ids reached, latest visit last (chapters, and how other books remember it)
  visitedBy?: Record<string, string[]>; // the same for every later book, kept apart because scene ids repeat between books
  checkpoints?: Record<string, Checkpoint>; // "<book>:<scene>" -> her state on arriving there, for dead ends that send her back
  syncCode?: string; // cloud save code, to continue on another phone
  readings?: Record<string, Reading>; // book id -> her Reading at the end of that book (kept when she plays again)
  lastPlayed?: number; // when she last played (ms), so a letter can wait for her after days away
  lettersRead?: number; // when the last letter-while-away was shown (ms): one per absence
  marks?: Record<string, { what: string; later: string }[]>; // book id -> lasting things she did in imagined stretches, newest last
  feathers?: Record<string, string[]>; // book id -> the stills where she found Matthew and kept his feather (kept when she plays again)
}

/** The personality report written at the end of a book from the choices she actually made. */
export interface Reading {
  key: string; // which ending and which choices it was written from; a different playthrough gets a new one
  archetype: string;
  tagline: string;
  dims: { name: string; low: string; high: string; score: number; because: string }[]; // score 0..100
  depth?: { strengths: string[]; shadow: string; fears: string; love: string };
  dream?: { title: string; realm: string; gifts: { to: string; dream: string }[]; nightmare: string }; // what she becomes in the book's own terms (Sandman: what kind of Dream she is)
  below?: { title: string; talent: string; trade: string; cameBack: string }; // Neverwhere: her title, Talent, trade and who came back for her
  moments: string[]; // her own choices, word for word, that defined her
  letter: string; // a few lines from Lucienne
  found?: string[]; // ending scene ids she has reached in any playthrough of this book
}

/** Everything a dead end rolls back: what she is, what she has done, and what the world remembers. */
export interface Checkpoint {
  traits: Record<Trait, number>;
  relics: string[];
  flags: Record<string, boolean>; // this book's flags
  vars: Record<string, number>; // this book's vars
  relations: Profile["relations"];
  echoes: Profile["echoes"];
  journal: NonNullable<Profile["journal"]>;
  memory?: string[]; // what the characters remember of her (older checkpoints lack it)
  recall?: Recall[]; // this book's (older checkpoints lack it)
}

export interface DialogueReply {
  dialogue: string;
  narration: string | null; // what physically happens in the scene in response to her words or actions
  inner_thought: string | null;
  mood: string;
  decision: string | null;
  consequences: string[]; // tags from the scene's consequence menu that her latest input has earned
  trust_delta: number; // -2..2, the speaker's change in trust
  fear_delta: number; // -2..2, the speaker's change in fear
  memory_note: string | null;
  offers?: string[]; // three things Aurie might say or do next, each a different stance, written from this very line
  voice?: { speaker?: string; audio: string | null }[]; // the spoken line, already voiced (base64 mp3 per speaker)
  voicePending?: boolean; // the words came first; the voice follows on the next line of the same response
  leak?: string; sense?: string; // second rules only: the stage line is built from these two on the server, then they go
  ask?: boolean; // her words did not plainly choose an ending and the talk must end: show her the scene's choices
}
