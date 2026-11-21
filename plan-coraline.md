# Coraline, Part One: build plan

Written 2026-11-11 after the owner's three questions (are the reply qualities built in; how do the first two books
lead into this one; is there sound) and Charmaine's four Emochi screenshots. Nothing here is built. Lines in quotes
are proposals: narration is recorded only after the owner signs it off.

Reads with: `story-map-coraline.md` (the scenes), `bridges.md` (the six-part link), `production/emochi-research.md`
(the FlowGPT study), `production/directing-method.md`, `LIKENESS.md`.

**Part One = the link from the library + Episode 1 (5 scenes, the real house) + Episode 2 (6 scenes, the other
house).** The two are built together because the free play she likes only begins in Episode 2.

---

## 1. What her screenshots show, and what changes because of them

Her story: persona "Bella", character "Liam" (a mafia boss), 150 messages in, free "Vanilla" model.

| What is on her screen | What it means | Change to the plan |
|---|---|---|
| One reply is about 130 words in four paragraphs, novel prose, third person | She likes to *read a scene*, not trade one-liners | Our talk lines are capped at 28 words. Coraline gets a second reply form, the **story beat**: 3 to 4 short paragraphs, 90 to 130 words |
| Viktor and Liam both speak in one reply | An ensemble, not one voice | A story beat may carry up to three speakers plus the narrator, each in their own voice |
| The scene is one she is **not in**: his men drag him from the bin and drive him to a clinic | The story shows what her act did after she left, and what people say about her ("You don't handle a hurricane") | **Cutaways**: after she leaves the other flat, a short scene of the other mother and the rats talking about her |
| She beat a crime boss and threw him in a bin, and the story took it seriously (three broken ribs) | Her acts land hard and the world keeps the damage | An imagined act leaves a mark that stays: a broken thing stays broken, and is named again later |
| "She's perfect." He is obsessed with the woman who hurt him | The other person's fixation on *her* is the pull | The other mother is exactly this: she wants Aurie more the more Aurie defies her. Written that way from 2.2 |
| It ends: "tell her... next time she's going to have to find a bigger bin" | Every beat ends on a hook aimed at her | A story beat's last paragraph is a promise, a threat or a dare addressed to her |
| A speaker button and a picture button beside **each paragraph** | She chooses which moment to hear and which to see | Same two small buttons on each paragraph of a story beat |
| The pictures show the scene from outside, her own character in it, dark, near-monochrome with red | She likes seeing herself in the scene | See section 5: her face cannot be drawn live, so she is shown from behind, in silhouette, or by her hands |
| Dry, dark humour ("like a prize-winning pig") | Tone | The cat and the narrator carry it; Gaiman's own register |

---

## 2. The reply qualities: where each one lives and how it is checked

Kaon's nine groups, most frequent first. "Now" is the live prompt in `app/src/app/api/dialogue/route.ts`
(`buildSystem`) as it stands today.

| Quality | Now | Added for Coraline | The failing check (`check-replies`, new) |
|---|---|---|---|
| **Answers her emotional state** (17%) | **Yes.** "READ HER FIRST": a private `subtext` line on what she feels beneath her words, then answer that | Unchanged | A judge reads her line, the `subtext` and the reply: fail if the reply answers only the literal words |
| **Gap between what the character shows and means** (16%) | **No.** `subtext` reads *her*, not the character | New private field `mask`: "what you feel" and "what you let her see". The spoken line must fit the second and leak the first once (a pause, a too-quick answer, a hand that stops). The other mother is all mask | Fail if `mask` is empty, or if the spoken line states the hidden feeling outright |
| **Stays in character and setting** (13%) | **Yes.** Voice, wants, knows, secrets, red lines, canon | Coraline cards written to the map §6 notes (she never admits the snow globe, never plays fair; the cat never gives its name) | Fail on any red line or canon line contradicted; fail on modern slang |
| **Leaves her room to act** (12%) | **Partly.** "End on something that invites her to decide" | Plain rules: never write what Aurie says, does, thinks or feels. A blank or one-word line from her is silence, not consent. A story beat's last paragraph ends open | Fail if a reply contains Aurie speaking or acting; fail if a silent test line is treated as agreement; fail if the last sentence closes the scene with no exit set |
| **Physical action and the senses** (12%) | **Partly.** "One concrete physical or sensory detail when it helps" | Required, not optional, in the other house: one thing she can smell, touch or hear in every beat, drawn from the map's list for that room | Fail if no sense word from the room's list appears across two beats running |
| **Narrative style and tone** (9%) | **Yes.** "Adult, literary, Gaiman register" | Coraline register: plain words, short sentences, dry | Judge compares against three sample paragraphs of the novel's rhythm |
| **Grounded in what was said** (7%) | **Yes.** "Turn a phrase she used back to her"; memory of her last 12 deeds | Marks: things she broke, took or promised in imagined beats are listed in the prompt for the rest of the book | Fail if a listed mark is contradicted |
| **Relationship and power** (7%) | **Yes.** Trust and fear numbers colour each line | Adds `hold`: who has the upper hand this turn. When Aurie defies the other mother and lands it, the room shows it (the rats go quiet, the other father looks at her) | Fail if trust or fear moves by 2 with nothing in her line to earn it |
| **Moves the scene forward** (7%) | **Yes.** Steering toward the exits | Imagined stretches end after 2 to 3 beats on the scene's named return beat | `check-story`: every imagine window names its return beat |

