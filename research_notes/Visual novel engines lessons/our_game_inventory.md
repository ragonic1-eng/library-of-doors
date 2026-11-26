# Our own game, "The Library of Doors": what it already offers the player (inventory, 2026-11-25)

Read-only survey of the local repository (no builds, no network). Line numbers are for the files as they stood on
2026-11-25 (HEAD 41d7eb06). Paths are relative to the repo root `D:/Claude/Graphicnoval/EBOOK`; links below are
relative to this notes folder. "Yes / Partly / No" is the verdict against what a visual-novel engine (Ren'Py, TyranoBuilder,
Naninovel and the like) would call the feature.

Context: three books are live in `app/src/content/books/` — Sandman (102 scenes, 33 chapter openings, 49 talks, 34 hand
gestures, 4 endings, 6 dead ends), Neverwhere (105 scenes, 24 chapters, 36 talks, 28 gestures, 4 endings, 9 dead ends),
Coraline Part One (23 scenes, 5 chapters, 6 talks, 10 free-play stretches, 4 freeze-frame choices, 7 gestures, 0 scenes
marked `ending`, 1 dead end). Counts computed from each `book.json` on 2026-11-25. A fourth door (the Alchemist) is a
locked "future door" on the Library page ([app/src/app/page.tsx:38](../../app/src/app/page.tsx)).

## 1. Backlog, rollback, auto, skip, text speed

### Takeaway
The game is a timed, film-like timeline that advances by itself (auto-mode is the only mode), with Pause, 1x/1.5x/2x speed
and Skip (tap = one line, hold = whole stretch). There is a short, non-persistent "Recent lines" backlog with no voice replay,
a persistent "Story so far" journal, one-step Undo of the last choice, and rollback by chapter or dead end; there is no
line-by-line rollback and no "skip only seen text".

