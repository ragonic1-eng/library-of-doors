# Current Coraline gameplay (Library of Doors, Book Three): inventory and constraints, as of 2026-11-20

Local files only, read-only. Links are relative to the repo root `D:/Claude/Graphicnoval/EBOOK` (written as `../../` from this folder). "book.json" means `app/src/content/books/coraline/book.json`. Line numbers are as read on 2026-11-20. "Stretch" = an `imagine` block (a part the AI writes as she plays); "fixed" = authored, recorded lines with pre-made stills/clips; "talk" = a `conversation` with one AI-voiced character; "game" = a `gesture` (hold, find, trace, etc.).

## 1. Structure: every scene in order, what kind it is, endings, dead ends, links

### Takeaway
Part One is 23 scenes in a fixed spine (prologue, door, Chapters 1 to 4, two cutaways, four fixed endings and one dead end); 10 scenes carry an AI-written stretch (100 beats at most in total), 6 carry an AI talk, 7 carry a game, and every road still funnels into one of the scene's authored choices, a cutaway branch, and finally one of four authored, filmed endings that each say "Part Two is still being written".

### Cited Findings
- Book header: `id: coraline`, hero Aurie, trait `courage`, relic `button_key`, `start: "0.1"`, `replyWaiver: "2026-11-18T21:28:33.215Z"`, `replyRules: 2`; `narrator: "you"`; 14 `places`; sound lists of 13 music beds, 12 room tones, 37 effects — [book.json L1-17, L4212-4213](../../app/src/content/books/coraline/book.json)
- The book's own plan note: "2.99 closes Part One; Part Two is not written yet"; scene ids 1.31, 2.32, 2.51, 2.62, 2.69 are scenes "the map folds into its numbered ones" — [book.json `_plan` items 0 and 3](../../app/src/content/books/coraline/book.json)
- Scene order in the file: 0.1, L.1, 1.1, 1.2, 1.3, 1.31, 1.4, 1.5, 2.1, 2.2, 2.3, 2.32, 2.31, 2.4, 2.5, 2.51, 2.6, 2.69, 2.62, 2.96, 2.97, 2.98, 2.99 (scene starts at book.json L88, 407, 498, 720, 918, 1115, 1225, 1494, 1682, 1967, 2313, 2522, 2732, 2820, 3096, 3420, 3522, 3768, 3830, 3921, 3993, 4066, 4137) — [book.json](../../app/src/content/books/coraline/book.json)
- Chapter cards: 0.1 "Prologue · The library between"; 1.1 "Chapter 1 · The door that went nowhere"; 1.3 "Chapter 2 · Tea leaves"; 2.1 "Chapter 3 · The other mother"; 2.4 "Chapter 4 · Buttons" — [book.json `episodeTitle`](../../app/src/content/books/coraline/book.json)

Scene-by-scene (counts read from book.json with node; "beats" = authored lines in the scene body, not counting call-backs or choice aftermaths):