Two more rules from Kaon's findings, both checked: no line repeated or closely paraphrased within four turns (the
top player complaint), and "Not like that" taps are counted per scene, so a scene that draws many is rewritten.

`check-replies` runs 12 fixed test turns per character (kind, cruel, silent, absurd, an action, a question, a
refusal, and so on) through the live prompt and fails the build on any rule above. It joins `npm run deploy` beside
`check-story`.

---

## 3. How the Sandman and Neverwhere lead her here

The six parts of `bridges.md`, made exact. Nothing in the two earlier books is edited; Coraline reads their saves.

### 3a. The reason to go: three dreams that stopped

In the library, a black cat is sitting on the reading table, on the open ledger. Cats walk between dreams in the
Sandman, so it needs no door. Lucienne shows what it is sitting on: three children's dreams in the ledger that
stopped in the middle of a sentence, long ago, and were never closed ◆. Their dreamers are somewhere no dream can
reach. The Queen of Dreams cannot enter that place as herself; it is not the Dreaming and it was never hers. She can
only go the way it takes children: small, bored, new to a house, through a door that opens on bricks.

That is the Sandman's thread (she is Dream; lost dreamers are hers to find) and Neverwhere's (the people who fall
through the cracks, the lost child Anaesthesia) tied to the three ghost children of Coraline 3.8, whom she will find
behind the mirror. The player learns in scene one why this matters to *her*.

### 3b. One opening per ending: scene 0.1 "The library between"

Same scene title as in both earlier books. One still each.

| Where she stands | How Coraline opens |
|---|---|
| Neverwhere unfinished | The Neverwhere door still rattles. The cat sits with its back to it, facing the small one: that will keep; this will not |
| Neverwhere **A**, went back with the marquis (23.1) | She wakes with the silver key. The cat: you followed a man through a wall because he yawned at you; this door will be politer |
| Neverwhere **A**, Door opened the wall (23.2) | The cat: you know a girl who opens doors. This one was opened by something that should not be able to |
| Neverwhere **B**, Lady of the Underside (23.3) | The cat finds her at the Floating Market, between two stalls. A lady with a barony can still be fetched by a cat |
| Neverwhere **C**, the grey Saturday life (23.4) | Lucienne never shelved the book. The cat walks across the picture the girl from Computer Services hung. Lucienne shelves Neverwhere at last as Aurie stands |
| On top: the Sandman ended at the Wake (end-A) | Daniel is at the shelf; he reads the three stopped dreams aloud and cannot finish them either |
| On top: the Sandman unfinished, or any other ending | No Daniel; Lucienne reads them |

### 3c. The thread from Gaiman's own text: keys

She arrives carrying the silver Angel's key on its thread (Neverwhere's relic, in her hand in its last scene). In
Coraline 1.2 her mother takes down "the oldest, blackest key". In 2.1 the black key is "colder than the silver one
ever was" (only if she holds it). In 3.5 the silver key rattles in the door home and does not fit: relics are not
shortcuts. At the end the black button key lies on the reading table beside the silver key and the pouch of sand.

### 3d. The way in: three beats, with their sound

| Beat | Picture | Sound |
|---|---|---|
| **Approach** (library, 5 s) | Aurie walks to the small brown door; the cat goes ahead. Lucienne: "It is a small door. Most of the important ones are." | Library ambience full: lantern, pages. Library music bed |
| **Threshold** (library, 10 s) | The door opens on rain; drizzle blows across the reading table; the lantern flame leans. Inner voice, one line. She sits. **Her act:** she presses and holds to close her eyes | Cue: door-creak-old. Rain ambience rises under the library's over 8 s. Library music thins to one held note |
| **Arrival** (Coraline, 10 s, clip) | The same door from the other side, closing: now a drawing-room door in the corner. A woman in a blue hooded coat seen from behind at a rain-streaked window. **Her act:** she holds to open her eyes | Library sound finishes fading. Old-house ambience: a clock, pipes. The book's piano enters only on the first narrated line |