### Cited Findings
- **Backlog: Partly.** Every narrator and character line is pushed into an in-memory list capped at 80 entries (a `useRef`, so it is lost on reload) — [Player.tsx:390-398](../../app/src/components/Player.tsx). The menu's "Recent lines" page shows the last 40 with the speaker's name — [Player.tsx:2877-2885](../../app/src/components/Player.tsx). No voice-replay button in the backlog.
- **Voice replay: Partly.** In free-play stretches each paragraph has a "Hear again" button — [Imagine.tsx:320-322](../../app/src/components/Imagine.tsx). In the talk screen the per-line tool is only "Draw this" — [Player.tsx:2581-2586](../../app/src/components/Player.tsx); no "Hear" control was found in Player.tsx (the 2026-11-24 UI audit had listed "Hear again" on talks as clutter — [production/ui/audit-2026-11-24.md](../../production/ui/audit-2026-11-24.md), finding 1; whether it was removed deliberately is not recorded in what I read).
- **Story so far (persistent journal): Yes.** `profile.journal` holds a recap per scene plus her choice — [types.ts:306](../../app/src/lib/story/types.ts); shown as "Story so far" with "You: <choice>" lines — [Player.tsx:2861-2874](../../app/src/components/Player.tsx). Scenes carry an authored `recap` line for it — [types.ts:222](../../app/src/lib/story/types.ts).
- **Owner-side full log: Yes (not player-facing).** Every line shown or typed is also sent to the server play log — [lib/state/playlog.ts:1-4](../../app/src/lib/state/playlog.ts), [api/playlog/route.ts:6-13](../../app/src/app/api/playlog/route.ts).
- **Undo of a choice: Yes, one step.** A choice card says what she chose and offers "Undo" — [Player.tsx:1403-1434](../../app/src/components/Player.tsx), [Player.tsx:2503-2504](../../app/src/components/Player.tsx); the menu offers "Undo my last choice" until the next scene begins, when it is cleared — [Player.tsx:1338](../../app/src/components/Player.tsx), [Player.tsx:2835](../../app/src/components/Player.tsx). Undo also restores the picture, effects, sound and the talk before her last line — [Player.tsx:1405-1429](../../app/src/components/Player.tsx).
- **Rollback by chapter: Yes.** Checkpoints are kept at chapter openings and dead-end retry points — [Player.tsx:1301-1303](../../app/src/components/Player.tsx), [types.ts:309](../../app/src/lib/story/types.ts); "Restart this chapter" and "Go back to <chapter>?" undo everything since — [Player.tsx:1729-1730](../../app/src/components/Player.tsx), [Player.tsx:2920-2945](../../app/src/components/Player.tsx).
- **Dead ends roll back: Yes.** A `type: "end"` scene with `retryFrom` sends her back to an earlier scene, undoing everything since — [types.ts:233](../../app/src/lib/story/types.ts); memory note "dead ends roll the player back a few scenes" — [MEMORY.md](C:/Users/admin/.claude/projects/D--Claude-Graphicnoval-EBOOK/memory/MEMORY.md) ("Endings on video").
- **Auto-advance: Yes (always on).** Lines advance when the voice has finished, or after a reading time if there is no audio; words stay up long enough to be read even when the voice is quicker — [Player.tsx:620-640](../../app/src/components/Player.tsx). There is no click-to-advance mode; Pause sits in the left-edge playback drawer — [Player.tsx:405-413](../../app/src/components/Player.tsx), [Player.tsx:2410](../../app/src/components/Player.tsx).
- **Skip / fast-forward: Partly.** Skip: tap skips the current beat, holding 900 ms skips the whole narrated stretch — [Player.tsx:100](../../app/src/components/Player.tsx), [Player.tsx:2105-2126](../../app/src/components/Player.tsx); Skip always passes hand gestures so it can never trap her — [types.ts:43](../../app/src/lib/story/types.ts). It skips any text, seen or unseen; no "seen text" tracking for skip was found. A developer-only "skip this scene" button exists behind a code-locked menu — [Player.tsx:452-455](../../app/src/components/Player.tsx), [Player.tsx:2438-2441](../../app/src/components/Player.tsx).
- **Speed: Yes.** Fast forward cycles 1x / 1.5x / 2x, applied to voices and video, remembered on the phone — [Player.tsx:1673-1680](../../app/src/components/Player.tsx), [Player.tsx:2419-2421](../../app/src/components/Player.tsx), [Player.tsx:1816-1818](../../app/src/components/Player.tsx). Streamed voices only stream at 1x (pitch) — [Player.tsx:693-694](../../app/src/components/Player.tsx).
- **Text speed: No (not applicable).** There is no typewriter; lines fade in whole (see section 4), so there is no characters-per-second setting. Reading time scales with the playback speed — [Player.tsx:634](../../app/src/components/Player.tsx).

### Inferences
- The backlog is the weakest of these: short, lost on reload, no voice replay, and split from the persistent journal.
- "Skip seen text only" would need a per-line seen record; the game records scenes visited (`visited`, `visitedBy`), not lines.

### Gaps
- Whether "Hear again" was removed from talks on purpose after the 2026-11-24 audit was not confirmed (CHANGELOG not searched row by row).

## 2. Save / load, restart, chapter select, between books

### Takeaway
One automatic save per phone (localStorage), saved at every change, holding each book's own place; an optional cloud save
code mirrors it to another phone. No save slots, no thumbnails, no manual save. Restart chapter, restart book, erase all,
and a chapter list of reached chapters exist. Books unlock in order and read each other's saves.

