# WebGAL (OpenWebGAL): player-facing features and web/mobile engineering

Researched 2026-11-25. Primary sources: the engine repo source (main branch), the docs repo markdown (rendered at docs.openwebgal.com/en/), the GitHub releases API for WebGAL and WebGAL Terre. Repo facts at time of research: about 4,050 stars, license MPL-2.0, last push 2026-11-21 ([GitHub API repo record](https://api.github.com/repos/OpenWebGAL/WebGAL)).

Short URL keys used below:
- SRC = https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/
- DOCS = https://docs.openwebgal.com/en/
- REL = https://github.com/OpenWebGAL/WebGAL/releases/tag/

## 1. Player features (backlog, rollback, auto/skip, saves, gallery, title, settings, choices, text box, typewriter)

### Takeaway
WebGAL ships a complete classic VN player shell out of the box: a 200-entry backlog where each line can replay its voice or jump the game back to that point, auto and skip (read-only or all), paged save/load with 480x270 WebP canvas thumbnails, quick save/load, a CG/BGM "Appreciation" gallery, a flowchart of unlocked story nodes, a panic (boss-key) screen, and a settings menu with per-channel volumes, text speed, auto speed, text size, font, textbox opacity, fullscreen and language.

### Cited Findings
**Backlog and rollback**
- Backlog size is capped by `SYSTEM_CONFIG.backlog_size: 200`; the same config sets `fast_timeout: 50` (skip interval in ms) and `textInitialDelay: 80` ("cannot be less than 50") — [SRC src/config/index.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/config/index.ts)
- Each backlog item stores a full `currentStageState` plus a `saveScene`, i.e. a whole stage snapshot per line, not just the text — [SRC src/Core/Modules/backlog.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/Modules/backlog.ts)
- Backlog UI: clicking an entry calls `jumpFromBacklog(index)` (rollback to that line); entries whose stage state has a `vocal` get a replay button that first pauses all other backlog audio and the current `#currentVocal`, unmounts the `vocal-play` perform "to avoid its blockingAuto blocking autoplay", then plays that line's audio element — [SRC src/UI/Backlog/Backlog.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/Backlog/Backlog.tsx)
- 4.6.2 fixed "autoplay possibly continuing after opening the Backlog" and "multiple backlog voices, or backlog voice and current game voice, playing at the same time" — [REL 4.6.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.2)
- 4.5.12 and 4.4.11 both list Backlog performance optimisation as a fix (the backlog is a known hot spot) — [REL 4.5.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.12); [REL 4.4.11](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.11)

**Auto and skip**
- Auto mode "has low priority and waits while blocking performances (such as dialogue, video, or animation) are running"; fast-forward skips most performances but still stops for choices and input, using a shorter interval — [DOCS tech](https://docs.openwebgal.com/en/tech/)
- 4.5.20 added "read history and skip mode settings, supporting read-text skip or full skip; read text is now shown in light gray by default" — [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20)
- `wait` gained `nobreak` (cannot be skipped by click or auto) in 4.5.20, and `goNextWhenOver` in 4.5.14 — [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20); [REL 4.5.14](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.14)
- Mouse wheel can trigger fast-forward (several fixes reference "fast-forward triggered by mouse wheel") — [REL 4.5.17](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.17)

**Saves**
- `saveGame` refuses to save while a scene write is in progress ("state is torn: scene stack changed but current scene and sentence ID not yet switched") — [SRC saveGame.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/controller/storage/saveGame.ts)
- Thumbnail: draws the `#pixiCanvas` into a 480x270 canvas and stores `toDataURL('image/webp', 0.5)` in the save; the save also holds a deep copy of stage state, the full backlog, sentence id, scene stack, scene URL, local variables and a save time string — [SRC saveGame.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/controller/storage/saveGame.ts)
- Persistence uses `localforage` (IndexedDB) keyed by `Game_key`, with 100 ms debounced writes and migration that back-fills missing default fields instead of resetting old user data — [SRC storageController.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/controller/storage/storageController.ts); [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20)
- Saves are paged (`slPage` in option data); save/load presets in 4.7 include "2×5 Grid", "Vertical List" and "Split Preview" — [SRC userDataInterface.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/store/userDataInterface.ts); [DOCS custom-ui](https://docs.openwebgal.com/en/webgal-script/custom-ui.html)
- Saves can be exported/imported (System options strings `gameSave.dialogs.import.*`; 4.6.7 fixed "unopened save pages not being included when exporting saves") — [SRC System.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/Menu/Options/System/System.tsx); [REL 4.6.7](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.7)
- `Enable_Continue` config shows a title-screen Continue button; it is greyed out without an autosave, and autosaves are cleared when the game ends (4.6.1) — [REL 4.6.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.1); [DOCS config](https://docs.openwebgal.com/en/config.html)

**Bottom control bar (in-game quick menu)**
- Button labels in the control bar: auto, backlog, flowchart, forward (skip), fullscreen, hide (text box), load, options, quicklyLoad, quicklySave, replay (voice), save, title — [SRC BottomControlPanel.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/BottomControlPanel/BottomControlPanel.tsx)
- 4.5.13 added a fullscreen button and an exit-game button to the control bar; 4.5.14 added an exit confirmation dialog; 4.4.10 "optimized the logic for auto-hiding control buttons" — [REL 4.5.13](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.13); [REL 4.5.14](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.14); [REL 4.4.10](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.10)

**Settings**
- Stored options: `volumeMain, textSpeed, autoSpeed, textSize, vocalVolume, bgmVolume, seVolume, uiSeVolume, slPage, textboxFont, textboxOpacity, language, voiceInterruption, fullScreen, skipAll` — [SRC userDataInterface.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/store/userDataInterface.ts)
- Display tab has fullScreen, textFont, textSize, textSpeed, textboxOpacity, a live textPreview; System tab has autoSpeed, language, skipAll, save import, and reset (clear all / clear saves / reset settings) — [SRC Display.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/Menu/Options/Display/Display.tsx); [SRC System.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/Menu/Options/System/System.tsx)
- 4.5.11 "allows a wider range of adjustment for text display speed and autoplay speed"; 4.5.13 sliders show a live value tooltip on hover/drag — [REL 4.5.11](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.11); [REL 4.5.13](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.13)

**Gallery, flowchart, title, panic**
- "Appreciation" (Extra) has CG and BGM tabs; `unlockCg` / `unlockBgm` script commands; video can be an unlockable CG (4.5.12); CGs can be grouped by `series` and sorted by `order`, shown as a stack (4.6.1); unlocks are written to storage immediately (4.5.18) — [DOCS audio](https://docs.openwebgal.com/en/webgal-script/audio.html); [REL 4.5.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.12); [REL 4.6.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.1); [REL 4.5.18](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.18)
- Flowchart (4.6.2): players view unlocked story nodes from the menu or bottom bar and jump back to unlocked scenes; multiple routes, unlock records, locked-node visibility (`Flowchart_Locked_Node_Visibility: node|all|none`) — [REL 4.6.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.2); [DOCS config](https://docs.openwebgal.com/en/config.html)
- Title screen: `Title_img`, `Title_bgm`, multiple `Game_Logo` images separated by `|` shown in sequence — [DOCS config](https://docs.openwebgal.com/en/config.html)
- `Show_panic` enables a "panic button" (emergency-avoidance overlay mounted at `#html-body__panic-overlay`) — [DOCS config](https://docs.openwebgal.com/en/config.html); [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)

**Choices**
- `choose:Text:target.txt|Text2:label;` jumps to a scene file or a label; it "pauses subsequent story playback and autoplay" until a pick — [DOCS choose](https://docs.openwebgal.com/en/script-reference/commands/choose.html)
- Per-option conditions: `(cond)` controls display, `[cond]` controls clickability, `->` separates them from the text, e.g. `choose:(hasTicket==true)->Show ticket:ticket|(doorPower>0)[doorPower>1]->Force the door:force|Go home:home;` — [DOCS choose](https://docs.openwebgal.com/en/script-reference/commands/choose.html)
- Choice UI presets in 4.7: `default`, `sleek-dark` — [DOCS custom-ui](https://docs.openwebgal.com/en/webgal-script/custom-ui.html)

**Text box and typewriter**
- Text box presets (4.7): Refine 2026 default, WebGAL Classic, WebGAL Black, Bare Base — [DOCS custom-ui](https://docs.openwebgal.com/en/webgal-script/custom-ui.html)
- Medium/large font shows 2 lines, small shows 3; `Max_line` and `Line_height` config override this (4.5.17/4.5.18) — [DOCS dialogue](https://docs.openwebgal.com/en/webgal-script/dialogue.html); [DOCS config](https://docs.openwebgal.com/en/config.html)
- Typewriter: characters fade in one by one; 4.6.5 made "the text speed setting now also control how fast each character fades in" and fixed the last characters popping in at once; 4.5.13 made only the text, not the whole box, re-render; 4.5.14 added per-character animation for styled text with ruby — [REL 4.6.5](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.5); [REL 4.5.13](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.13); [REL 4.5.14](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.14)
- `setTextbox:hide;` hides the box and the player cannot reopen it until `setTextbox:on;` — [DOCS dialogue](https://docs.openwebgal.com/en/webgal-script/dialogue.html)
- `getUserInput:name -title=... -buttonText=OK;` text input with default value (4.5.13) and regex validation `rule/ruleFlag/ruleText` (4.5.19) — [DOCS variable](https://docs.openwebgal.com/en/webgal-script/variable.html); [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19)

### Inferences
- Storing a full stage snapshot per backlog line is what makes "jump back from backlog" a true rollback (background, figures, BGM restored); the cost is memory, which is why the cap is 200 and why backlog perf shows up repeatedly in fixes. A video-first game could store only a scene/beat id plus variables per entry, which is much lighter.
- The repeated bugs around voice overlap and autoplay after opening the backlog show where these systems collide; a phone game with voiced replays should centrally own "one voice at a time" and pause auto whenever any overlay opens.
- Save thumbnails taken from the render canvas at 480x270 WebP q0.5 keep each save small (tens of KB); for a video game the equivalent would be grabbing a video frame to a canvas (subject to CORS on the video source).

### Gaps
- Number of save slots per page and total pages was not confirmed in code (the "2×5 grid" preset suggests 10 per page).
- Exact numeric ranges of text speed / auto speed were not read from code.
- No dedicated "rollback by scroll/back key" separate from backlog jump was found; I did not confirm whether a one-step "back" exists outside the backlog.

## 2. Presentation (figures, expressions, Live2D/Spine, lip-sync, transitions/effects, video, BGM/ambience)

### Takeaway
Rendering is a Pixi.js stage with React UI on top; figures are images, Live2D or Spine with positions, ids, z-index, blend modes and transforms/filters; lip-sync is driven by a Web Audio analyser on the voice (or simulated if no voice); video plays full-screen or as a background; BGM has fade-in/out and looping SE channels with ids.

### Cited Findings
**Figures and expressions**
- `changeFigure` places figures `-left`, `-right` or centre, plus (4.6.3) left 1/4, left 1/3, right 1/3, right 1/4; free figures by `-id`; `-zIndex`; `-blendMode=normal|add|multiply|screen` (4.5.18) — [DOCS changeFigure](https://docs.openwebgal.com/en/script-reference/commands/changeFigure.html); [REL 4.6.3](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.3); [REL 4.5.18](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.18)
- Since v4.6.4, changing position of a same-id figure replaces it and resets effects; to move while keeping effects use `setTransform`/`setAnimation` — [DOCS changeFigure](https://docs.openwebgal.com/en/script-reference/commands/changeFigure.html)
- `changeFigureDiff` (4.6.5) swaps a variant such as expression while position, effects and layer stay; same-size images cross-fade — [REL 4.6.5](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.5)
- Composite figures (4.6.7): body/outfit/expression layers with per-layer offset/scale/rotation and presets, e.g. `character:alice -left;`, `character:alice.smile -left;`, `character:alice -left -components=base,casual,smile;` — [DOCS bg-and-figure](https://docs.openwebgal.com/en/webgal-script/bg-and-figure.html); [REL 4.6.7](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.7)
- Transforms inline: `changeFigure:1/open_eyes.png -transform={"position":{"x":-50,"y":-20},"rotation":0.1,"scale":{"x":1.2,"y":1.2},"brightness":0.5,"blur":10};` — [DOCS changeFigure](https://docs.openwebgal.com/en/script-reference/commands/changeFigure.html)

**Live2D / Spine**
- Live2D: the creator obtains a Live2D licence and drops `live2d.min.js` and `live2dcubismcore.min.js` into a `lib` folder (engine, game, or source); models go in `game/figure`, called by their json; `-motion=` and `-expression=` switch them — [DOCS live2d](https://docs.openwebgal.com/en/live2d.html)
- Live2D became dynamically loaded in 4.5.12 ("you don't need to modify the source code, just import the Live2D SDK"); Blink/Focus parameters in 4.5.15; `Cubism_Memory_Reserved_Size_MB` (default 32, try 64/128 if figures freeze) in 4.6.6 — [REL 4.5.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.12); [REL 4.5.15](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.15); [DOCS config](https://docs.openwebgal.com/en/config.html)
- Spine: because of the Spine Runtimes licence, WebGAL removed `pixi-spine`; users install `pixi-spine@3.1.2` and uncomment loader lines in `spine.ts`; call `changeFigure:exampleSpine/data.json?type=spine -motion=... -skin=...` — [DOCS spine](https://docs.openwebgal.com/en/spine.html)

**Lip-sync and blink**
- Voice-driven: an `AnalyserNode` on the voice's `MediaElementAudioSourceNode`; average of `getByteFrequencyData` gives a level; thresholds adapt to the running max (open > 75 % of max, half-open > 50 %), lerped to `open/half_open/closed` states; for Live2D it sets mouth Y directly — [SRC vocalAnimation.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/gameScripts/vocal/vocalAnimation.ts)
- `ensureAudioContextReady` creates (`AudioContext` or `webkitAudioContext`) and `resume()`s a suspended context before analysis; 4.5.20 fixed "lip-sync analysis or vocal performs failing when the browser suspends AudioContext before playback" — [SRC vocalAnimation.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/gameScripts/vocal/vocalAnimation.ts); [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20)
- Blink: eyes closed 200 ms, then reopen, next blink after a random 3.5–3.8 s — [SRC vocalAnimation.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/gameScripts/vocal/vocalAnimation.ts)
- Simulated lip-sync (added 4.5.8) when there is no voice file: random level walk every 50 ms within 15–100 — [SRC createSimulatedVocal.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/gameScripts/say/createSimulatedVocal.ts); [REL 4.5.8](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.8)
- Image sprites register mouth diffs: `changeFigure:1/normal.png -id=charA -mouthOpen=1/mouth_open.png -mouthHalfOpen=1/mouth_half.png -mouthClose=1/normal.png;` then `CharacterA:Hello -vocal=charA_hello.wav -figureId=charA;` — [DOCS animation](https://docs.openwebgal.com/en/webgal-script/animation.html)

**Transitions, animations, effects**
- Default enter/exit is a fade; override right after placing: `setTransition: -target=fig-center -enter=enter-from-bottom -exit=exit;`; `-enterDuration/-exitDuration` (4.5.17) — [DOCS animation](https://docs.openwebgal.com/en/webgal-script/animation.html); [REL 4.5.17](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.17)
- `setAnimation`, `setTempAnimation`, `setTransform` with `ease` and `keep` (4.5.14), `parallel` (4.5.20), `ignoreDefault` (4.6.1), and a new relative-to-current-state animation format with built-in `-v2` animations (4.6.6) — [REL 4.5.14](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.14); [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20); [REL 4.6.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.1); [REL 4.6.6](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.6)
- Filters: Bevel, Bloom (4.5.14), adjustment (brightness/contrast/saturation, 4.5.13), ripple (4.4.10), and film filters `oldFilm / dotFilm / reflectionFilm / glitchFilm / rgbFilm / godrayFilm` (4.5.19) — [REL 4.5.14](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.14); [REL 4.5.13](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.13); [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19)
- Particle effects via Pixi: `pixiInit;` then `pixiPerform:rain|snow|heavySnow|cherryBlossoms;`, stackable; custom effects are `PIXI.Container`s registered with `registerPerform('name', { fg, bg })` in foreground/background effect containers — [DOCS special-effect](https://docs.openwebgal.com/en/webgal-script/special-effect.html)
- Background "EBG": the page has a blurred (`filter: blur(50px)`) copy of the current background behind the 16:9 stage to fill letterbox bars — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html); [REL 4.5.18](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.18)
- GIF figures/backgrounds supported (4.5.17); video as background (4.5.12) — [REL 4.5.17](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.17); [REL 4.5.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.12)

**Video and audio**
- `playVideo:OP.mp4;` with `-skipOff` to forbid skipping; 4.6.2 fixed "video playback failures possibly blocking progress" and skipOff videos still skippable by double-click — [DOCS video](https://docs.openwebgal.com/en/webgal-script/video.html); [REL 4.6.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.2)
- `bgm:file.mp3 -volume=30 -enter=3000;` fades in; `bgm:none -enter=3000;` fades out; voice `Name:line -V3.ogg -volume=30;`; `playEffect:x.mp3 -id=rain;` loops until `playEffect:none -id=rain;` — [DOCS audio](https://docs.openwebgal.com/en/webgal-script/audio.html)
- Voice extensions recognised: .ogg, .mp3, .wav, .opus (opus since 4.6.3) — [DOCS say](https://docs.openwebgal.com/en/script-reference/commands/say.html); [REL 4.6.3](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.3)
- FAQ: "On Apple's Safari browser, ogg files are not supported" — convert to mp3 — [DOCS faq](https://docs.openwebgal.com/en/faq.html)
- Missing or failing effect audio no longer blocks playback or auto-advance (4.5.17) — [REL 4.5.17](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.17)

### Inferences
- The adaptive-threshold analyser approach (thresholds relative to the running max of the current line) is a cheap, model-free way to make mouths move with TTS voices of differing loudness; it needs a resumed AudioContext created inside a user gesture on iOS.
- "Missing asset must never block progress" (failed SE, failed video) is a recurring fix theme; a web film game should treat every media failure as skippable with a timeout.
- The blurred-background fill for non-16:9 screens is a simple trick for phones with 19.5:9 or 20:9 aspect ratios held sideways.

### Gaps
- The FAQ's Safari-ogg note may be dated (newer Safari versions have added some Ogg/Opus support); not verified here.
- No details found on how the Pixi stage composes with React UI layers beyond the ids (`#pixiCanvas`, `#root`).

## 3. Web engineering (preloading, loading screens, caching/PWA/offline, mobile performance, landscape, iOS audio unlock, scene fetching)

### Takeaway
WebGAL fetches scenes as plain `.txt` files on demand, then prefetches assets in a sliding window (20 lines of assets, 36 lines of sub-scene references, sub-scenes one level deep) through throttled `<link rel=prefetch>` queues; it scales a fixed 2560x1440 stage with CSS transforms and force-rotates portrait screens on non-iOS devices; a "press the screen to start" landing page provides the user gesture that unlocks audio; its service worker caches only hashed build JS/CSS/fonts (not game media) and is disabled on iOS — so there is no offline mode for game content.

### Cited Findings
**Scene fetching**
- The engine first fetches `start.txt`; scripts are split by line, `;` starts a comment, statements are `command:content -arg1 -arg2`, unknown commands become dialogue (`say`); `changeScene` replaces, `callScene` pushes onto a call stack — [DOCS tech](https://docs.openwebgal.com/en/tech/)
- Docs warn that very long single files cause "slow loading and slow response"; 4.6.5 fixed "slow loading of long scenes with many resources"; 4.6.1 fixed a call stack overflow in long scenes — [DOCS scenes](https://docs.openwebgal.com/en/webgal-script/scenes.html); [REL 4.6.5](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.5); [REL 4.6.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.1)
- The stage is not cleared on scene change: BGM, figures, backgrounds carry into the next scene — [DOCS scenes](https://docs.openwebgal.com/en/webgal-script/scenes.html)

**Preloading (current code)**
- Progress prefetch: `PROGRESS_ASSET_LOOKAHEAD = 20` lines and `PROGRESS_SUB_SCENE_LOOKAHEAD = 36` lines from the current sentence; deduplicated by URL; re-run only when `sceneUrl#sentenceId` changes; also feeds a Pixi asset preload list — [SRC progressPrefetcher.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/util/prefetcher/progressPrefetcher.ts)
- On parse, only assets in the first `INITIAL_PARSE_LINE_LOOKAHEAD = 24` lines are prefetched ("avoid the parser triggering a whole-scene preload at once"); assets are queued and injected one at a time every `ASSET_PREFETCH_INTERVAL_MS = 220` ms as `<link rel="prefetch" as="image|audio|video">` (opus gets `type="audio/ogg"`); links are cleared on scene switch — [SRC assetsPrefetcher.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/util/prefetcher/assetsPrefetcher.ts)
- Sub-scenes are fetched and parsed in a queue every `SCENE_PREFETCH_INTERVAL_MS = 320` ms "to avoid background preloading competing with the current scene's loading"; depth is 1 (a prefetched sub-scene only prefetches its first lines) — [SRC scenePrefetcher.ts](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/Core/util/prefetcher/scenePrefetcher.ts); [DOCS tech](https://docs.openwebgal.com/en/tech/)
- History: 4.5.20 changed to "prefetching follows story progress with a lookahead window, deduplicated asset and scene queues, and throttled requests"; earlier docs describe preloading all assets after parse with one level of sub-scene expansion — [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20); [DOCS tech](https://docs.openwebgal.com/en/tech/)
- Template style files (title, textbox, choose) are preloaded at startup (4.5.18) — [REL 4.5.18](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.18)

**Rendering performance**
- 4.5.20: "The Pixi stage now supports on-demand rendering, running the ticker only while animations or dynamic resources exist to reduce idle resource usage" — [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20)
- 4.5.2 removed debug prints from production builds for performance; 4.5.15 reduced bundle size; 4.4.11 "slightly improve crash situation on iOS devices" — [REL 4.5.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.2); [REL 4.5.15](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.15); [REL 4.4.11](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.11)

**Landscape and layout**
- Fixed design canvas 2560x1440; on every resize the `#root` and landing page are CSS-transformed: in landscape, scaled to fit by height or width depending on 16:9; in portrait (non-iOS) the whole app is `rotate(90deg)` plus translate and scale so it plays sideways — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- "iOS does not force rotation": on iOS portrait it only scales to width; iOS also uses `viewport-fit=cover`, a 15 px bottom inset, a 500 ms debounced resize, `font-synthesis: none`, and hides the blurred background layers — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- Viewport meta disables zoom (`maximum-scale=1, user-scalable=no`); html/body `overflow: hidden`, black background — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- iPad detection includes iPadOS posing as Mac (`/Mac/` platform with `maxTouchPoints > 1`) — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- Related fixes: Safari/iOS viewport size and scaling (4.5.19), iOS font overlapping (4.5.0), line breaks/spaces on iOS/Safari (4.4.12) — [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19); [REL 4.5.0](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.0); [REL 4.4.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.12)
- PWA manifest: `"display": "fullscreen"`, `"orientation": "landscape"`, maskable 192/512 icons — [SRC public/manifest.json](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/public/manifest.json)
- Fullscreen game function added 4.4.12, a fullscreen option in settings and control bar — [REL 4.4.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.12); [SRC Display.tsx](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/src/UI/Menu/Options/Display/Display.tsx)

**Loading screen and audio unlock**
- First screen is static HTML in `index.html` (visible before the JS bundle runs): "PRESS THE SCREEN TO START" with a blinking glow. The tap resolves an `enterPromise`; when both it and a `renderPromise` (resolved by the app) settle, the page dispatches a synthetic click on `.title__enter-game-target` — commented "send the play-bgm event". On iOS the fade animation is skipped (hide delay 0 vs 2000 ms) — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- Terre 4.7.0-preview.2 adds a configurable "landing launch image" to replace this first-screen background — [Terre release 4.7.0-preview.2](https://github.com/OpenWebGAL/WebGAL_Terre/releases/tag/4.7.0-preview.2)
- 4.4.12 fixed "audio cannot be played automatically in some cases" — [REL 4.4.12](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.12)

**Caching / service worker / offline**
- The service worker caches only same-origin GETs matching hashed build assets `assets/*-<hash>.(js|css|ttf|woff|woff2)`, cache-first, cache name `webgal-build-assets-v1`, old `webgal-*` caches deleted on activate; game media (images, audio, video, scene txt) is not cached by it — [SRC webgal-serviceworker.js](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/public/webgal-serviceworker.js)
- Registration is bypassed (and existing WebGAL SWs/caches unregistered, with a one-time reload) on iOS, localhost/file previews and Electron; it requires a secure context — [SRC index.html](https://github.com/OpenWebGAL/WebGAL/blob/main/packages/webgal/index.html)
- History: 4.5.19 "refactored Service Worker with a cache-first strategy for critical game assets"; 4.5.20 then "fixed Service Worker cache interference in local preview, Electron, and iOS environments; only hashed build assets are now cached" — [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19); [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20)
- Exported games must be served over HTTP; opening from `file://` fails due to browser security policy — [DOCS faq](https://docs.openwebgal.com/en/faq.html)

### Inferences
- The windowed, throttled prefetch (20 lines ahead, one request per 220 ms, sub-scenes at 320 ms, depth 1) is a deliberate move away from "preload the whole scene", made after real slow-load reports; it maps well to a video game: prefetch the next N beats' clips plus the first clip of each reachable branch, throttled so the playing clip keeps bandwidth.
- `<link rel=prefetch>` only warms the HTTP cache (and iOS Safari support for prefetch is historically weak); for large video a Next.js game would get more control from Cache Storage or IndexedDB with explicit fetches.
- WebGAL's experience suggests service workers on iOS caused enough trouble that they turned them off there entirely; a game that relies on a SW for offline play on iPhone should test that path carefully.
- Force-rotating with CSS when the phone is portrait (non-iOS) avoids a "please rotate" screen but makes touch coordinates and system UI awkward; WebGAL explicitly does not do it on iOS.
- The static HTML tap-to-start gate does double duty: a loading cover while the bundle loads and the user gesture needed to start audio.

### Gaps
- No evidence of a progress-bar loading screen for scene changes; I found none in the code read.
- No offline/"download the whole game" feature found for the web build; the Android route is a native wrapper project.
- I did not verify how video is preloaded beyond `as="video"` prefetch links.

## 4. Authoring (script format, WebGAL Terre editor, live preview, branching, variables, templates/UI, i18n)

### Takeaway
Games are plain-text `.txt` scenes in a terse `command:content -flags;` language; WebGAL Terre is a local web editor (Node backend on localhost:3001) with graphical and code editing kept fully compatible, live preview over an editor debug protocol (WebSocket), asset management, a 4.7 visual template editor, and exports to web, Windows and Android project.

### Cited Findings
**Script syntax samples**
- Dialogue `Yukino:Please have some tea;`, continue speaker `;Sorry...;`, narration `:This is a monologue;`, black-screen text `intro: Line one|Line two -hold;` — [DOCS dialogue](https://docs.openwebgal.com/en/webgal-script/dialogue.html)
- `say` flags: `-notend` (run next command when text done), `-concat` (append to previous text), `-speaker=`, `-clear`, `-vocal=file`, `-volume=`, `-fontSize=small|medium|large|default` (sticky), `-left/-right/-center/-figureId=` drive mouth sync — [DOCS say](https://docs.openwebgal.com/en/script-reference/commands/say.html)
- Statements can span multiple lines (4.5.10 for intro/say/args; 4.6.3 generally); inline comments preserved (4.5.18) — [REL 4.5.10](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.10); [REL 4.6.3](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.3); [REL 4.5.18](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.18)

**Branching and variables**
- `changeScene:Chapter-2.txt;`, `callScene:x.txt;` (returns), `label:` / `jumpLabel:` (goto within a file) — [DOCS scenes](https://docs.openwebgal.com/en/webgal-script/scenes.html)
- `setVar:a=1;`, `random(5,10,true)`, `-when=a>1` on any statement (string compare with quotes since 4.5.18), `{var}` interpolation, `-global` persistent variables for multi-playthrough, `$stage.*` and `$userData.*` built-ins (4.5.4) and config variables writable with `-global` — [DOCS variable](https://docs.openwebgal.com/en/webgal-script/variable.html)
- Scene calls with arguments as local variables and return values (4.6.3): `callScene:battle.txt -enemy=Slime -hp=100 -writeReturnTo=result;` then `return:victory;` inside; lookup order local → normal → global — [DOCS variable](https://docs.openwebgal.com/en/webgal-script/variable.html); [REL 4.6.3](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.3)

**i18n**
- `Default_Language` sets first-launch UI language (zh_CN, zh_TW, en, ja, fr, de, pt_BR, ko); players switch in Options; script translation is done by branching to per-language scene files: `setVar:lang=($userData.optionData.language); changeScene:start_en.txt -when=lang==1;` — [DOCS config](https://docs.openwebgal.com/en/config.html)

**WebGAL Terre editor**
- "Create your own Galgame in the fastest way, and support exporting as web pages and Windows executable files"; upload/manage/preview assets; multi-tab script editor — [Terre README_EN](https://github.com/OpenWebGAL/WebGAL_Terre/blob/main/README_EN.md)
- Runs locally and opens `http://localhost:3001/`; recommended method — [DOCS getting-started](https://docs.openwebgal.com/en/getting-started.html)
- "We have designed the code editing and graphical editing modules to be fully compatible, allowing creators to seamlessly switch between the two modes"; full-stack TypeScript, packages `origine2` (frontend), `terre2` (backend), `terre-electron`, `WebGAL-electron` — [DOCS terre](https://docs.openwebgal.com/en/developers/terre.html)
- Terre's contribution rules forbid AI-generated text in issues/PRs and require humans to design UI prototypes ("AI-generated UIs frequently do not align with human usage habits") — [DOCS terre](https://docs.openwebgal.com/en/developers/terre.html)
- Live preview: engine "accept commands from editor" (4.4.11), WebSocket fixes (4.5.0), experimental "fast preview" that fast-forwards to the edited line (4.5.2), timeout notification and debug protocol (4.6.0), debug variables and template refresh (4.6.1), `-defaultChoose=N` so preview can pass choices — [REL 4.4.11](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.4.11); [REL 4.5.0](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.0); [REL 4.5.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.2); [REL 4.6.0](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.0); [REL 4.6.1](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.6.1); [DOCS choose](https://docs.openwebgal.com/en/script-reference/commands/choose.html)
- Docs warn the editor previews a single scene without earlier scenes' carried-over stage, so preview and real play can differ — [DOCS scenes](https://docs.openwebgal.com/en/webgal-script/scenes.html)
- Export: "Export to Web" (deploy like any static site, e.g. GitHub Pages); Android project export opened in Android Studio (template repo nini22P/WebGAL-Android) — [DOCS publish/web](https://docs.openwebgal.com/en/publish/web/); [DOCS publish/android](https://docs.openwebgal.com/en/publish/android/)
- VS Code syntax-highlighting extension exists (`c6h5-no2.webgal-script-basics`) — [DOCS getting-started](https://docs.openwebgal.com/en/getting-started.html)

**Templates / UI customisation**
- Legacy: SCSS per screen in `game/template/` (e.g. `Stage/Textbox/textbox.scss`, `UI/Title/title.scss`) — [DOCS custom-ui](https://docs.openwebgal.com/en/webgal-script/custom-ui.html)
- 4.7.0 preview: `"uiMode": "custom"` splits 12 screens (title, textbox, choose, save, load, options, extra, flowchart, menuPanel, backlog, bottomControlPanel, globalDialog), each with switchable presets; Terre's three-pane visual editor lets you drag parts, style Default/Hover/Active/Disabled states, preview with mock data; `create-webgal-ui` scaffold builds custom screen plugins — [DOCS custom-ui](https://docs.openwebgal.com/en/webgal-script/custom-ui.html); [REL 4.7.0-preview.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.0-preview.2)
- Default font changed to Resource Han Rounded (4.5.19); template fonts from `template.json` (4.5.17) — [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19); [REL 4.5.17](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.17)

### Inferences
- The "fast preview" pattern (replay the script headlessly up to the edited line, auto-picking choices with `defaultChoose`, then show that state) is a strong idea for checking any branching story: it doubles as an automated walk of every road.
- Splitting UI into 12 named screens each with presets is a useful checklist of the screens a complete VN-style player needs.

### Gaps
- Did not inspect Terre's flowchart/graph view of scenes or its exact preview protocol messages.

## 5. Versions 2024–2026, notable features, license

### Takeaway
WebGAL is actively maintained (55 releases from 4.4.0 in July 2023 to 4.7.0-preview.2 on 2026-11-21); the latest stable is 4.6.7 (2026-11-14) and 4.7 previews bring the modular UI system; it is MPL-2.0 and free for commercial use.

### Cited Findings
- Release count and range from the GitHub API: 55 releases, oldest 4.4.0 (2023-07-03) — [GitHub releases API](https://api.github.com/repos/OpenWebGAL/WebGAL/releases?per_page=100)
- Timeline highlights: 4.4.12 (2024-03) fullscreen; 4.4.13 (2024-03) `-when` and engine-level Spine; 4.5.0 (2024-05) title/textbox UI customisation; 4.5.2 (2024-06) fast preview, Spine backgrounds; 4.5.8 (2024-10) simulated lip-sync, Live2D bounds, z-index; 4.5.12 (2025-03) video backgrounds, dynamic Live2D, video CG; 4.5.14 (2025-06) Bloom/Bevel, Spine motions, exit confirmation; 4.5.17 (2025-12) Steam achievements, GIF; 4.5.19 (2026-04) film filters, Spine skins, SW refactor; 4.5.20 (2026-05) windowed prefetch, on-demand Pixi rendering, read-skip; 4.6.0 (2026-05) state-restore consistency; 4.6.2 (2026-07) flowchart; 4.6.3 (2026-08) scene call arguments/returns, opus; 4.6.5 (2026-09) figure diffs, preload/caching improvements; 4.6.6 (2026-10) relative animations; 4.6.7 (2026-11) composite figures — [REL list](https://github.com/OpenWebGAL/WebGAL/releases)
- 4.7.0-preview.0/1/2 (2026-11-15 to 11-21): modular per-screen UI, preset variants, `create-webgal-ui`; Terre 4.7.0-preview.2 bundles that engine and upgrades desktop Electron to v30 — [REL 4.7.0-preview.2](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.7.0-preview.2); [Terre release 4.7.0-preview.2](https://github.com/OpenWebGAL/WebGAL_Terre/releases/tag/4.7.0-preview.2)
- From 4.5.20 on, releases include a packaged web build of the engine; earlier releases were source only — [REL 4.5.20](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.20); [REL 4.5.19](https://github.com/OpenWebGAL/WebGAL/releases/tag/4.5.19)
- License: "you can use it free under the MPL-2.0 license, including commercially" — [WebGAL README](https://github.com/OpenWebGAL/WebGAL); [Terre README_EN](https://github.com/OpenWebGAL/WebGAL_Terre/blob/main/README_EN.md)
- Live2D and Spine runtimes are not bundled; each creator must license them — [DOCS live2d](https://docs.openwebgal.com/en/live2d.html); [DOCS spine](https://docs.openwebgal.com/en/spine.html)
- Docs say to use a modern browser (Chrome / Firefox / Edge); "Problems that may be caused by using other browsers will not be solved" — [DOCS getting-started](https://docs.openwebgal.com/en/getting-started.html)

### Inferences
- MPL-2.0 is file-level copyleft: copying specific WebGAL source files (for example the prefetcher or lip-sync analyser) into another project would require keeping those files under MPL-2.0 and publishing changes to them; reimplementing the ideas does not. (Licence interpretation, not legal advice.)
- The tech stack (React UI + Pixi.js stage + Vite build, localforage saves) is close to a Next.js game's stack, so its patterns port with little translation.

### Gaps
- The docs "Version Updates" page (/en/info/) carried no version list when fetched; the release history above comes from GitHub instead.
- No usage statistics, published phone-performance benchmarks, or minimum device specs were found.