No black frame, no page of words (the immersive-opening rule).

### 3e. Death at the dead ends

Coraline has two: accepting the buttons (2.6C) and leaving without her parents. At each, her sister is waiting, the
shared clip reused from Neverwhere at no cost: you don't die in a dream, little sister; you wake. The picture cuts at
the needle; Aurie is never shown with buttons (standing rule). She is rolled back a few scenes.

### 3f. Echoes in Part One (read from her saves; words only)

| Coraline scene | If earlier she... | Then |
|---|---|---|
| 1.3 the dream of the rats | met the Corinthian (Sandman) | Inner voice: she has met a thing that kept other people's eyes |
| 1.4 the fog | crossed Night's Bridge (Neverwhere 6.2) | She counts herself when she comes out of it, and does not know why |
| 1.5 the stone | kept the feather (Neverwhere) | It goes in the same pocket. Miss Spink: a girl who keeps things. Good |
| 2.2 the other mother's table | sat across from Lucifer (Sandman 2.6) | **A new choice:** "I have been offered everything before. By better liars." Counts as refusing; she is wary from then on |
| 2.4 the cat | took Matthew (Sandman) | The cat: you keep a raven. I have decided not to mind |
| any | always | Her mercy and loyalty numbers arrive with her |

`check-story` already fails the build if any of these names a scene or flag that does not exist.

---

## 4. Sound: every scene has music, a room tone and effects

Three layers, as in both earlier books, and the standing rules hold: music never louder than the voice
(`level_audio.py`), `audit_sound.py` must pass, beds at least 55 s, every effect checked by ear before it is kept.
All made locally at no cost: music with `tools/gen_music.py` (MusicGen), room tones with `tools/gen_ambience.py`
and effects with `tools/gen_sfx.py` (AudioLDM 2).

### 4a. Music beds (11 new)

| Bed | What it is | Where |
|---|---|---|
| rain-day | Upright piano, few notes, a lot of air. Plain on purpose | 1.1, 1.2, 2.1 |
| hall-night | Low bowed strings; a dry ticking figure | 1.3 |
| rats-dream | Small drums and a toy piano, a marching round | 1.3 dream, 2.3 |
| fog | Muted clarinet over harp harmonics | 1.4 |
| parlour-waltz | A faded music-hall waltz, as if from a gramophone in the next room | 1.5 |
| other-welcome | **The rain-day tune again**, now warm: celesta, strings, a hummed line. A little too sweet | 2.2, 2.3 |
| beldam | The same tune on a music box, one note flat | 2.2 when she refuses; 2.6 |
| cat | Plucked double bass and brushes. Dry | 2.4 |
| theatre | A pit orchestra overture, slightly out of tune | 2.5 |
| buttons | The beldam bed stripped to one held note and a needle-thin high string | 2.6 |
| meanwhile | The music box alone, slower | The cutaways |

The passage between the houses has **no music**, only its room tone. The library reuses its existing bed.

**The copy decays in the music too.** `other-welcome` will exist in four states across the book: perfect (Part
One), one instrument a quarter-tone flat (Episode 3), flat and boxy like a photograph (Episode 4), then only the
scratch of its rhythm. Part One uses the first and lets the second in for the last ten seconds of 2.6.

### 4b. Room tones (9 new loops, 3 reused)

old-house-day (a clock, pipes, far traffic) · fog-garden (dripping, everything muffled) · parlour (a clock, a dog
snoring, knitting needles) · store (shop murmur, a tannoy) · other-kitchen (a pan, a kettle, a fire that is too
cosy) · other-bedroom (clockwork ticking and whirring) · other-garden (crickets that stop when she moves) ·
theatre-house (dogs panting and shifting in velvet seats) · passage (slow air, like breath, far too big).
Reused: rain, night-room, the library.

### 4c. Effects (30 new)

| Scene | Cues |
|---|---|
| Link | door-creak-old, cat-land |
| 1.1 | pebble-plop-well, long-grass, cat-drop-wall |
| 1.2 | rain-on-pane, typing-keys, key-clink-doorframe, key-turn-clunk, bricks (a palm on brick) |
| 1.3 | scuttle-ttt, long-creak, light-switch |
| 1.4 | boots-wet-steps, mice-feet |
| 1.5 | teacup-china, stone-in-palm |
| 2.1 | chair-drag, key-cold-clink, key-turn-clunk, cold-air |
| 2.2 | pan-sizzle, chair-scrape, buttons-click (two taps, like fingernails on glass) |
| 2.3 | windup-angels, skulls-chatter, rats-pour |
| 2.4 | bulbs-buzz, cat-land |
| 2.5 | torch-click, unicycle, knife-thud-board, dogs-applause, chocolate-box |
| 2.6 | buttons-on-china, needle-ting, hand-scuttle, heartbeat, armchair-settle |