### Cited Findings
- **Autosave: Yes.** The profile is one JSON under key `library-of-doors.profile.v1` in localStorage — [profile.ts:3](../../app/src/lib/state/profile.ts), [profile.ts:21-38](../../app/src/lib/state/profile.ts); every state change is committed and saved at once — [Player.tsx:466-472](../../app/src/components/Player.tsx).
- **Multiple saves / slots / thumbnails: No.** Only that one profile; each book keeps its own place (`places`: book id -> scene) — [types.ts:304-305](../../app/src/lib/story/types.ts). No slot UI or thumbnails were found.
- **Cloud save across phones: Yes.** "Play on another phone": make a save code, type it on the other phone; the save is mirrored to Vercel Blob a few seconds after each change, no login — [api/save/route.ts:4-6](../../app/src/app/api/save/route.ts), [Player.tsx:473](../../app/src/components/Player.tsx), [Player.tsx:2948-2969](../../app/src/components/Player.tsx); also on the book title screen — [Player.tsx:2323-2329](../../app/src/components/Player.tsx).
- **Restart: Yes.** "Restart this chapter", "Start over from the beginning" (this book only; other books kept) and "Erase all my progress · every book", each behind a confirm box — [Player.tsx:2841-2843](../../app/src/components/Player.tsx), [profile.ts:196-210](../../app/src/lib/state/profile.ts), [profile.ts:43-51](../../app/src/lib/state/profile.ts). Start over keeps Readings, feathers and the save code — [profile.ts:203](../../app/src/lib/state/profile.ts).
- **Chapter select: Partly.** A "Chapters" list numbers every chapter; reached ones can be restarted, unreached say "not yet reached" — [Player.tsx:2920-2945](../../app/src/components/Player.tsx). The pause menu shows "scene N of M" with a dot strip — [Player.tsx:2081-2094](../../app/src/components/Player.tsx), [Player.tsx:2821-2831](../../app/src/components/Player.tsx). Jumping to an unreached chapter is not offered.
- **Book title / continue: Yes.** The title screen offers Continue, Restart this chapter, from the beginning, save code — [production/ui/screens.md](../../production/ui/screens.md), [Player.tsx:2305-2307](../../app/src/components/Player.tsx). Library doors read "Begin", "Continue" (named by chapter), "Finished", "After <book>" (locked) or "Not yet written" — [Library.tsx:84-90](../../app/src/components/Library.tsx), [Library.tsx:194](../../app/src/components/Library.tsx).
- **Returning: Yes.** A "Previously…" recap card when she comes back to a saved story (7 s) — [Player.tsx:98](../../app/src/components/Player.tsx), [Player.tsx:353](../../app/src/components/Player.tsx); a letter from a character after days away, shown before it — [Player.tsx:458-461](../../app/src/components/Player.tsx), [api/letter/route.ts:6-7](../../app/src/app/api/letter/route.ts); a book left through its menu reopens fresh at the saved place — [FreshOnReturn.tsx:5-8](../../app/src/components/FreshOnReturn.tsx).
- **Between books: Yes.** Books open in order, a started book stays open — [profile.ts:217-226](../../app/src/lib/state/profile.ts); beats can depend on another book's flags or visited scenes (`"sandman:FLAG"`, `"sandman:@scene"`) — [types.ts:39-40](../../app/src/lib/story/types.ts); the six-part bridge method is in [bridges.md](../../bridges.md) (memory: "never edit the earlier book, read its save").
- **Update notice: Yes.** A tab left open learns a newer deployment is live (`/api/version`) — [api/version/route.ts:3](../../app/src/app/api/version/route.ts), [Player.tsx:281](../../app/src/components/Player.tsx), [Player.tsx:424](../../app/src/components/Player.tsx).

### Inferences
- Branch exploration relies on chapter restart plus Undo, not on save slots; a player cannot keep two playthroughs of one book side by side.

### Gaps
- Size limits or conflict handling of the cloud save were not read.

## 3. Galleries, endings list, music room, collections, roads map, Reading