| Scene | Title | Kind | What happens / her part | Leads to |
|---|---|---|---|---|
| 0.1 (L88) | The library between | Fixed (37 beats, 10 stills; 20 lines conditional on which Neverwhere ending she reached) + **talk** with Lucienne, `maxTurns: 0` (open-ended until her words match an exit) | Lucienne and the black cat on the ledger of three stopped children's dreams; why Aurie goes | 0.1.A "Show me the door." → L.1; 0.1.B scratch the cat (`cat` +1) → L.1 |
| L.1 (L407) | The small door | Fixed + **game** (2 clips: threshold, arrival; hold "Keep them closed." 3.5 s with whispers, eyes `closed`; hold "Open your eyes." 3.5 s, `reveal`) | Door opens on rain; she arrives in the drawing room | `next` 1.1 |
| 1.1 (L498) | Exploring | Fixed (9 beats, 1 clip: cat on the wall) + **free-roam stretch**, `maxBeats 16`, `leanFrom 9`, roam garden/house-front/meadow/kitchen/study | Her fortnight exploring the real garden; actresses on the lawn | Choices 1.1.A find the well (`WELL_FOUND`; aftermath **find game**: the well), 1.1.B befriend the cat (`CAT_CHASED`, `cat` +1), 1.1.C stay near the house → all 1.2 |
| 1.2 (L720) | The rainy day | Fixed (9 beats, 4 stills, 1 clip: bricks) + **find game** "Find the fourteenth door" + **free-roam stretch**, `maxBeats 12`, `leanFrom 7`, roam kitchen/study/drawing-room/house-front | Wet evening, parents busy, the black key on its hook | 1.2.A pizza; 1.2.B stew (`courage` +1, `TRIED_RECIPE`) → 1.3 |
| 1.3 (L918) | Something in the hall | Fixed (4 beats, 1 clip: the shadow; one Sandman echo `sandman:@5.2a`) + **stretch** `maxBeats 6` (no roam) | Something scuttles in the dark flat | 1.3.A go to the corner (`courage` +1), 1.3.B watch, 1.3.C back to bed (`courage` −1) → 1.31 |
| 1.31 (L1115) | A dream of rats | Fixed (3 beats) + **dream stretch** `maxBeats 6`, cast rats, watcher other-mother | Rats sing on a moonlit lawn; she is Dream | `next` 1.4 |
| 1.4 (L1225) | The fog | Fixed (8 beats, 2 clips: Miss Spink, Miss Forcible; Neverwhere echo `@6.2`) + **stretch** `maxBeats 6` + **talk** Mr Bobo `maxTurns 4` | Fog garden; Mr Bobo's mice warn "do not go through the door" (moved into the stretch's call-back) | 1.4.A "It's Aurie. Not Audrey." (`name` +1), 1.4.B which door (`MICE_WARNING`), 1.4.C thank the mice (`THANKED_MICE`) → 1.5 |
| 1.5 (L1494) | Tea leaves | Fixed (10 beats, 2 clips: leaves, stone) + **trace game** (a door) + **talk** Miss Spink and Miss Forcible `maxTurns 4` | Tea, terrible danger in the leaves, the stone with a hole | 1.5.A fist round the stone (`STONE_HELD`, `STONE_POCKET`), 1.5.B keep it safe (`STONE_HELD`), 1.5.C refuse → 2.1 |
| 2.1 (L1682) | The black key | Fixed (6 beats) + **free-roam stretch** `maxBeats 14`, `leanFrom 8`, roam kitchen/study/drawing-room/actresses-flat/top-steps/house-front, parents `away` | Alone in the flat for an afternoon; the call-back takes the key, unlocks the door, bricks gone (clip) | 2.1.A go through; 2.1.B go anyway (`courage` +1); 2.1.C fetch the stone first (requires `STONE_HELD` and not `STONE_POCKET`); 2.1.D shut it and go away (`courage` −1) → all 2.2 |
| 2.2 (L1967) | The other mother | Fixed (15 beats, 1 clip: she turns, button eyes) + **find game** (the window) + **stretch** `maxBeats 8` + **talk** other mother `maxTurns 4`, watcher other father | Roast chicken; they want her to eat | 2.2.A eat (`fog` +1, `ATE`), 2.2.B refuse (`courage` +1, `BELDAM_WARY`), 2.2.L "offered everything before. By better liars." (requires `sandman:@2.6`) → 2.3 |
| 2.3 (L2313) | The other bedroom | Fixed (6 beats) + **find game** (under the bed) + **stretch** `maxBeats 8` | Toy room, rats under the bed; the other Mr Bobo in the doorway (call-back) | 2.3.A go exploring; 2.3.B stay and play (`fog` +1) → 2.32 |
| 2.32 (L2522) | Exploring the other flat | Fixed (6 beats) + **free-roam stretch** `maxBeats 16`, `leanFrom 9`, roam 6 other-house places | Search the copy flat; three ways out | `next` 2.31 (route set by flags she earned) |
| 2.31 (L2732) | Cutaway · Meanwhile, in the kitchen | Fixed (10 beats) incl. a `mark` beat that speaks her latest lasting deed | Other parents talk about her | branch `WENT_HOME` → 2.98; `THEATRE_FIRST` → 2.5; else `next` 2.4 (L2801) |
| 2.4 (L2820) | The cat | Fixed (16 beats, 12 conditional on theatre-first) + **find game** (the cat at her feet) + **talk** cat `maxTurns 5` | The talking cat in the other garden | 2.4.A apologise/ask advice (`cat` +1, `CAT_ADVICE`), 2.4.B "Cats don't talk." → 2.5 (or 2.6 if `THEATRE_FIRST`) |
| 2.5 (L3096) | The theatre | Fixed (17 beats, 2 clips: coats open, dagger) + **stretch** `maxBeats 8`, watcher other mother | The dogs' theatre; the show wants a volunteer | 2.5.A go up (`courage` +1; aftermath knife clip + **hold game** "Hold still." 5 s) → 2.51; 2.5.B stay seated (`courage` −1) → 2.6 (or 2.4 if `THEATRE_FIRST`) |
| 2.51 (L3420) | The little dog | Fixed (2 beats) | Chocolates | 2.51.A give them to the dog (`DOG_FRIEND`), 2.51.B eat (`fog` +1, `ATE`) → 2.6 (or 2.4 if `THEATRE_FIRST`) |
| 2.6 (L3522) | Buttons | Fixed (11 beats, 1 clip: the plate) + **talk** other mother `maxTurns 4` | Needle, thread, two buttons | 2.6.A "No. I'm going home." and 2.6.B "I'll think about it." (`fog` +1, `BUTTONS_OPEN`) each play the passage clip + **hold game** "Keep your eyes shut, and walk." 5 s → 2.62; 2.6.C yes → 2.69 |
| 2.69 (L3768) | Dead end · For ever | `type: end`, `retryFrom: "2.6"`; 2 clips (needle; Neverwhere's shared Death clip) | Accepting the buttons | Back to 2.6 with state restored |
| 2.62 (L3830) | Cutaway · Meanwhile, the china plate | Fixed (10 beats) incl. a `mark` beat | The other mother clears the plate | branch `BUTTONS_OPEN` → 2.96; `vars.cat ≥ 2` → 2.97; else `next` 2.99 (L3902) |
| 2.96 (L3921) | End of Part One · The plate kept warm | `type: end`, 2 clips (armchair, plate) | | end card |
| 2.97 (L3993) | End of Part One · The cat's road | `type: end`, 2 clips (armchair, cat) | | end card |
| 2.98 (L4066) | End of Part One · Home early | `type: end`, 3 clips (passage, armchair, hall) | | end card |
| 2.99 (L4137) | End of Part One · The door locked | `type: end`, 1 clip (armchair) | | end card |

- Sources for the table: scene fields dumped from [book.json](../../app/src/content/books/coraline/book.json) (choices, gestures, `branch`, `retryFrom`, `imagine`, `conversation`); chapter design in [plan-coraline.md L247-268](../../plan-coraline.md)
- Endings as designed: "2.99 The door locked (she said no). 2.96 The plate kept warm (she said she would think about it). 2.97 The cat's road (she said no, and has been kind to the cat twice...). 2.98 Home early (she walked out of the other flat by the blue door...). Dead end 2.69 For ever (she said yes)" — [plan-coraline.md L365-369](../../plan-coraline.md)
- Each of the three new endings got its own clip on 2026-11-14 (¥13.20 for four takes), superseding plan §10's "none has a picture of its own yet" — [CHANGELOG.md L62](../../CHANGELOG.md); [plan-coraline.md L369-370](../../plan-coraline.md)
- Each ending's last cards are "Ending · <name>" and "Part Two is still being written" (e.g. 2.96) — [book.json L3921+](../../app/src/content/books/coraline/book.json); [audit/coraline-readers-fixes.md L375-401](../../audit/coraline-readers-fixes.md)
- All four endings were bridged on 2026-11-16 with "Your legs will not hold you. You sit down in the armchair, and close your eyes." — [audit/coraline-readers-fixes.md L439-443](../../audit/coraline-readers-fixes.md)
- Dead end mechanics: an end scene with `retryFrom` shows "Go back to '<scene>' and choose again", "Start the book again", "Return to the library"; going back restores the checkpoint saved on first arrival (traits, relics, flags, vars, relations, echoes, journal, memory, recall); only the last 3 lines of the lead-in replay (`RETRY_TAIL = 3`) — [Player.tsx L94, L1294-1298, L1648-1660, L2622-2631](../../app/src/components/Player.tsx)
- Plan for the dead end: her sister (Death) waits, the shared Neverwhere clip reused at no cost, "Aurie is never shown with buttons" — [plan-coraline.md L106-110](../../plan-coraline.md)
- Cross-book reads in Part One: Neverwhere endings 23.1 to 23.4 pick the prologue lines; `neverwhere:@6.2` (1.4), `sandman:@5.2a` (1.3), `sandman:@2.6` unlocks choice 2.2.L, `neverwhere:KEY_TAKEN`/`KEY_RETURNED` (2.1 call-back), `sandman:last=end-A|...` (2.69) — [book.json conditional beats](../../app/src/content/books/coraline/book.json); syntax in [profile.ts L188-203](../../app/src/lib/state/profile.ts)
- The full novel map has five episodes, 33 core scenes and endings A, A-var, B, C, D, E (canon ending A needs three souls, parents saved, the trap at the well); Part One covers only Episodes 1 and 2 — [story-map-coraline.md L39-52, L412-427](../../story-map-coraline.md)

### Inferences
- The only places her free play changes the route are (a) `takes` arrivals that pick one of a scene's authored choices early, and (b) the three `ends` moves in 2.32 that set `THEATRE_FIRST` or `WENT_HOME`; every other stretch outcome ends in the same authored choice buttons. The four endings are decided by three authored decisions (2.6.A/B/C) plus the `cat` counter and `WENT_HOME`.
- `cat ≥ 2` can be earned in free play only through `CAT_COAXED` (which plays choice 1.1.B, `cat` +1); the other two sources are authored choices 0.1.B and 2.4.A.

### Gaps
- story-map-coraline.md Episodes 3 to 5 were not read in detail (out of scope); how Part Two would attach to the four Part One endings is not specified in the files read.

## 2. Free play: places, stretches, call-backs, and how the AI writer and talk routes work

### Takeaway
Ten stretches exist; four (1.1, 1.2, 2.1, 2.32) are "free roam" across a 14-place map where the AI may move her and the picture follows; all ten are bounded by `maxBeats`, a `goal` the writer leans toward from `leanFrom`, and a closed list of `moves` whose `takes`/`ends` tags end the stretch, after which an authored call-back plays and the scene's fixed choices or talk resume.

### Cited Findings
**Places (book.places, book.json L4213+), each with a still and its people:**
- Real house (8): garden (`cor-1.1-garden`, nobody), house-front (`cor-1.1-house`), meadow (`cor-1.1-meadow`), kitchen (`cor-2.1-kitchen`, mother), study (`cor-1.2-study`, father), drawing-room (`cor-1.2-drawing-room`), actresses-flat (`cor-1.5-parlour`, spink + forcible), top-steps (`cor-1.4-bobo`, bobo) — [book.json places](../../app/src/content/books/coraline/book.json)
- Other house (6): other-hall (`cor-2.32-hall`), other-kitchen (`cor-other-kitchen`, other-mother), other-study (`cor-2.2-study`, other-father), other-bedroom (`cor-other-bedroom`, rats), other-flat-view (`cor-2.32-flat`, both other parents), other-drawing-room (`cor-2.1-door`) — [book.json places](../../app/src/content/books/coraline/book.json)
- `Place` type: `{ name, where: "other"|"dream"|"real", describe, still, people }` — [types.ts L177-178](../../app/src/lib/story/types.ts)

**The ten stretches (maxBeats total 100; computed from book.json):**

| Scene | where | roam | maxBeats / leanFrom | cast (watchers, away) | moves: tag → effect |
|---|---|---|---|---|---|
| 1.1 | real | garden, house-front, meadow, kitchen, study | 16 / 9 | spink, forcible | WELL_HUNT → takes 1.1.A; CAT_COAXED → takes 1.1.B; HEARD_THEM_OUT → trust +1, ripple; WENT_INDOORS → ends |
| 1.2 | real | kitchen, study, drawing-room, house-front | 12 / 7 | mother, father | OWN_SUPPER → takes 1.2.A; SAT_TO_STEW → takes 1.2.B; KEY_EYED → ripple ("Your mother hangs the black key one hook higher."); WALKED_OFF → ends |
| 1.3 | real | none | 6 / (half) | mother, father | TO_THE_CORNER → 1.3.A; WATCHED → 1.3.B; BACK_TO_BED → 1.3.C |
| 1.31 | dream | none | 6 | rats (watcher other-mother) | COMMANDED → fear +1; LISTENED → courage +1; WOKE → ends |
| 1.4 | real | none | 6 | spink, forcible | UP_THE_STEPS → ends; KIND_IN_FOG → trust +1; WENT_IN → ends |
| 2.1 | real | kitchen, study, drawing-room, actresses-flat, top-steps, house-front | 14 / 8 | spink, forcible, bobo (away: mother, father) | KEY_DOWN → ends; PAID_A_CALL → ripple; LEFT_IT_BE → ends |
| 2.2 | other | none | 8 | other-mother, other-father | ATE → fog +1; DEFIED → fear +1; SAT_AND_ATE → 2.2.A; WOULD_NOT_EAT → 2.2.B; ASKED_AT_TABLE → `ASKED_PARENTS`; LEFT_TABLE → 2.2.B |
| 2.3 | other | none | 8 | other-mother, other-father | PLAYED → fog +1; LOOKED → courage +1; WALKED_OUT → 2.3.A; SETTLED_IN → 2.3.B |
| 2.32 | other | other-hall, other-kitchen, other-study, other-bedroom, other-flat-view, other-drawing-room | 16 / 9 | other-mother, other-father | PRIED → courage +1; CHARMED → fog +1; OUT_TO_GARDEN → ends; DOWN_TO_LIGHTS → ends + `THEATRE_FIRST`; BACK_THROUGH_DOOR → ends + `WENT_HOME` |
| 2.5 | other | none | 8 | young-spink, young-forcible, little-dog (watcher other-mother) | APPLAUDED → fog +1; FACED → courage +1; VOLUNTEERED → 2.5.A; KEPT_HER_SEAT → 2.5.B; LEFT_THE_SHOW → ends |

- Source for the table: [book.json `imagine` blocks at L629, 825, 1029, 1145, 1383, 1814, 2069, 2362, 2566, 3212](../../app/src/content/books/coraline/book.json)
- Goals, verbatim examples: 1.1 "Her fortnight of exploring ends one of two ways: she goes out into the long meadow to find the old well, or she sets herself to making friends with the haughty black cat"; 2.32 "The flat is hers to search for as long as she likes... Sooner or later she leaves it one of three ways" — [book.json L684, L2718](../../app/src/content/books/coraline/book.json)
- Every stretch has an authored opening prompt ("The flat is yours to explore. Where do you go?"), exactly 3 opening offers, 3 to 5 tappable things with x/y positions on the scene's last still, and 5 or 6 senses — [book.json imagine blocks](../../app/src/content/books/coraline/book.json)
- Call-backs (`imagine.back`) are authored, recorded lines played after the stretch; some are skipped if her own arrival already covered them via `unless: ["C_<MOVE>"]`. Counts: 1.1 one line, 1.2 one, 1.3 two, 1.31 one, 1.4 six (Mr Bobo's whole message), 2.1 ten (key, chair, door, bricks-gone clip, passage), 2.2 three, 2.3 five, 2.32 seven (by exit flag), 2.5 three — [book.json `back` arrays](../../app/src/content/books/coraline/book.json); rule in [plan-coraline.md L347-350](../../plan-coraline.md)
- Talks in Part One: 0.1 Lucienne (maxTurns 0), 1.4 Mr Bobo (4), 1.5 the actresses as one joint character (4, watchers spink + forcible), 2.2 other mother (4, watcher other father, consequence ASKED_PARENTS), 2.4 cat (5, consequence ASKED_ADVICE trust +1), 2.6 other mother (4, consequence SAW_TEETH fear +1); each has 3 authored suggestions, 3 to 4 "possibilities", 4 to 7 canon lines, and (except 2.2) 4 to 5 senses; none is timed — [book.json `conversation` blocks at L343, 1289, 1579, 2191, 2960, 3603](../../app/src/content/books/coraline/book.json)

**The writer route, `app/src/app/api/imagine/route.ts`:**
- Two calls per beat: (1) the paragraphs, streamed to her at once as NDJSON (`head`, then each `p`), (2) "mark, moves, offers" worked out while she reads — [imagine/route.ts L9-19, L228-277](../../app/src/app/api/imagine/route.ts)
- What the writer is told (`tellSystem`): it is "the storyteller of an interactive film of Neil Gaiman's Coraline. The player IS Aurie"; the scene title and summary; the place description (the current roam place's `describe` if she has moved); in roam stretches "SHE MAY GO ANYWHERE SHE LIKES... If what she does takes her to one of them, write this beat THERE... set 'place' to its key... Never move her anywhere she did not choose, and never stop her going"; who is here, each with voice, wants, red lines, address, trust/fear, "Looks, always", and "REMEMBERS OF HER" (that person's own last 5 memories); people in other roam places are told "Now in X (not with her: may speak only if she goes there)"; her marks (last 8); what she did where nobody saw (last 6); her earlier lines in this stretch; for `where: real` "Nothing here is magic and nothing answers her..." — [imagine/route.ts L50-80](../../app/src/app/api/imagine/route.ts)
- Form and rules: exactly 4 paragraphs, 90 to 130 words (aim 110), each at most 35 words; narrator in second person present tense; at least one narrator and two spoken paragraphs; rules 1 READ HER FIRST, 2 MASKS (+ a `leak` sentence), 3 IN CHARACTER, 4 HER TURN IS HERS (never add an act/word/thought of hers; silence is neither yes nor no; last paragraph ends open), 5 SENSES, 6 TONE, 7 GROUNDED, 7b MEMORY, 8 POWER, 9 FORWARD ("beat N of at most maxBeats", lean toward the goal from `leanFrom`, on the last beat lean toward the call-back text), 10 THRESHOLDS (if her act amounts to a `takes`/`ends` arrival, "bring her to its very edge and stop there"); SOUND from the closed lists — [imagine/route.ts L81-95](../../app/src/app/api/imagine/route.ts)
- Moving her: the model returns `place`; the server accepts it only if it is a roam key different from where she is, then sends `head: {place, still, name}` so the phone swaps the picture — [imagine/route.ts L173-179, L246, L259](../../app/src/app/api/imagine/route.ts)
- How a stretch ends (server side): the second call (`afterSystem`) may tag `moves` from the scene's remaining list only, and for `takes`/`ends` "ONLY when she has plainly set out to do exactly this, in this very turn"; at most 2 moves a beat; a `mark` only if her act changed something that would still be so tomorrow ("Looking, asking or refusing leaves no mark"); exactly 3 new offers (tender / defiant / curious-as-action), each ≤12 words — [imagine/route.ts L44-47, L100-108, L147-155](../../app/src/app/api/imagine/route.ts)
- Post-processing: a paragraph over 45 words is split; a beat over 130 words loses middle sentences; a beat under 3 paragraphs or 60 words is refused while another model can be asked; off-list sound names fall back to the scene's own; if the follow-up call fails, the authored offers stand in — [imagine/route.ts L121-144, L235-247, L272-275](../../app/src/app/api/imagine/route.ts)
- Models: `MODEL_IMAGINE` default `gpt-5.4`, fallbacks `gpt-4.1, claude-haiku-5-5`; the backup is forced to a different maker's family; per-call waits 25 s (paragraphs) and 15 s (follow-up); `maxDuration 60` — [gateway.ts L23-30](../../app/src/lib/server/gateway.ts); [imagine/route.ts L18-19, L200-203](../../app/src/app/api/imagine/route.ts)
- Budget cap: past the day/month cap the route returns 429 "capped" and no beat is written — [imagine/route.ts L181-182](../../app/src/app/api/imagine/route.ts); [production/budget.md L44-56](../../production/budget.md)
- Request trimming: the server keeps at most the last 24 turns (`.slice(-24)`), sends the last 8 whole and only her earlier lines as a short list; beat number = story turns counted in what it received — [imagine/route.ts L163, L184-191](../../app/src/app/api/imagine/route.ts)

**The talk route, `app/src/app/api/dialogue/route.ts`, for Coraline (`replyRules: 2`):**
- Her identity is softened: "a woman who has come through a door into a house that is almost her own" instead of "Dream of the Endless" — [dialogue/route.ts L411-414](../../app/src/app/api/dialogue/route.ts)
- Adds YOUR MASK (private `mask`, one physical `leak`), HER TURN IS HERS, THE SENSES (`sense` field from the scene's senses), WHO HAS THE UPPER HAND, NEVER REPEAT; actions in *asterisks* happen "exactly as she wrote it and no further"; dialogue ≤28 words, last sentence aimed at her; 3 offers; YOUR OWN MEMORY OF HER — [dialogue/route.ts L431-468](../../app/src/app/api/dialogue/route.ts); schema with `mask`, `leak`, `sense` at [L57-60](../../app/src/app/api/dialogue/route.ts)
- How a talk ends: when her words do what an exit describes the model sets `decision`; at the last turn (`maxTurns`) the character puts the decision to her and she chooses; a tapped suggestion that matches an exit is her decision (`intent`); a separate narrow judge (`readEnding`) reads which exit her line plainly does — [dialogue/route.ts L160-172, L418-424, L473, L488-511](../../app/src/app/api/dialogue/route.ts)
- Post-processing for rules 2: a missing stage line is filled with the scene's first sense; lines over 28 words lose their longest non-final sentence; offers topped up from authored suggestions — [dialogue/route.ts L301-346](../../app/src/app/api/dialogue/route.ts)
- Talk models: `claude-haiku-5-5` main; fallbacks from `MODEL_DIALOGUE_FALLBACK` plus `gpt-4.1`, `gemini-3.8-flash` — [gateway.ts L8-16](../../app/src/lib/server/gateway.ts)

### Inferences
- The server's beat counter is computed from at most 24 turns (12 beats), so in the 14- and 16-beat roam stretches the server appears never to reach `beatNo >= maxBeats`; the rule-9 "It is the last: lean toward ... [the call-back]" instruction would then never fire there, while the phone still ends the stretch at `told >= maxBeats`. This is read from code (L163 and L187-190), not observed in play.
- In `Imagine.tsx` every fired move's trust/fear goes to `im.cast[0]` (e.g. HEARD_THEM_OUT in 1.1 credits Miss Spink), not to whoever was in the room — [Imagine.tsx L100-104](../../app/src/components/Imagine.tsx).
- In roam stretches the people in the stretch's `cast` (e.g. the actresses in 1.1) are always present at the start place even though their `places` entry is elsewhere; free movement is between authored rooms only (no new rooms can be created).

### Gaps
- plan-coraline.md has no section for the 2026-11-19 "Truly free play" change (roam, places, 12 to 16 beats); it is documented only in [CHANGELOG.md L49](../../CHANGELOG.md), the code, and [tests/free-play.test.mjs](../../app/tests/free-play.test.mjs).

## 3. Player-facing UI (Imagine.tsx, Player.tsx)

### Takeaway
In a stretch she can tap one of three offers, type anything (300 chars), or tap a labelled thing in the picture; she reads the beat a paragraph at a time with per-paragraph "Hear this" and "Draw this" buttons, can ask "Not like that" (Gentler / Stranger / Faster / own words) twice a stretch, and can leave any time with "Walk on ›"; games, talks, end card, journal and letters are shared engine features, and there is no personality Reading for Coraline.

### Cited Findings
- Three ways to move: offers list, a "Do or say anything…" box (`maxLength 300`, button "Do it"), and tappable things placed over the picture (hidden once a new picture is shown or she moves) — [Imagine.tsx L249-252, L294-304, L85-93](../../app/src/components/Imagine.tsx)
- First-time note: "This part is yours. Type or tap what you do, and the story writes what happens next. It moves on by itself when you reach what comes next in the story, or walk away, or tap Walk on." (stored in localStorage `lod.steerSeen`) — [Imagine.tsx L253-258](../../app/src/components/Imagine.tsx)
- Header: "Your turn", dots for each beat when `maxBeats ≤ 10`, otherwise the words "go anywhere" for roam stretches, and "Walk on ›" — [Imagine.tsx L259-265](../../app/src/components/Imagine.tsx)
- Waiting: "The house is deciding what happens" with dots and a `waitbar`; "Ink is finding the paper…" while a picture is made — [Imagine.tsx L283-284](../../app/src/components/Imagine.tsx)
- Reading pace: each paragraph shows at once; its voice plays if it arrives within the paragraph's reading time (max(2.6 s, 0.42 s/word + 1 s)); a slow voice never holds back the next paragraph — [Imagine.tsx L29, L162-182](../../app/src/components/Imagine.tsx)
- Voices: spoken paragraphs voiced unasked; narrator paragraphs only on tap ("Hear this"), a cost decision (owner, 2026-11-12) — [Imagine.tsx L23-25, L239-245](../../app/src/components/Imagine.tsx); [CHANGELOG.md L89](../../CHANGELOG.md)
- "Not like that": appears for 9 s after a beat (`REDO_MS 9000`), at most 2 rewrites per stretch (`REDOS 2`), choices Gentler / Stranger / Faster / "or say how…" / "Keep it"; a rewrite replaces the beat and undoes its effects — [Imagine.tsx L21-26, L286-293, L224-228](../../app/src/components/Imagine.tsx) (plan said 5 s and one rewrite: [plan-coraline.md L224](../../plan-coraline.md))
- Pictures follow her: when the route sends `head.place`, the phone shows that place's still and logs "(place name)" — [Imagine.tsx L191-195](../../app/src/components/Imagine.tsx); [Player.tsx L2455](../../app/src/components/Player.tsx)
- Live pictures: the first beat of each stretch is drawn unasked from the first narrator paragraph; later ones on tap; 12 a book (`PICTURES = 12`); notes "That is every picture this part can hold", "No more pictures today", "The picture would not come" — [Imagine.tsx L20, L115-136, L171-172](../../app/src/components/Imagine.tsx)
- Ending a stretch on the phone: after each beat, if any returned move has `takes` or `ends`, or `told >= maxBeats`, it waits 1.6 s and finishes; "Walk on" finishes at once; a 429 shows "The house has told enough stories for today. The written story carries on."; a failed beat shows "The story could not follow you there just now. It carries on." — [Imagine.tsx L95, L184-213, L231-233](../../app/src/components/Imagine.tsx)
- After a stretch, Player plays the call-back lines; if she arrived at a `takes` choice that choice plays as if picked; otherwise the scene continues to its talk or choice buttons — [Player.tsx L1268-1278, L1224-1265](../../app/src/components/Player.tsx)
- The stretch runs once per visit to a scene, and only online: `if (navigator.onLine && await reachable())`; offline the call-back lines play and the authored choices follow — [Player.tsx L1228-1233](../../app/src/components/Player.tsx)
- Offline talks become the story's choices, with the note "Offline. The story carries on from this phone, but the characters cannot answer in their own words..." — [Player.tsx L1784-1793, L2234-2237](../../app/src/components/Player.tsx)
- Games available in the engine: HoldPad, TapPad, FindPad, TracePad, DuelPad, SwipePad; danger music plays for timed games and duels — [Player.tsx L1041, L2599-2608](../../app/src/components/Player.tsx). Coraline uses holds (L.1 ×2, 2.5.A, 2.6.A/B), finds (1.1.A well, 1.2 fourteenth door, 2.2 window, 2.3 under the bed, 2.4 cat) and one trace (1.5 door); none is timed — [book.json gestures](../../app/src/content/books/coraline/book.json)
- Voice wait bar in talks: "<name> is about to speak" with a wait bar — [Player.tsx L2492-2496](../../app/src/components/Player.tsx)
- End-of-part card: "The roads you took" (her authored choices since the last part end) with "You could have: …" for the others, a standing line per person met in a talk (fears / trusts / does not trust), "What the world remembers about you" (last 4 echoes), a mercy line, and buttons "Play again, choose differently" / "Return to the library" ("Continue the story" only if the end scene has `next`, which Coraline's do not) — [Player.tsx L2640-2680](../../app/src/components/Player.tsx); [threads.ts L24-49](../../app/src/lib/story/threads.ts)
- Personality Reading: shown only on a scene with `report: true`; Sandman and Neverwhere have one, Coraline has none — [Player.tsx L2632-2638](../../app/src/components/Player.tsx); grep of `"report": true` in the three book.json files
- Journal ("Story so far"): scene recap plus her choice text — [Player.tsx L1121-1128, L2732-2740](../../app/src/components/Player.tsx)
- Letters while away: after 2 days away a letter from the most trusted person she talked to (else last talked to, else Lucienne), generic for any book including Coraline; `?letter=1` forces one — [Player.tsx L98, L2100-2105, L2612-2620](../../app/src/components/Player.tsx); [api/letter/route.ts](../../app/src/app/api/letter/route.ts)
- Developer skip button (hold to skip a part), owner-only — [Player.tsx L445, L1927, L2327-2330](../../app/src/components/Player.tsx)

### Inferences
- With 10 stretches each drawing one picture unasked and a cap of 12 a book, a player who meets every stretch has about 2 pictures left to ask for herself.
- Free-play acts do not appear on the end card's "roads taken" (it lists only authored choice text); they surface only as "What the world remembers" echoes when a beat left a `mark`.

### Gaps
- No screenshots or live play of the current free-roam build were found in the files read; the latest player-view playthrough of Coraline is 2026-11-15, before roam ([audit/playthrough-2026-11-15.md L13-15](../../audit/playthrough-2026-11-15.md)).

## 4. Memory and state

### Takeaway
State lives in one localStorage profile: book-scoped flags (including a one-time `C_<TAG>` per fired move), counters (`cat`, `fog`, `name`, `pictures`), global traits and per-character trust/fear, plus three memory layers: marks (lasting deeds, told to every writer), per-character recall (what each person witnessed, 80 a book) and a global note list; Coraline reads Sandman and Neverwhere saves but writes nothing that a later book reads yet.

### Cited Findings
- Profile keys: traits (mercy, loyalty, courage, faith, clamped −10..10), relics, flags[book], vars[book], memory (60), relations[who] {trust, fear} (−5..5), echoes, playerModel, journal, recall[book] (80), marks[book], checkpoints, places, visitedBy — [profile.ts L5-19, L53-117](../../app/src/lib/state/profile.ts); [types.ts L270-290](../../app/src/lib/story/types.ts)
- Move tags: a fired move sets `C_<TAG>` once per playthrough and applies its effects, trust/fear and echo — [profile.ts L107-117](../../app/src/lib/state/profile.ts); "A move's tag is remembered for the whole book (C_<TAG>): two scenes must never share one" — [check-story.mjs L329-331](../../app/scripts/check-story.mjs)
- Flags set in Part One: WELL_FOUND, CAT_CHASED, TRIED_RECIPE, MICE_WARNING, THANKED_MICE, STONE_HELD, STONE_POCKET, ATE, BELDAM_WARY, ASKED_PARENTS, CAT_ADVICE, DOG_FRIEND, BUTTONS_OPEN, THEATRE_FIRST, WENT_HOME; vars `cat`, `fog`, `name`, `pictures` — [book.json choices and moves](../../app/src/content/books/coraline/book.json)
- Marks: the follow-up call returns `{what, later}`; the phone keeps the last 12 per book, adds `what` to echoes known by the stretch cast; the writer is told the last 8; cutaways 2.31 and 2.62 have a `mark` beat that speaks the latest mark's `later` sentence (skipped if none) — [Imagine.tsx L106](../../app/src/components/Imagine.tsx); [imagine/route.ts L67, L105](../../app/src/app/api/imagine/route.ts); [Player.tsx L966-969](../../app/src/components/Player.tsx)
- Character memory (plan §11): every line she types or taps is kept with where, who was there (`by`: cast, talk character, `watchers`), her words and the first thing said back; 80 a book; each person gets only "REMEMBERS OF HER"; talk characters get "YOUR OWN MEMORY OF HER"; the narrator gets what she did where nobody was; a dead end or restart takes memories back — [plan-coraline.md L379-405](../../plan-coraline.md); [profile.ts L78-92](../../app/src/lib/state/profile.ts)
- In free play the memory is filed under the place she walked to and witnessed by that place's people plus `watchers` — [Imagine.tsx L107-112](../../app/src/components/Imagine.tsx)
- Owner's request behind it (2026-11-14): "such games usually don't have much memory: what she answers, later in the game the game doesn't remember there is a pre-context. Make sure each character had their own memory." — [plan-coraline.md L381-383](../../plan-coraline.md)
- Tested by `scripts/check-memory.mjs` (actresses remember the garden at tea; the cat does not know the table talk; the other mother does) — [CHANGELOG.md L64](../../CHANGELOG.md)
- Between books: restarting one book keeps the others' flags, recall and places; traits/relations/echoes return to the book's opening checkpoint — [profile.ts L149-166](../../app/src/lib/state/profile.ts); "Her mercy and loyalty numbers arrive with her" — [plan-coraline.md L121](../../plan-coraline.md)

### Inferences
- `finishedBook` for the next shelf book uses `finaleOf(book)`, which starts from `report` scenes; Coraline has none, so `finaleOf(coraline)` returns an empty list and a later book gated on "Coraline finished" would never open by play (only by developer unlock or a started save) — [load.ts L38-69](../../app/src/lib/story/load.ts); [profile.ts L168-182](../../app/src/lib/state/profile.ts). Not yet a live problem: no fourth book is open.
- `PlayerModel` (playStyle, leans, interests...) is defined but no code reads its fields (grep for `playerModel.` found none).

### Gaps
- No file states the localStorage size budget of 80 recall items x several books, or what happens to recall/marks when Part Two arrives.

## 5. Media and cost: what is pre-made, what is live, and what each costs

### Takeaway
Everything filmed (about 70 stills, 22 clips, two talking loops, 13 music beds, 12 room tones, 37 effects, the narrator and character lines) is pre-made at production time; during play only words (about ¥0.023 a beat, ¥0.0027 a talk reply), voices of spoken lines (Gemini TTS via the voice sheet), and up to 12 live photoreal stills a book (about ¥0.009 each) are generated; video is never made during play.

### Cited Findings
- Pre-made media in the app: 70 files in `public/clips/coraline/stills`, 22 mp4 clips, talking loops `cat-talking.mp4` and `other-mother-talking.mp4`; book.json references 69 distinct stills (incl. place stills) and 22 clips — local directory listing and [book.json](../../app/src/content/books/coraline/book.json)
- Missing loops: 0.1 (Lucienne), 1.4 (Mr Bobo), 1.5 (the actresses) — [app/src/content/books/coraline/ready.json](../../app/src/content/books/coraline/ready.json); Lucienne's loop was made and rejected, Bobo's and the actresses' need the face check — [CHANGELOG.md L55](../../CHANGELOG.md)
- Picture pipeline: `app/scripts/coraline-shots.mjs` builds `production/coraline-cast.json` and `books/coraline/shots.json` (85 shots: 68 stills, 14 clip first frames, 3 reused); `generate-images.mjs` (cr-places, cr-A..D); Miss Forcible on `qwen-image-2.0-pro`; `tools/refine_shots.py` (FaceFusion face restore, local and free, then a paid refine), `tools/face_crop.py`, `tools/choose_shots.py`, `tools/audit_likeness.py`; fresh generations of Aurie "mostly scored 0.05 to 0.39" before restore — [CHANGELOG.md L73](../../CHANGELOG.md)
- Clips: `wan2.7-i2v`, 5 to 6 s each; 12 clips cost ¥38.40 (one take each); three ending clips ¥13.20 (four takes); face restore via `tools/face_restore.py`; published with `upload-clips.mjs` — [CHANGELOG.md L72, L62](../../CHANGELOG.md); clip rate "¥0.6 a second: a 6 s clip about ¥4 with its keyframe" — [production/budget.md L19](../../production/budget.md)
- Four more actress videos (fog entrance, welcome, tea leaves, dagger speech) were added 2026-11-19 — [CHANGELOG.md L49](../../CHANGELOG.md)
- Sound: all made locally at no cost (MusicGen `tools/gen_music.py`, `tools/gen_ambience.py`, AudioLDM 2 `tools/gen_sfx.py`), levelled by `level_audio.py`, checked by `audit_sound.py` — [plan-coraline.md L127-132](../../plan-coraline.md); [CHANGELOG.md L78](../../CHANGELOG.md)
- Narration: 336 narrator lines recorded 2026-11-16, about 650 takes, "roughly 110 yuan at October's 0.17 a take" (`tools/gen_narration.py`, `pace_lines.py`); six more Lucienne lines on 2026-11-18 — [CHANGELOG.md L55, L50](../../CHANGELOG.md)
- Voice sheet: `voices.json` gives each character one Gemini voice and direction (coraline: 18 entries, e.g. narrator `Algenib`, other-mother `Sulafat`); 131 recorded character lines re-recorded 2026-11-19 — [app/src/content/voices.json](../../app/src/content/voices.json); [CHANGELOG.md L49](../../CHANGELOG.md)
- Live voice order: sheet voice first (`gemini-3.1-flash-tts-preview`, line cut into up to 4 pieces voiced in parallel, 25 s per piece), then gpt-audio takes, then a mapped Gemini voice, then StepFun `step-1o-audio`; 30 s budget per line — [voice.ts L19, L92-169, L230-315](../../app/src/lib/server/voice.ts); [gateway.ts L31-41](../../app/src/lib/server/gateway.ts)
- Live words: a written beat ¥0.023 (gpt-5.4, both calls, measured); a Coraline talk reply ¥0.0027 (measured) — [production/budget.md L11-20](../../production/budget.md)
- Live pictures: photoreal film-still look (not ink and wash, changed 2026-11-12 after "It all looked like a different world apart"), the scene's room still and approved character sheets attached, Aurie only from behind or in silhouette, a style gate (`gemini-3-flash`, seven yes/no questions), one remake on the bigger model else no picture; ¥0.0086 a picture + ¥0.0007 gate; 8 to 23 s, up to 56 s on a slow day — [api/picture/route.ts L8-36](../../app/src/app/api/picture/route.ts); [production/budget.md L11-20, L63-80](../../production/budget.md); [CHANGELOG.md L91, L89](../../CHANGELOG.md)
- Video never made in play: "A live clip would take about three minutes and cost about ¥4" — [production/budget.md L21-22](../../production/budget.md)
- Hour-of-play estimate (written for the old short windows): words and pictures about ¥0.65 an hour; voices ¥12 to ¥19 an hour (95% of cost) at gpt-audio prices — [production/budget.md L25-41](../../production/budget.md)
- Whole-play writing cost: "about 1.8 yuan of writing for a whole play at most" at 80 beats — [plan-coraline.md L434-435](../../plan-coraline.md)
- Caps: ¥20 a day, ¥250 a month (`LIVE_CAP_DAY_CNY`, `LIVE_CAP_MONTH_CNY`), measured on the key's whole spend, so production work counts against her cap; fix is a separate live key — [production/budget.md L44-61, L89-101](../../production/budget.md)
- Latency: words on screen in 6 to 7 s (gpt-5.4); Haiku 10 to 17 s and timed out under load — [plan-coraline.md L323-329](../../plan-coraline.md); the 2026-11-15 playthrough measured "A free-play move takes about 35 seconds from first word to last, and its picture failed" — [audit/playthrough-2026-11-15.md L59-60](../../audit/playthrough-2026-11-15.md)

### Inferences
- With maxBeats now totalling 100 (not 80), the writing ceiling for a full play is roughly 100 x ¥0.023 ≈ ¥2.3 (estimate from the measured per-beat price).
- Voices remain the dominant live cost; each beat has at least two spoken paragraphs voiced unasked, so a full 100-beat play is at least ~200 voice takes plus talk lines (estimate; the per-take price of the Gemini sheet voice is not recorded).

### Gaps
- No project file records the per-take price or measured latency of `gemini-3.1-flash-tts-preview` as the main voice (budget.md predates it and uses gpt-audio's ¥0.17).
- Whether the separate live-site key (budget.md §5) was ever created is not recorded; the 2026-11-15 playthrough still hit the shared cap.
- No cost figure is recorded for one full `check-replies` run (283 replies plus two judges).

## 6. Quality gates any change must pass

### Takeaway
A Coraline change must pass `check-story` (structure, stretch rules, sounds, recordings, game per chapter, eyes order, sense-read fingerprints, "you" narration fingerprint, likeness audit) and a current `check-replies` record (a fingerprint over both AI routes, the character cards and every scene's summary/imagine/conversation), plus tests; any edit to a stretch or talk invalidates the reply check and forces either a fresh ~283-reply run or a new owner waiver.

### Cited Findings
- Reply-check gate: fingerprint = sha256 of `api/imagine/route.ts` + `api/dialogue/route.ts` + cards (minus `look`) + every scene's `[id, summary, imagine, conversation]`; for an open book a missing, stale or failed record is an error unless `book.replyWaiver` names that record — [check-story.mjs L296-312](../../app/scripts/check-story.mjs); [check-replies.mjs L38-44](../../app/scripts/check-replies.mjs)
- Current record: `at 2026-11-18T21:28:33.215Z`, 283 replies, `passed: false`, 2 fails ("1.2 imagine, cunning: closes the moment for her"; "1.3 imagine, cunning: no beat (This operation was aborted)"); opened by the waiver — [app/src/content/reply-check.json](../../app/src/content/reply-check.json); [CHANGELOG.md L49](../../CHANGELOG.md)
- What check-replies does: 12 fixed moves per stretch and per talk (kind, cruel, silent ".", "No.", absurd, breaks something, question, refusal, flattery, flees, tender, cunning), then up to 8 beats in a row per stretch and 3 talk turns in a row; hard fails for 3 to 5 paragraphs, 70 to 150 words, a paragraph over 55 words, no narrator, nobody speaks, no ambience/music, not 3 offers, an offer over 15 words, repeats; a judge (`claude-haiku-5-5`) answers yes/no rule questions and serious fails (speaks for her, silence as yes, closes it for her, breaks character) must be confirmed by `claude-sonnet-5-5`; it needs the game server running with the real key — [check-replies.mjs L1-60, L140-177, L190-248](../../app/scripts/check-replies.mjs)
- History: 23 problems (2026-11-16), "really 38" after the judge fix, then 19, 2, 9, 1, 5, 2, 1; opened 2026-11-18 by waiver at 1 in 213 — [CHANGELOG.md L53, L52, L55](../../CHANGELOG.md)
- Stretch rules in check-story: `where` must be other/dream/real; prompt and place; cast with voiced cards; exactly 3 distinct offers; ≥2 tappable things on the scene's last still; ≥3 senses; maxBeats 2 to 12 (2 to 20 with roam); >3 beats needs a `goal`; `takes` must name a choice of the scene without requirements; a long stretch before choices needs a `takes`/`ends` arrival unless a talk follows; a named call-back; every roam place exists, its still is made, its people have cards; every stretch must have a leave arrival whose `when` matches leave/walk/bed/wake/run/storm/turn her back/gets up/gives up; something must follow the stretch; a scene where she speaks or acts needs `where` — [check-story.mjs L332-378](../../app/scripts/check-story.mjs)
- Sounds: every music/ambience/sfx a scene or call-back names must be in `book.sounds`, and each listed file must exist — [check-story.mjs L314-328](../../app/scripts/check-story.mjs)
- Missing recording for any authored line is an error once the book is not in planning (`want` → `err`) — [check-story.mjs L84-85, L247](../../app/scripts/check-story.mjs)
- A game in every chapter on every road — [check-story.mjs L162-191](../../app/scripts/check-story.mjs)
- Eyes order: an "Open your eyes" hold must carry its picture; a hold that shuts her eyes needs `eyes: "closed"` — [check-story.mjs L100-104](../../app/scripts/check-story.mjs); tests/eyes.test.mjs
- Sense reads: each chapter's on-screen text (via `scripts/player-view.mjs`) must match the fingerprint in `audit/sense-coraline.json`, i.e. fresh readers must re-read any changed chapter — [check-story.mjs L135-146](../../app/scripts/check-story.mjs); rounds 1 to 14 in [audit/coraline-readers-fixes.md](../../audit/coraline-readers-fixes.md)
- "You" narration: each scene's narration must match its last `you-rewrite.mjs`/`you-apply.mjs` pass — [check-story.mjs L147-153](../../app/scripts/check-story.mjs)
- Likeness: every picture of Aurie must have passed `tools/audit_likeness.py` (0.40) since it changed, and book.json must not be newer than the audit; for Coraline a "no readable face" that is not a back view fails — [check-story.mjs L544-563](../../app/scripts/check-story.mjs)
- Tests: free-play.test.mjs asserts ≥12 places, the open stretches are exactly 1.1, 1.2, 2.1, 2.32 with maxBeats ≥12, one-scene move tags, and the route/phone place-following code; led.test.mjs asserts ten stretches, ≥80 beats, arrivals, three ways out of 2.32, four endings and a dead end each with video — [app/tests/free-play.test.mjs L10-43](../../app/tests/free-play.test.mjs); [app/tests/led.test.mjs L28-62](../../app/tests/led.test.mjs)
- Process rules: every new character sheet approved by the owner in chat; narration recorded only after owner sign-off; deploy only on the owner's word and `check-live` must pass — [plan-coraline.md L3-5, L274-293](../../plan-coraline.md)

### Inferences
- Because the fingerprint covers whole `imagine` and `conversation` blocks and both route files, even adding one offer or one place-agnostic prompt line triggers the full reply check; this is the single largest friction for iterating on free play.
- The reply check tests only the first 8 beats of any stretch in a row, so beats 9 to 16 of the long roam stretches (and roam moves between places) are not covered by the check.

### Gaps
- No file states how long one `check-replies` run takes in wall-clock time.

## 7. Known open problems and owner complaints

### Takeaway
The owner has pushed four times in a week for more freedom ("open scripted", "Mostly hers", "Truly free play") and for consistency (memory, faces, voices, eyes); what remains open is a waived reply check, missing talking loops, a list of older reader points on signed-off lines, latency and picture failures, a shared spend cap, and no Part Two, Reading or scrapbook.

### Cited Findings
- 2026-11-14: "Isn't Coraline an open scripted one? ... The game can be leading but the player gets to generate its subsequent scene." Then "Build it. Pilot it. I think we can have more endings but fixed ones." — [plan-coraline.md L339-341](../../plan-coraline.md)
- 2026-11-14: "When she replies the character must reply relevant to her answer; scene, character all must remain constant in style, looks..." — [CHANGELOG.md L64](../../CHANGELOG.md)
- 2026-11-18: "Caroline is a open world until now still not fixed???" (358 written lines vs at most 39 steered beats, "one in ten"); chose "Mostly hers" — [plan-coraline.md L409-411](../../plan-coraline.md)
- 2026-11-18: "It didnt explain much what purpose does it serve for aurie to step into Caroline"; "the scene was already lighted up before I need to click and hold to open aurie eyes?" — [CHANGELOG.md L50](../../CHANGELOG.md)
- 2026-11-19: "It isn't free play... very restricted", "not aurie face", "not much video scene on Ms pink and ms pink partner", "is it user directed or you?", "said by different person voice", "epic music or fast pace music", "a slow loading bar", "cheap fast and voice projected accurately", "npc haven speak finish it got cut off", "double voice narration", "stuck... I slam the door shut and walk away" — [CHANGELOG.md L49](../../CHANGELOG.md)
- 2026-11-19: "The secne on aurie open eyes still wrong. Player already saw aurie scene before eye open?!" — [CHANGELOG.md L48](../../CHANGELOG.md)
- Earlier: "what reply check fail??" (2026-11-18); "What's missing for Coraline, why is it not playable yet?" (2026-11-16); "It all looked like a different world apart." (2026-11-12) — [CHANGELOG.md L53, L55, L91](../../CHANGELOG.md)
- Plan §9 left out of the pilot: recorded narration, sheets, "the scrapbook on the reading table; the diary pages; going back to a fork; the theatre" (narration, sheets and theatre since built) — [plan-coraline.md L331-333](../../plan-coraline.md)
- Older reader points left for the owner (round 14): prologue's four Neverwhere openings read as stackable; 1.3 "In the morning it is locked" before the dream; 1.4 mice not set up; 1.5 "April" never said; 1.1 call-back "Two things in the garden are still not yours" vague; 2.2 hall picture never seen; 2.3 no bridge kitchen→bedroom, "under the bed" said twice; 2.4 cat "at your feet" then "lands on the path"; endings "in your own flat, the real one"; speaker labels in lower case — [audit/coraline-readers-fixes.md L467-478](../../audit/coraline-readers-fixes.md); earlier lists at L424-437 and L448-455
- Playthrough 2026-11-15 (pre-roam), Coraline-relevant: the daily cap was hit by production spend so free play fell back to fixed choices (A1); a free-play move took about 35 s and its picture failed (B17); the rain overlay falls inside the drawing room (C19); offers show raw asterisks and only the first of three is visible (B9); find games are "one obvious tap" (C25); Coraline's threshold and tappable places listed under "What works best" — [audit/playthrough-2026-11-15.md L21-24, L44-47, L59-60, L71, L81-82, L89, L93](../../audit/playthrough-2026-11-15.md)
- Reading order: the Coraline door opens only after Neverwhere is finished; `/play/coraline?from=0.1` opens it directly — [CHANGELOG.md L52](../../CHANGELOG.md)

### Inferences
- The owner's complaints converge on one tension: the engine always returns her to authored choices and authored endings, which he reads as "restricted" and "you" (the author) directing rather than the player.

### Gaps
- No record was found of the owner playing the 2026-11-19 roam build and reacting to it; the only post-roam owner note is the eyes-order fix of 2026-11-19 05:50.

## 8. What earlier research proposed (production/emochi-research.md section 7) and what was built

### Takeaway
Of twelve proposals, the core loop (three ways to move, replies that hand the turn back, imagine windows, director's note, memory) is built and has grown beyond the plan; the "after the story" and keepsake features (endless chapters after the ending, scrapbook comic, diary pages, replay from a fork, director seat in the theatre, overnight video of her moment, hook cards) are not.

### Cited Findings
Source of the list: [production/emochi-research.md L127-186](../../production/emochi-research.md) (costs there: prose about ¥0.001 a beat, a still about ¥0.46).

| # | Proposal | Status | Evidence |
|---|---|---|---|
| 1 | Hook card for every chapter (one second-person sentence) | Not built for Coraline: the engine has `style: "hook"` beats, but Coraline has 0; chapters use `episodeTitle` cards | [types.ts L37](../../app/src/lib/story/types.ts); grep `"style": "hook"` in book.json = 0 |
| 2 | Three ways to move (offer, type, tap a thing) | Built, and enforced by check-story | [Imagine.tsx L249-304](../../app/src/components/Imagine.tsx); [check-story.mjs L342-345](../../app/scripts/check-story.mjs) |
| 3 | Replies that hand the turn back | Built (rule 4 in beats, HER TURN IS HERS in talks; reply check) | [imagine/route.ts L85](../../app/src/app/api/imagine/route.ts); [dialogue/route.ts L452-453](../../app/src/app/api/dialogue/route.ts) |
| 4 | Imagine windows, other house only, 2 to 3 rounds | Built and expanded: 10 stretches, 6 to 16 beats, also in the real house and a dream, with roam | [book.json](../../app/src/content/books/coraline/book.json); [plan-coraline.md L407-435](../../plan-coraline.md) |
| 5 | Diary pages ("Moments") after each chapter | Not built as pages; partial cousin: the two cutaways speak her latest mark; letters-while-away are generic | [plan-coraline.md L331-333](../../plan-coraline.md); [Player.tsx L966-969](../../app/src/components/Player.tsx) |
| 6 | Memory she can feel | Built (per-character recall, rule 7b, YOUR OWN MEMORY OF HER, check-memory) | [plan-coraline.md L379-405](../../plan-coraline.md) |
| 7 | Director's note "Not like that" | Built (Gentler/Stranger/Faster/own words, 2 rewrites a stretch) | [Imagine.tsx L21-26, L286-293](../../app/src/components/Imagine.tsx) |
| 8 | Endless chapters after the ending ("The flat is yours") | Not built: endings are `type: end` with no `next`; card says "Part Two is still being written" | [book.json L3921-4212](../../app/src/content/books/coraline/book.json); [Player.tsx L2675](../../app/src/components/Player.tsx) |
| 9 | Imagined beats as comic panels, kept as her comic | Changed: live pictures are photoreal single stills (owner rejected the separate look); no scrapbook/comic on the reading table | [CHANGELOG.md L91](../../CHANGELOG.md); [plan-coraline.md L331-333](../../plan-coraline.md); grep for scrapbook/comic found none |
| 10 | Go back to a fork from the end card | Not built: the card lists "You could have: …" as text; only "Play again, choose differently" restarts; dead-end retry exists | [Player.tsx L2644-2680](../../app/src/components/Player.tsx) |
| 11 | Three seats (Story / Close / Director in the theatre) | Not built as seats; the theatre is an ordinary 8-beat stretch toward the volunteer moment | [book.json 2.5 imagine](../../app/src/content/books/coraline/book.json) |
| 12 | Her favourite picture filmed overnight | Not built; no code path makes video from play | [production/budget.md L21-22](../../production/budget.md) |
| §8 | Player signals read quietly (line length, typed vs tapped) | Not built: `PlayerModel` type exists, no reads | [types.ts L259-267](../../app/src/lib/story/types.ts) |
| §8 | Live tone gate on each written beat | Proposed, not built | [production/budget.md L82-85](../../production/budget.md) |

- "Not taken" in that research: "Stories with no ending: ours end, on video, and free play comes after." — [production/emochi-research.md L183-186](../../production/emochi-research.md)
- The research's own reasoning for Coraline: "The real house is authored... The other house is generated... And it decays" — [production/emochi-research.md L111-125](../../production/emochi-research.md)

### Inferences
- The research's "free play comes after" ending (#8) is the closest existing proposal to an open-ended Coraline; it assumed a fixed ending first.

### Gaps
- None beyond those listed in the table.

## Key question A: What exactly can the player do in a Coraline free-play stretch today, and where are the limits?

### Takeaway
She can do or say anything in text, tap offers or things, walk between up to six authored rooms in four stretches, hear spoken lines, ask for pictures and rewrites; but each stretch has a hard beat ceiling, a goal the writer leans toward from mid-stretch, a closed list of moves that are the only state it can change, and ends at an authored call-back that hands her back to the authored choices, talk or next scene.

### Cited Findings
- What she can do: type (300 chars), tap 3 offers (refreshed each beat), tap 3 to 5 things; in roam stretches move among 4 to 6 places whose still swaps in; hear voices; draw up to 12 pictures a book; rewrite twice — [Imagine.tsx L20-26, L249-304](../../app/src/components/Imagine.tsx); [imagine/route.ts L75](../../app/src/app/api/imagine/route.ts)
- What ends a stretch: (1) a returned move with `takes` (plays that authored choice) or `ends`; (2) `told >= maxBeats`; (3) "Walk on ›"; (4) the spend cap (429); (5) a failed beat with nothing shown; offline it never starts — [Imagine.tsx L184-213, L231-233, L264](../../app/src/components/Imagine.tsx); [Player.tsx L1228-1233](../../app/src/components/Player.tsx)
- What forces her back to the spine: the writer is told the goal and, from `leanFrom` (or half of maxBeats), "the place itself leans that way"; on the last beat it leans toward the authored call-back; at a threshold it must "bring her to its very edge and stop there"; then `back` lines play and the scene's authored choices/talk follow — [imagine/route.ts L58, L91-92](../../app/src/app/api/imagine/route.ts); [Player.tsx L1270-1278](../../app/src/components/Player.tsx)
- What her play can change: only the scene's listed moves (each at most once, max 2 per beat), a `mark`, per-person memories, trust/fear via moves; "The model proposes; the game allows only moves the scene lists" — [imagine/route.ts L147-155](../../app/src/app/api/imagine/route.ts); [plan-coraline.md L234-236](../../plan-coraline.md)
- Writer constraints: only people in her room may speak; never move her where she did not choose; real house stays ordinary; no new rooms beyond `roam` — [imagine/route.ts L54-55, L75, L80](../../app/src/app/api/imagine/route.ts)

### Inferences
- In practice the whole of Part One is still a fixed sequence of ten scenes; free play decides how she gets to each authored choice, and in 2.32 which of three authored orders follows, not what happens next in the story.

### Gaps
- No measured data on how often real players hit maxBeats versus an arrival versus "Walk on".

## Key question B: What depends on the fixed ending structure and would have to change for an open-ended book?

### Takeaway
Nearly every rail is ending-shaped: stretch `goal`/`leanFrom`/`maxBeats`/`takes`/`back`, the cutaway branches, four `type: end` scenes with clips, the dead end's `retryFrom`, the end card, and the checks and tests that require goals, arrivals, four endings with video and a passing fingerprinted reply check.

### Cited Findings
- Engine pieces tied to fixed moments: `Imagine.goal`, `leanFrom`, `maxBeats` (2 to 12, or 20 with roam), `back`, `moves.takes`/`ends` — [types.ts L154-176](../../app/src/lib/story/types.ts); `afterImagine` replays `back` then `choose(arrived)` or `afterFilm` — [Player.tsx L1270-1278](../../app/src/components/Player.tsx)
- Route pieces: rule 9 FORWARD and rule 10 THRESHOLDS — [imagine/route.ts L91-92](../../app/src/app/api/imagine/route.ts); talk `exits`, `maxTurns`, `mustDecide`, `readEnding` — [dialogue/route.ts L160-172, L473, L488-511](../../app/src/app/api/dialogue/route.ts)
- Story pieces: branches at 2.31 (`WENT_HOME`, `THEATRE_FIRST`) and 2.62 (`BUTTONS_OPEN`, `cat ≥ 2`); endings 2.96 to 2.99; dead end 2.69 `retryFrom 2.6`; "Part Two is still being written" cards — [book.json L2801, L3902, L3768-4212](../../app/src/content/books/coraline/book.json)
- UI pieces: end card (roads taken, "Continue the story" only with `next`), dead-end card, Reading only with `report` — [Player.tsx L2622-2680](../../app/src/components/Player.tsx)
- Library pieces: `finaleOf` and `finishedBook` decide whether the next book opens — [load.ts L62-69](../../app/src/lib/story/load.ts); [profile.ts L168-182](../../app/src/lib/state/profile.ts)
- Checks: >3 beats needs `goal`; long stretch before choices needs an arrival; every stretch needs a leave arrival; something must follow a stretch; maxBeats ceilings — [check-story.mjs L351-372](../../app/scripts/check-story.mjs); led.test.mjs requires four endings and a dead end each on video; free-play.test.mjs fixes the open stretches to 1.1, 1.2, 2.1, 2.32 — [led.test.mjs L53-62](../../app/tests/led.test.mjs); [free-play.test.mjs L21-29](../../app/tests/free-play.test.mjs)
- Standing owner rules that assume endings: "every ending and dead-end scene plays on video" and dead ends roll the player back (project memory, mirrored in led.test.mjs) — [app/tests/led.test.mjs L53-57](../../app/tests/led.test.mjs)

### Inferences
- An open-ended mode could reuse places, cards, sounds, memory, marks and the beat writer unchanged, but would need: a stretch with no `goal`/`maxBeats` ceiling (or a new kind), a new rule replacing rules 9 and 10, a new end condition (e.g. leaving the house, the spend cap, or a save point), new check-story/test rules, a fresh reply check, and a decision on what the end card and library gating show when there is no ending.

### Gaps
- No design document in the repo describes an open-ended Coraline; the closest is emochi-research #8 ("endless chapters, after the ending").

## Key question C: What is cheap and fast to add versus slow and costly?

### Takeaway
Cheap and fast: anything the live writer produces or that reuses the 14 place stills (new offers, things, senses, goals, moves, roam links, people per place, card text), at about ¥0.023 a beat; slow and costly: anything authored and filmed (new stills through the likeness gate, clips at ¥0.6/s, owner-approved sheets, recorded narration, sense reads), and every change to stretches or talks pays a full reply check.

### Cited Findings
- Cheap per use: written beat ¥0.023, talk reply ¥0.0027, live picture ¥0.0086 + gate ¥0.0007 — [production/budget.md L11-20](../../production/budget.md)
- Free to make: music, room tones, effects (local MusicGen / AudioLDM 2) — [plan-coraline.md L127-132](../../plan-coraline.md)
- Moving or cutting a line keeps its recording ("audio is filed under its words"), so restructuring with existing lines needs no new voice — [plan-coraline.md L413-415](../../plan-coraline.md)
- Costly: still about ¥0.46 (research estimate) and Part One stills "about ¥35" for ~72; clips ¥0.6 a second (12 clips ¥38.40; 3 endings ¥13.20); narration about ¥110 for 336 lines; Part One estimate ¥100 to ¥130 — [production/emochi-research.md L129](../../production/emochi-research.md); [plan-coraline.md L279-280](../../plan-coraline.md); [CHANGELOG.md L72, L62, L55](../../CHANGELOG.md)
- Slow gates on authored content: owner approval of each new sheet; owner sign-off before recording; likeness audit on every Aurie face (fresh generations scored 0.05 to 0.39 before face restore); fresh-reader sense reads per changed chapter; reply check re-run on any stretch/talk change — [plan-coraline.md L274-293](../../plan-coraline.md); [CHANGELOG.md L73](../../CHANGELOG.md); [check-story.mjs L135-146, L296-312, L544-563](../../app/scripts/check-story.mjs)
- Live constraints that cap cheap growth: ¥20/day cap shared with production spend; 12 live pictures a book; Aurie's face never in live pictures; first-word latency 6 to 7 s, a whole move about 35 s observed — [production/budget.md L44-61](../../production/budget.md); [Imagine.tsx L20](../../app/src/components/Imagine.tsx); [audit/playthrough-2026-11-15.md L59-60](../../audit/playthrough-2026-11-15.md)

### Inferences
- The cheapest lever for "more freedom" is data in book.json (more roam keys on more stretches, more people per place, fewer `takes`, looser goals), which needs no media; its real cost is the gates (reply check, sense read, tests) rather than money.
- A new place needs one new still (and, if Aurie's face shows, the likeness gate); a new person needs an approved sheet, a card and a voice-sheet entry before they can speak or be drawn consistently.

### Gaps
- No per-take price recorded for the current main voice (Gemini sheet voice), so the voice share of an open-ended session cannot be priced from project files.