### 4d. Animated overlays (standing rule: every scene has one, above the picture)

Rain streaks (1.2, 2.1) · fog drift (1.4) · dust in a shaft of light (drawing room, parlour) · red points in the
dark (1.3, 2.3) · bulbs flickering blue and red (2.4, 2.5) · black thread drifting like weed (2.6) · the passage
walls breathing.

### 4e. Sound in the parts she imagines

A generated beat is never silent. With each story beat the model also returns, from **closed lists** (the tables
above): one room tone, up to two effects with the paragraph each belongs to, and one music bed. The player plays
them exactly as it plays authored beats. A name not on the list is dropped and logged; `check-replies` fails if the
test turns return any. So if she writes that she kicks the kitchen table, she hears chair-scrape and the other
kitchen, under the beldam bed.

### 4f. Voices

Cast voices are chosen with their character sheets and approved the same way. One known problem to solve first: both
main voice channels at the gateway are gone, so live lines come from the backup voice at 10 to 19 s each. A
four-paragraph story beat cannot wait a minute. So: the words show at once; the first paragraph's voice is made
first and plays when ready; the rest are made side by side in the background; and each paragraph has its own speaker
button, as on her Emochi screen. The pilot measures this before anything else is built on it.

---

## 5. The parts she imagines: exact behaviour

**Where.** Only where the map marks it, and only on the other side of the door, with one exception: the dream at
the end of 1.3 (she is Dream; a dream is hers to steer). Part One has five: the 1.3 dream, 2.2 at the table, 2.3
the bedroom, 2.3A exploring the flat, 2.5 on the stage.

**How she moves.** Three ways, always all three: tap one of three offered lines; type or speak her own; tap a
thing in the picture (the wardrobe, the toybox, the hall picture of the boy and the bubbles).

**What comes back.** A story beat as in section 1: 3 to 4 paragraphs, 90 to 130 words, up to three speakers and the
narrator, last paragraph a hook aimed at her. Paragraphs appear one at a time with their voice, never a wall of
text. Then three new offers.