### Takeaway
No unlocked-media gallery, no music room, no achievements screen. What exists: an end-of-part card with "the roads you took"
and the ones not taken plus standing with each character; an end-of-book Reading (personality report) with endings-found
count, scene coverage, a collectible (Matthew's feathers), a relic, and a shareable keepsake picture.

### Cited Findings
- **Gallery / music room / achievements: No.** A search of `app/src` for gallery, achievement, music room or trophy found hits only in content JSON, none in components — (grep, 2026-11-25). The 2026-11-24 reading research lists the "ending map (A5)" as never built — [production/reading-rewards-research.md:19](../../production/reading-rewards-research.md).
- **Roads taken / not taken: Yes (text, per part).** `threadsOf` builds them from the journal and the scene graph, "nothing to author" — [lib/story/threads.ts:1-3](../../app/src/lib/story/threads.ts); shown on each end-of-part card with "What the world remembers about you" — [Player.tsx:2773-2806](../../app/src/components/Player.tsx). Modelled on Detroit's flowchart; a live flowchart or trust meters during play were deliberately not built — [production/immersion-research.md](../../production/immersion-research.md) ("Not built, and why").
- **Endings list: Partly.** The Reading shows "Your ending" and "Endings found: N of M", accumulated over playthroughs — [Reading.tsx:24-34](../../app/src/components/Reading.tsx), [Reading.tsx:83-88](../../app/src/components/Reading.tsx). No list of the endings themselves.
- **Collections: Yes (one).** Matthew's feathers: a raven hidden in one picture per chapter; a tap keeps his feather — [Player.tsx:488](../../app/src/components/Player.tsx); counted in the menu and on the Reading — [Player.tsx:2856-2858](../../app/src/components/Player.tsx), [Reading.tsx:89](../../app/src/components/Reading.tsx). One relic per book "for the library" — [Reading.tsx:13-14](../../app/src/components/Reading.tsx), [Reading.tsx:91](../../app/src/components/Reading.tsx). Scene coverage "Of the book you found N%" — [Reading.tsx:90](../../app/src/components/Reading.tsx).
- **End-of-book personality report: Yes.** Written once per ending and set of choices by `/api/reading` (up to three models, a minute each); archetype, tagline, scored dimensions, a book-specific lens (Sandman "what kind of Dream", Neverwhere "below"), her defining moments word for word, a letter — [api/reading/route.ts:7-8](../../app/src/app/api/reading/route.ts), [api/reading/route.ts:53](../../app/src/app/api/reading/route.ts), [types.ts:319-330](../../app/src/lib/story/types.ts).
- **Keepsake share: Yes.** The Reading is drawn as a 1080x1920 PNG on the phone and shared — [lib/story/keepsake.ts:1-2](../../app/src/lib/story/keepsake.ts), [Reading.tsx:173-174](../../app/src/components/Reading.tsx).
- **Known weaknesses of the Reading (own research):** all on one long scroll; only button choices are sent, not what she typed; the 0–100 bars except Mercy are invented by the model; Coraline falls back to the Sandman type list; a "sequence of reveals" redesign is recommended — [production/reading-rewards-research.md:9-19](../../production/reading-rewards-research.md), [§5](../../production/reading-rewards-research.md).

### Inferences
- `screens.md` (a draft awaiting the owner) lists "Next reveal" on the Reading screen, but no reveal or next-step control was found in `Reading.tsx`, so the reveal sequence appears not built yet.

### Gaps
- Coraline has no scene marked `ending` yet, so its Reading path could not be confirmed.

## 4. Text display

### Takeaway
Film-style subtitles: one line at a time at the bottom, fading in whole (no typewriter), with a speaker label for dialogue
and none for narration; large centred "hook" lines; time/place and credit cards; a chapter tag. Text size has three steps.
The eye button hides every overlay.

### Cited Findings
- **Narration vs dialogue: Yes, distinguished.** `subtitle` (narrator) vs `subtitle said` with a `who` name span; `hook` style is a large centred cliffhanger — [Player.tsx:2496-2497](../../app/src/components/Player.tsx), [types.ts:30-37](../../app/src/lib/story/types.ts). The narrator's subtitle exists only while its line is spoken — [Player.tsx:338-342](../../app/src/components/Player.tsx). Time/place cards (~2.5 s) and closing credits (~4.5 s) — [types.ts:33-34](../../app/src/lib/story/types.ts), [Player.tsx:2486-2493](../../app/src/components/Player.tsx).
- **Typewriter: No.** Lines animate in whole (`sub-in`, `line-in` keyframes) — [globals.css:1067](../../app/src/app/globals.css), [globals.css:1074](../../app/src/app/globals.css); no per-character reveal code was found.
- **Talk text:** the last 3–4 turns since her last line, with "You" for her, the character's name, narration as an aside; older lines live in the menu — [Player.tsx:2575-2580](../../app/src/components/Player.tsx). An optional inner-voice thought before choices — [types.ts:227](../../app/src/lib/story/types.ts), [Player.tsx:2590-2592](../../app/src/components/Player.tsx).
- **Text size: Yes.** Normal / Large / Larger (1, 1.15, 1.3) with a sample line — [Player.tsx:2891-2897](../../app/src/components/Player.tsx).
- **Hide words: Yes.** Eye button in the top-right HUD; "Tap anywhere to bring the words back" — [Player.tsx:2455-2472](../../app/src/components/Player.tsx); rule that new overlays must be direct children of `.stage` and a test — memory "Hide the words"; [app/tests/hide-words.test.mjs](../../app/tests/hide-words.test.mjs).
- **Subtitles toggle: No.** Text is always shown; no option to turn subtitles off was found.
- **Known UI issues:** the talk/free-play screen buries the picture, the input slides below the fold, offers show raw asterisks, 28 text sizes and 25 extra colours drift — [production/ui/audit-2026-11-24.md](../../production/ui/audit-2026-11-24.md), findings 2–6.

### Gaps
- Whether audit findings 1–9 have since been fixed was not checked against the CHANGELOG.

## 5. Choices and input

### Takeaway
Far beyond a standard VN menu: buttons, typed free input answered in character by an AI, three live AI "offers" after each
reply, Ideas lists, timed talk exits, freeze-frame two-answer choices where hesitating is an answer, hold-to-choose, hand
gestures, and tappable things in the picture.

### Cited Findings
- **Buttons with conditions and branches: Yes.** `Choice` with `requires` (hidden when not met), `branch`, `effects`, `effectsIf`, `aftermath` and a `remembered` note ("Hob will remember that.") — [types.ts:105-120](../../app/src/lib/story/types.ts).
- **Typed free input: Yes.** Talk input "Say or do anything…", Say button, Ideas toggle — [Player.tsx:2660-2678](../../app/src/components/Player.tsx); in free play "type what you do" — [Imagine.tsx:12-15](../../app/src/components/Imagine.tsx). Her line ends a talk only when two separate readings agree on the exit — [lib/story/ending.ts:1-10](../../app/src/lib/story/ending.ts).
- **Live offers: Yes.** Three short AI-written next lines after every reply, each a different stance — [production/immersion-research.md](../../production/immersion-research.md) ("What was built" 1); rendered at [Player.tsx:2637-2645](../../app/src/components/Player.tsx); replies to the three offers are pre-written while she reads — [Player.tsx:1600-1620](../../app/src/components/Player.tsx).
- **Timed choices: Yes.** Talk `timeout` with a draining TimeBar — [types.ts:160](../../app/src/lib/story/types.ts), [Player.tsx:2655](../../app/src/components/Player.tsx); freeze-frame `crisis`: the frame desaturates, one answer per thumb, 10 s default, hesitating plays its own road; clock stops while the menu is open — [types.ts:98-103](../../app/src/lib/story/types.ts), [Gestures.tsx:20-22](../../app/src/components/Gestures.tsx), [Player.tsx:2700-2709](../../app/src/components/Player.tsx), [globals.css:1170](../../app/src/app/globals.css). Also `holdChoice` (hold to the end vs let go) — [types.ts:86-91](../../app/src/lib/story/types.ts).
- **Consequence engine:** traits, flags, vars, trust/fear per character, echoes later characters may mention, per-character witnessed memory — [types.ts:6-19](../../app/src/lib/story/types.ts), [types.ts:124-132](../../app/src/lib/story/types.ts), [types.ts:296-302](../../app/src/lib/story/types.ts); 150 callback points counted on 2026-11-05 — [production/immersion-research.md](../../production/immersion-research.md).
- **Offline:** without a connection a talk falls back to the scene's authored choices and says so — [Player.tsx:2593-2597](../../app/src/components/Player.tsx), [Player.tsx:2032](../../app/src/components/Player.tsx).

## 6. Media

### Takeaway
Every beat is a filmed clip or a still with slow push-in, with talking/reaction loops for characters, pre-recorded narration
keyed by line hash, live TTS for AI replies (character voice sheet with backups, streaming), music beds that duck under
voices, ambience beds, one-shot effects, canvas weather overlays, camera sway, and live AI pictures in talks and free play.

### Cited Findings
- **Clips and stills: Yes.** `beat.clip` holds on its last frame; `beat.still` gets a slow push-in — [types.ts:31-32](../../app/src/lib/story/types.ts), [globals.css:466-473](../../app/src/app/globals.css), [globals.css:595-596](../../app/src/app/globals.css). iOS Low Power Mode blocking muted autoplay is handled by treating the clip as a still — [Player.tsx:2378](../../app/src/components/Player.tsx).
- **Character reaction/talking loops: Yes.** Mood loops cross-fade without flashing — [ReactLoop.tsx:5-7](../../app/src/components/ReactLoop.tsx), [types.ts:143](../../app/src/lib/story/types.ts).
- **Live AI pictures: Yes.** `/api/picture` draws a moment in the game's film look, in the room's reference picture, seen through her eyes, under day/month caps — [api/picture/route.ts:14-21](../../app/src/app/api/picture/route.ts); up to 40 per part in free play — [Imagine.tsx:23](../../app/src/components/Imagine.tsx); "Draw this" on talk lines — [Player.tsx:2581-2586](../../app/src/components/Player.tsx); a refusal is told plainly — [Player.tsx:1462](../../app/src/components/Player.tsx). Venice is used for undressed moments with a gate check — [CHANGELOG.md:50-52](../../CHANGELOG.md).
- **Narration: Yes, pre-recorded.** File per line by FNV-1a hash of the text, so an edited line never plays stale audio — [lib/story/lines.ts:1-3](../../app/src/lib/story/lines.ts), [types.ts:27](../../app/src/lib/story/types.ts).
- **Character voices (TTS): Yes.** `/api/tts` with script validation — [api/tts/route.ts:7-8](../../app/src/app/api/tts/route.ts); gpt-audio read as a fenced script with transcript check, Gemini TTS backup, same voice every line from the voice sheet (`voices.json` range/backup) — [lib/server/voice.ts:19-26](../../app/src/lib/server/voice.ts), [voice.ts:73-110](../../app/src/lib/server/voice.ts); streamed PCM at 1x — [Player.tsx:694-710](../../app/src/components/Player.tsx); every voice levelled to the same loudness — [lib/story/level.ts:1-6](../../app/src/lib/story/level.ts); optional phone speechSynthesis when a voice is down — [Player.tsx:807-812](../../app/src/components/Player.tsx). Free play reads every paragraph aloud — [Imagine.tsx:26-29](../../app/src/components/Imagine.tsx).
- **Music, ambience, SFX: Yes.** Music bed 0.38, ducked to 0.12 under voices; ambience 0.55; effects 0.6 — [Player.tsx:80-93](../../app/src/components/Player.tsx); per-scene/beat `music`, `ambience`, `sfx` — [types.ts:35-36](../../app/src/lib/story/types.ts), [types.ts:224-225](../../app/src/lib/story/types.ts); heartbeat under a freeze-frame — [Player.tsx:2070](../../app/src/components/Player.tsx); UI taps get a glass-bell sound and gold sparkle — [UiSounds.tsx:6-8](../../app/src/components/UiSounds.tsx).
- **Transitions and camera: Yes.** 700 ms dip to black between scenes with music cross-fade — [Player.tsx:96](../../app/src/components/Player.tsx); hand-held sway, a "handheld" shake, paused while she chooses — [globals.css:31-55](../../app/src/app/globals.css), [globals.css:769-779](../../app/src/app/globals.css); eyelid darkening for eyes-shut/eyes-open holds — [Player.tsx:430-438](../../app/src/components/Player.tsx), [Player.tsx:2405](../../app/src/components/Player.tsx).
- **Animated overlays: Yes.** Canvas Fx: rain, embers, sparks, ash, dust, glitter, snow, frost, flicker, mist — [types.ts:23](../../app/src/lib/story/types.ts), [Ambience.tsx:6-7](../../app/src/components/Ambience.tsx).

## 7. Settings and accessibility

### Takeaway
Text size, three volume sliders (also on a HUD sound button), music on/off, effects on/off, vibration on/off, phone-voice
fallback, full screen. Reduced motion follows the OS setting only; no in-game contrast or reduced-motion toggle; no voice-off
toggle separate from the voice slider.

### Cited Findings
- Settings page: text size; sliders "Narration & voices", "Background music", "Sound effects & ambience"; Background music On/Off; Sound effects On/Off; Vibration On/Off (only where the phone can vibrate); "When a voice is down, my phone reads the line"; Full screen — [Player.tsx:2888-2917](../../app/src/components/Player.tsx). HUD sound panel with the same sliders — [Player.tsx:2466-2483](../../app/src/components/Player.tsx). Prefs stored under `lod.*` in localStorage — [Player.tsx:109-110](../../app/src/components/Player.tsx).
- **Voice on/off: Partly** — only by setting the voice slider to 0 — [Player.tsx:2899-2903](../../app/src/components/Player.tsx).
- **Reduced motion: Partly (OS only).** Many `@media (prefers-reduced-motion: reduce)` rules turn off sway, shake, flicker, feathers, crisis slides — [globals.css:54-55](../../app/src/app/globals.css), [globals.css:776](../../app/src/app/globals.css), [globals.css:1181](../../app/src/app/globals.css); the overlay canvas is off for reduced-motion users — [Ambience.tsx:6-7](../../app/src/components/Ambience.tsx).
- **Contrast: No** setting found.
- **Haptics: Yes (Android).** Patterns jolt/heartbeat/shiver/tap; iPhones ignore `navigator.vibrate` — [lib/story/haptics.ts:1-15](../../app/src/lib/story/haptics.ts); per beat `haptic` — [types.ts:42](../../app/src/lib/story/types.ts).
- **Screen stays awake** during play (Wake Lock) — [Player.tsx:1962-1968](../../app/src/components/Player.tsx).
- **Language:** English only (`<html lang="en">`); no i18n library or translation files found — [app/src/app/layout.tsx:29](../../app/src/app/layout.tsx).

## 8. Web / mobile engineering

### Takeaway
Strong: the whole chapter is fetched behind a loading page before play, the next chapter is saved ahead, the whole book is
kept in Cache Storage, a service worker serves pages and saved media offline, one tap unlocks sound + full screen + landscape
lock, iOS volume goes through Web Audio, and every wait uses one themed loading bar.

### Cited Findings
- **Preload: Yes.** Whole book saved on the phone in story order; next scenes held in memory — [lib/story/preload.ts:1-5](../../app/src/lib/story/preload.ts); the chapter loads behind a loading page (up to 240 s, then offers to start) — [Player.tsx:85](../../app/src/components/Player.tsx), [Player.tsx:2204-2240](../../app/src/components/Player.tsx); next chapter saved near the end of one — [Player.tsx:1321-1325](../../app/src/components/Player.tsx); character opening lines pre-voiced and saved — [Player.tsx:2232](../../app/src/components/Player.tsx).
- **Offline: Yes.** `sw.js` keeps the shell per deployment, network-first with a 3.5 s fallback, and answers saved media including byte ranges — [public/sw.js:1-10](../../app/public/sw.js); registered once per deployment — [Offline.tsx:5-6](../../app/src/components/Offline.tsx); free play is skipped offline, talks fall back to choices — [Player.tsx:1235-1244](../../app/src/components/Player.tsx). PWA manifest and icons in `app/public/`.
- **Landscape: Yes.** Rotate prompt when upright (can be set aside in the player) — [RotatePrompt.tsx:1-2](../../app/src/components/RotatePrompt.tsx); orientation lock in full screen where allowed — [Player.tsx:248-257](../../app/src/components/Player.tsx).
- **Audio unlock: Yes.** First tap starts the theme, full screen and landscape — [TitleControls.tsx:7-9](../../app/src/components/TitleControls.tsx); levels via Web Audio because iPhone Safari ignores `volume` — [Player.tsx:112-151](../../app/src/components/Player.tsx).
- **Wait UI: Yes.** WaitThread, "the one loading bar of the game", used for thinking, pictures, chapters, Reading, save code — [WaitThread.tsx:1-8](../../app/src/components/WaitThread.tsx). Plain failure notes with Retry — [Player.tsx:272-273](../../app/src/components/Player.tsx).

## 9. Games, free play, talks

### Takeaway
Yes on all three: hand-gesture mini-games (hold, swipe, tap-fight, find, trace a sigil, word duel) in every chapter; AI talks
with one character (49/36/6 scenes); and Coraline's free-play stretches where she types or taps what she does, the story
answers in several voices, she can roam between places, and is called back after a set number of beats.

### Cited Findings
- **Gestures:** `hold | swipe | tap | find | trace | duel`, optional time limit and fail road, whispers during a hold — [types.ts:52-84](../../app/src/lib/story/types.ts), [Gestures.tsx:3-5](../../app/src/components/Gestures.tsx), [Player.tsx:2728-2734](../../app/src/components/Player.tsx); duel rounds of three shuffled answers — [types.ts:80-84](../../app/src/lib/story/types.ts). "A game in every chapter of both books"; check-story walks every road — memory "Games between story".
- **Free play (Imagine):** prompt, place, cast, offers, tappable things, senses, `maxBeats` 2–12, goal, call-back beats, `moves`, roam/away places — [types.ts:166-191](../../app/src/lib/story/types.ts), [Imagine.tsx:12-15](../../app/src/components/Imagine.tsx), [Imagine.tsx:64-74](../../app/src/components/Imagine.tsx); served by `/api/imagine` in two calls (paragraphs first, then changes and offers) — [api/imagine/route.ts:12-19](../../app/src/app/api/imagine/route.ts); repetition checker — [lib/story/echo.ts](../../app/src/lib/story/echo.ts); spec in [plan-coraline.md §5, §10, §12, §13](../../plan-coraline.md).
- **Talks:** `Conversation` with canon facts, exits, opening, possibilities, suggestions, senses, watchers, triggers, consequences, timeout — [types.ts:141-160](../../app/src/lib/story/types.ts); `/api/dialogue` (Claude Haiku first token ~2.9 s median, 45 s cap) — [api/dialogue/route.ts:32-35](../../app/src/app/api/dialogue/route.ts).

## 10. Authoring, checks, tests, translation

### Takeaway
Books are hand-authored JSON scene graphs (scenes of beats, choices, talks, free play) plus character cards and shot lists;
a story check gates every build; 34 test files; many audit/production scripts; a code-locked Developer menu with a scene map
and storyboard. No translation support.

### Cited Findings
- **Format:** `app/src/content/books/<book>/book.json` (scene graph), `app/src/content/characters/<book>.json` (cards, voices), shot lists — [CHANGELOG.md:16-30](../../CHANGELOG.md) ("Where things live"); `Book`/`Scene`/`Beat` schema — [types.ts:26-252](../../app/src/lib/story/types.ts). `narrator: "you"` second person set by `you-apply.mjs` — [types.ts:243](../../app/src/lib/story/types.ts).
- **check-story:** runs as `prebuild`; fails on broken links, duplicate replies, choices that are not exits, unknown characters, missing pictures/narration, wrong-gender voices — [app/scripts/check-story.mjs:1-6](../../app/scripts/check-story.mjs), [app/package.json](../../app/package.json) (`prebuild`, `deploy` runs check-story, check-models, deploy, check-live).
- **Tests:** 34 files in `app/tests/` (e.g. freeze-choice, hide-words, threads, steady-camera, read-aloud, picture-venice); 156 tests passing on 2026-11-25 — [CHANGELOG.md:48](../../CHANGELOG.md).
- **Other tools:** `app/scripts/` (dump-script, player-view, simulate-story, check-replies, check-talks, check-voices, audit-shots, check-live…) and `tools/` (audit_likeness, audit_sound, level_audio, gen_narration, gen_music, gen_sfx…) — directory listings, 2026-11-25.
- **Developer menu:** code-locked (SHA-256 of the code), map of every scene and branch, storyboard per line, jump to any scene — [DevMenu.tsx:2-8](../../app/src/components/DevMenu.tsx).
- **Translation: No** (see section 7).

### Gaps
- No visual editor exists; authoring is JSON plus scripts. Whether a scripting-language layer (like Ren'Py's) was ever considered is not recorded in the files read.