**Marks.** What she breaks, takes, promises or names is stored and stays true: listed to the model for the rest of
the book, and named again by someone later (rule 2 above; the screenshot's "three broken ribs").

**How long.** Two or three beats, then the scene's return beat arrives in the story's own voice (the other mother
calls her to dinner; the cat is on the wall). She can end it sooner by walking on.

**"Not like that."** For five seconds after a beat: gentler, stranger, faster, or her own words. One rewrite.

**Pictures.** A small picture button on each paragraph; the first beat of each window draws one unasked. The picture
arrives 20 to 40 s after the words, as ink bleeding into paper, which suits a world still being made for her. Drawn
as one to three comic panels in ink and wash, near-monochrome with one colour (the red of the other mother's nails).
**Her face is never drawn live:** the likeness audit runs on this computer, not on the live site, so it cannot check
a picture made while she plays. Aurie appears from behind, in silhouette, or as her hands. Her face stays in the
authored stills and clips, which are audited. Cap: 6 pictures a chapter (about ¥3). All are kept on the reading
table as her own comic of the chapter.

**The effect on the story.** Eating, wearing or playing with the other mother's things in an imagined beat raises
FOG; politeness to the cat raises CAT_TRUST; COURAGE moves only if she was afraid and did it anyway (pillar 1). The
model proposes; the game allows only moves the scene lists.

**Cutaways.** Two in Part One, authored and recorded, with one generated paragraph inside each that uses her marks:
after 2.3 (the other father, alone, practising what to say to her) and after 2.6 (the other mother clearing the
china plate, the rats asking whether she will come back: "She will. They always want to be asked twice.").

**Offline.** Imagine windows, picture buttons and "Not like that" need the internet. Offline they are hidden and the
canon beat plays; talks fall to the story's choices as now.

---

## 6. Scene sheet

Per the cost rule, stills with an animated overlay by default; video for the key moment of a scene. Every scene has
at least two choices or a talk, never one button. A game in each chapter, on every road.

| Scene | Pictures | Her part | Music · room tone |
|---|---|---|---|
| 0.1 The library between | 1 still per opening (5), the ledger | Talk: Lucienne and the cat (open) | library · library |
| L.1 The small door | Approach still, threshold clip, arrival clip | Two eye-holds | library → rain → old-house-day |
| 1.1 The grounds | 6 stills, 1 clip (the cat on the wall) | 3 choices. **Game, find:** the boarded well in the long grass | rain-day · fog-garden |
| 1.2 The rainy day | 7 stills, 1 clip (the key, the bricks) | **Game, find:** the fourteenth door (the book's own counting game). 2 choices | rain-day · rain |
| 1.3 Something in the hall | 5 stills, 1 clip (the shadow) | 3 choices. **Imagine:** the dream | hall-night → rats-dream · night-room |
| 1.4 The fog | 6 stills | Talk: Mr Bobo, 3 exits | fog · fog-garden |
| 1.5 Tea leaves | 6 stills, 1 clip (the stone) | Talk: Miss Spink and Miss Forcible, 3 exits. **Game, trace:** the shape in the tea leaves | parlour-waltz · parlour |
| 2.1 The black key | 6 stills, 1 clip (the bricks gone) | 3 choices | rain-day · store → old-house-day → passage |
| 2.2 The other mother | 6 stills, 1 clip (she turns: the buttons) | Talk, 2 exits + the Lucifer echo. **Imagine:** at the table. **Game, find:** what is different in this kitchen | other-welcome → beldam · other-kitchen |
| 2.3 The other bedroom | 6 stills, 1 clip (the rats into the coat) | 2 choices. **Imagine:** the bedroom, then the flat. Cutaway 1 | rats-dream → other-welcome · other-bedroom |
| 2.4 The cat | 5 stills, 1 clip (the cat speaks) | Talk: the cat, 2 exits, first person and close | cat · other-garden |
| 2.5 The theatre | 7 stills, 2 clips (the coats open; the knife) | 2 decisions. **Imagine:** on the stage. **Game, duel:** hold still for the knife | theatre · theatre-house |
| 2.6 Buttons | 6 stills, 2 clips (the plate; the passage home) | Talk, 3 exits (one is the dead end, to Death). Cutaway 2 | buttons → beldam · other-kitchen → passage |

About 72 stills and 13 clips.

---

## 7. Cast, cost, order

**New character sheets (each shown to the owner and approved before use):** the mother, the father, the other
mother, the other father, the black cat, Miss Spink, Miss Forcible, the young Spink and Forcible, Mr Bobo, the
other Mr Bobo, the Scottie usher, the rats. Her parents are drawn Asian, as she is. Aurie's own sheet gains the
blue hooded coat, red scarf and yellow wellingtons. Lucienne, Daniel and Death are already approved.

**Cost, as an estimate before retakes:** stills about ¥35, clips about ¥50 (13 clips, about 6 s, ¥0.6 a second),
sheets about ¥15, live pictures in play about ¥3 a chapter, sound ¥0. **About ¥100 to ¥130 for Part One.**

**Order, each step with its check:**

1. **Pilot: scenes 2.2 and 2.3 only**, with placeholder pictures and two sheets (the other mother, the other
   father): the story beat, three ways to move, marks, "Not like that", live sound from the closed lists, the
   paragraph buttons, and `check-replies`. *Check:* `check-replies` passes; the owner plays it; voice wait measured.
2. Owner's word on the pilot, then the opening lines of section 3b for sign-off.
3. Sheets for approval; then stills and clips from the approved sheets; likeness audit on every face.
4. Sound: 11 beds, 9 room tones, 30 effects; `audit_sound.py` passes.
5. The link and Episode 1, then Episode 2. *Checks:* `check-story` (every road meets a game, every imagine window
   has a return beat, every cross-book echo resolves), the sense reads with fresh readers until a round is clean,
   the one-story audit.
6. Deploy only on the owner's word; `check-live` must pass.

---

## 8. Still the owner's to decide

1. Is "the third story" Coraline? (Assumed throughout.)
2. Story beats of 90 to 130 words, on a phone held sideways: right, or shorter?
3. Her face never in live pictures (from behind, silhouette, hands): acceptable?
4. The three stopped dreams as the reason to go (◆ not in any of the books): approve, or keep it to the cat alone?
5. The cutaways to the other mother (◆ not in the novel): approve?

---

## 9. The pilot, as built (2026-11-11)

The owner approved all five decisions of section 8 and said "pilot". Built: scenes 2.2 and 2.3, a cutaway (2.31),
with two placeholder rooms (nobody in them) and unrecorded pilot words. It is a hidden book: its door stays shut on
the Library page; it opens at `/play/coraline?from=2.2`.

| Piece | Where | What it does |
|---|---|---|
| Story beats | `app/src/app/api/imagine/route.ts` | Two calls: the four paragraphs first (to her at once), then the mark, the moves and three new offers while she reads |
| The panel | `app/src/components/Imagine.tsx` | Three ways to move; paragraphs one at a time with a speaker and a picture button each; "Not like that"; "Walk on" |
| Live pictures | `app/src/app/api/picture/route.ts` | Ink and wash; Aurie from behind only; six a book for now |
| Talk rules 2 | `app/src/app/api/dialogue/route.ts` | Only for books with `replyRules: 2`: the character's own mask, her turn left to her, the senses, no repeats |
| Reply check | `app/scripts/check-replies.mjs` | 12 test moves per scene part plus three in a row; a judge for the rules a count cannot see; record in `src/content/reply-check.json` |
| Story check | `app/scripts/check-story.mjs` | Imagined stretches: never the real house, three ways to move, a named return beat, sounds from the book's own lists; a rules-2 book ships only with a passing, current reply check |
| Sound | `tools/gen_sfx.py`, `gen_ambience.py`, `gen_music.py` | 6 effects, 2 room tones, 4 music beds for the pilot; a backup listener (Gemini) when the main one is down |

**Measured.**
- Who writes the beats: GPT-5.4 keeps the form (4 paragraphs, about 120 words) with words on screen in 6 to 7 s.
  Claude Haiku 5.5 writes the sharpest lines but took 10 to 17 s and timed out under load; Gemini 3 Flash is quick
  (3 s) and writes half the length. GPT-5.4 leads, Haiku backs it up (`MODEL_IMAGINE`, `MODEL_IMAGINE_FALLBACK`).
- This gateway hands over a Claude reply in one piece when it is finished, so a wait grows with the reply's length.
  That is why the beat is two calls and not one.
- Live pictures: 8 s (gemini-3.1-flash-lite-image) to 13 s when the gateway is well; 30 to 50 s, or nothing, when not.

**Not in the pilot yet:** recorded narration (no voice at the gateway on the day, and the words are not signed off);
character sheets (so live pictures invent the other mother's face each time: once her sheet is approved it is attached
to every live picture); the scrapbook on the reading table; the diary pages; going back to a fork; the theatre.

---

## 10. Led open play (owner, 2026-11-14)

Owner, after playing Part One as first built (five windows of two or three beats): "Isn't Coraline an open scripted
one? ... The game can be leading but the player gets to generate its subsequent scene." Then: "Build it. Pilot it. I
think we can have more endings but fixed ones." This section replaces "How long" and "Where" in section 5.

**The rule.** The story keeps its fixed moments (each filmed: its pictures, clip, game or talk). Everything between
them is hers: she says, types or taps what she does and the story writes the next scene. Each stretch has a `goal`
(the fixed moment it leads to); the writer follows her at first and leans toward the goal from the middle on.

**Arrivals.** Her own play can reach a fixed moment before her turns run out. A move with `takes` names one of the
scene's choices: the live beat stops at the edge of the act, the story calls her back, and that choice plays as if
she had picked it. A move with `ends` just ends the stretch (the scene's `branch` reads the flag it set). A call-back
line her arrival has already answered is left out (`unless: ["C_<MOVE>"]`).

| Scene | Where | Beats | Leads to | Her play can arrive at |
|---|---|---|---|---|
| 1.1 Exploring | real garden | 5 | the well, or the cat | finding the well; befriending the cat |
| 1.2 The rainy day | real kitchen | 4 | supper | the pizza; the stew |
| 1.31 A dream of rats | dream | 5 | the rats' song | (ends when the dream does) |
| 2.2 The other mother | other kitchen | 6 | the dinner | eating; refusing |
| 2.3 The other bedroom | other bedroom | 5 | staying to play, or leaving | going exploring; settling to play |
| 2.32 Exploring the other flat | other flat | 8 | leaving it | the garden (the cat first); the lit door (the theatre first); the blue door (home early) |
| 2.5 The theatre | other theatre | 6 | the volunteer | going up; keeping her seat |

39 beats at most (14 before), against about 240 written lines; six typed talks besides. The real house may be
steered now (`where: "real"`): the writer is told it stays ordinary, nothing there is magic, nobody has button eyes.

**Endings (fixed, each on video).** 2.99 The door locked (she said no). 2.96 The plate kept warm (she said she would
think about it). 2.97 The cat's road (she said no, and has been kind to the cat twice: the library, the garden, or
asking its advice). 2.98 Home early (she walked out of the other flat by the blue door: no cat, no theatre, no
buttons; Part Two must offer the buttons then). Dead end 2.69 For ever (she said yes), unchanged.
The three new endings reuse the passage and armchair clips and the drawing-room stills; none has a picture of its own yet.

**Checks.** check-story: a stretch of more than 3 beats needs a goal; a long stretch before choices needs an arrival;
`takes` must name a choice of its scene with no requirement. tests/led.test.mjs: the seven stretches, the arrivals,
the three ways out, the four endings. The sense read covers what the screen shows (prompt, offers, things, call-backs,
arrivals); the beats written while she plays are judged by check-replies, which has not been run on the new stretches.
Pictures: 12 live ones a book (6 before). A written beat costs about 0.023 yuan: a whole play of Part One, under 1 yuan of writing.

---

## 11. A memory for each character (owner, 2026-11-14)

Owner, from his wife: "such games usually don't have much memory: what she answers, later in the game the game doesn't
remember there is a pre-context. Make sure each character had their own memory." And: replies must answer what she
said, and scene and character must stay constant in style and looks.

**What was wrong.** The storyteller of the parts she steers was told only her lasting deeds (marks), never what she had
said. The talks were told one mixed list of her last twelve lines, to anybody, from any book.

**What is kept.** Every line she types or taps, in a stretch, a talk or a plain choice: where (the scene's `where`, the
place in plain words), who was there (`by`: the cast, the talk's character, and any `watchers`), her words, and the
first thing said back. 80 a book, in her save (`Profile.recall`); a dead end or a restart takes its memories back.

**Who is told what.** Each person in a stretch gets their own list ("REMEMBERS OF HER") and may speak only of that.
A talk's character gets "YOUR OWN MEMORY OF HER": if she asks whether they remember, they do, with the thing itself.
The narrator gets what she did where nobody was. Nobody is handed the whole record: when the storyteller had it, the
little dog in the theatre repeated what only the other mother had heard.
`watchers`: the other mother knows what happens in her own house (the dream's rats, the theatre); Miss Spink and Miss
Forcible, who talk as one at tea, each remember it, and remember there what either was told in the garden.

**Looks.** Each person's card look is given to the storyteller ("Looks, always") and to their own talk ("YOUR LOOK"),
and the place stays as described unless she changes it. Pictures drawn while she plays already use the room's picture
and each person's approved sheet; the young doubles' sheet was missing there and is added.

**Checks.** scripts/check-memory.mjs plays a short road with the real writer: the actresses remember the garden at tea;
the cat, who was not at the table, does not know what was said there; the other mother does, at the china plate;
nobody in the theatre repeats either. check-story: a scene where she speaks or acts needs `where`. tests/memory.test.mjs.

## 12. Mostly hers (owner, 2026-11-18)

Owner, after Part One opened: "Caroline is a open world until now still not fixed???" It had 358 written lines and at
most 39 beats she steered (one in ten), so it played as a scripted book with windows. Offered three ways (mostly hers,
keep the story and add freedom, free roaming), the owner chose "Mostly hers".

**The rule.** A scene keeps its fixed moment: the pictures and clips that carry a turn of the story, its game, its
talk, and the lines that bridge from the earlier books. The rest is hers. Lines are only cut or moved, never written:
a moved line keeps its recording (audio is filed under its words), so nothing new needed a voice.

| Scene | Written lines kept | Stretch | Leads to | Her play can arrive at |
|---|---|---|---|---|
| 1.1 Exploring | 7 of 12 | 10 (was 5) | the well, or the cat | the well; the cat |
| 1.2 The rainy day | 8 of 14 | 8 (was 4) | supper | the pizza; the stew |
| 1.3 Something in the hall | 4 of 7, 2 moved to the call-back | 6 (new, the dark flat) | the drawing room | the corner; watching; bed |
| 1.31 A dream of rats | 3 | 6 (was 5) | the rats' song | (ends with the dream) |
| 1.4 The fog | 7 of 14, Mr Bobo's 5 moved to the call-back | 6 (new, the fog garden) | Mr Bobo's message, then his talk | climbing the steps |
| 1.5 Tea leaves | 10 of 15 | (the talk is hers) | | |
| 2.1 The black key | 4 of 18, 6 moved to the call-back | 8 (new, the empty flat and the whole house) | the black key and the door | taking the key |
| 2.2 The other mother | 15 of 18 | 8 (was 6) | the dinner | eating; refusing |
| 2.3 The other bedroom | 6 | 8 (was 5) | staying or exploring | both |
| 2.32 Exploring the other flat | 6 | 12 (was 8) | leaving it | garden; lit door; blue door |
| 2.5 The theatre | 15 of 17 | 8 (was 6) | the volunteer | going up; keeping her seat |

80 beats at most she steers (39 before), ten stretches, five of them in the real house (kept ordinary: nothing magic,
nobody with button eyes). A beat is 90 to 130 words, so by reading time most of a play-through is hers; the six talks
are hers besides. A stretch may now run 2 to 12 beats; a stretch before choices needs an arrival (`takes` or `ends`)
unless a talk follows it. Endings and the dead end are unchanged and on video. Cost: about 1.8 yuan of writing for a
whole play at most.

**Checks.** check-story (12-beat limit, arrival rule), tests/led.test.mjs (ten stretches, 80 beats, five real), the
sense read by fresh readers of the changed chapters, and a new full reply check on the real writers.

## 13. Open Coraline: the owner's decisions (2026-11-20)

The research (reports/AI story games and Coraline plan.md) recommended an open house with no fixed ending. The owner
answered: "Go with your recommendations then do the repair!" So these stand, for Coraline only:

| Decision | What it means |
|---|---|
| The four fixed endings retire as endings | They become four of the ways an evening closes, each still on its clip ("every evening close plays on video" replaces "every ending plays on video" when module 3 is built) |
| "For ever" stays the one dead end | On video, rolling back to before the plate |
| "A game in every chapter" changes | To "every set-piece keeps its game, and every evening that reaches a set-piece meets a game" |
| When Coraline counts as read | After her first Reading |
| A separate key for the live site | Yes, made by the owner in Vercel, before open play goes live |
| New rooms and pictures per evening | A cap per evening: 6 new pictures an evening (my number, as the owner left it to the recommendation) |
| How hard failure is | Gentle: failures stick, but she can always rewind |
| The reply check | A full new run with the long walk added; ask again before any waiver |
| Her acts (owner, 2026-11-21) | "Her acts always happen": whatever she does happens as she says it, magic included, on both sides of the door and in talks. Kept, in the owner's words "set actors and actresses, style and all": the real house is never magic by itself and its people react as ordinary people; everyone answers as themselves; nobody new appears; live pictures keep the photographic film look and its style gate, drawn in the room she is in |

**The four repairs (done 2026-11-20, before any module).** 1. The phone counts the beats and sends the writer the true
number, with each exchange older than the last four as a short line (what she did, what came of it): counted from
the turns the server kept, the number could never pass 12, so the 14- and 16-beat stretches never reached their last
beat. 2. The reply check walks every free stretch to its end (58 beats in a row, in story order, her memory carried
from each into the next, a room every third beat and back to where she began), and check-story refuses a record without
that walk. 3. A move's trust and fear go to whoever was with her (or to those it names, `who`): they went to the first
of the cast wherever she was. 4. The live key is the owner's to make (production/budget.md, section 5); the voice price
was measured (production/budget.md).

The modules are built one at a time from here, each with its own checks and the owner's yes where a rule changes.

**Module 1, first part (2026-11-21, owner: "start module 1").** The four free stretches (1.1, 1.2, 2.1, 2.32) are open
(`imagine.open`): no beat limit, nothing leans her toward the next filmed moment (rule 9 tells the writer what is
still ahead only so it stays true), the panel shows where she is instead of a count, and she leaves by Walk on or when
her own acts reach a filmed moment (rule 10 stops there, after her act has happened). `maxBeats` is only how far the
reply check's long walk goes. check-story requires every free stretch in this book to be open. Not yet: one house
across the stretches with both houses open at once. That needs module 2 (set-pieces with a place and a condition),
because a room the story introduces later would otherwise be reached too early (fresh reader, 2026-11-18).

**She is understood (2026-11-21, owner: "When its open ended. The Ai user speak to. Must. Be able to remb the context
and history of the user input. Must be able to comprehend what user is asking for and if unsure please allow internet
research. The Ai must be able to understand user personality. Then reply accordingly.").** Four parts, all in
`app/src/lib/server/understand.ts`, used by the open stretches and the talks:

| Ask | What the game does |
|---|---|
| Remember | Each stretch keeps a running record (about 14 short notes, written by gpt-5.4-mini while she reads, kept on her phone and sent with every beat), so a stretch with no limit forgets nothing; people remember 10 earlier moments each in a stretch and 20 in a talk; 16 lasting marks |
| Comprehend | A first rule in both writers: a deed happens; a question put to someone is answered by them in their own way; a wish about the telling ("make it scarier") shapes the telling and is heard by nobody; a wish said aloud is words; slips, shorthand and other languages are read for what she means; if still unclear, the person asks her |
| Research when unsure | A line naming something new, niche, regional or slang from outside the story is looked up on the web first (gpt-5.4-nano, gpt-5.4-mini, gpt-4o-mini, then Wikipedia); the people meet the thing as it looks to them. Famous things and lines in the game's own words are not looked up (no wait) |
| Personality | From her fourth line, a portrait (how she plays, humour, what draws her, what she pushes away, whom she seeks out, her own words, six leanings) refreshed every third beat from her words in every book, kept with her; the telling and her offers suit her; nobody's voice, wants or "Never" change |
