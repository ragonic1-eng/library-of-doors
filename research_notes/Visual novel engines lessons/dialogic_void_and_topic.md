# Dialogic 2, VoidNovelEngine, and the GitHub "visual-novel" topic: player-facing features and authoring models (as of 2026-11-25)

## Dialogic 2 (Godot): timelines and events, portraits, text effects, choices, history, auto-advance and skip, save/load, glossary, voice, styles, text input, variables, translation, accessibility

### Takeaway
Dialogic 2 is a Godot 4 plugin built around **timelines**: ordered lists of **events** that you can edit in a visual block editor or as plain text. It ships ready-made **subsystems** for history (simple, full and visited), auto-advance, auto-skip that stops at unread text, slot saves with screenshot thumbnails and autosave, a hover-to-define glossary, voice lines tied to text events, typed player input, CSV translation, and swappable layout "styles". It is still labelled Alpha: 2.0 Alpha 20 is the latest release found, and it breaks older saves. Its text effects are pacing tags (speed, pause, auto-advance, no-skip). Visual effects such as wave and shake come from Godot BBCode, not from Dialogic itself.

### Cited Findings
**Status and scale**
- 6.2k stars, 370 forks. The README says Dialogic 2 "requires at least Godot 4.5" and warns "During the Alpha and Beta version stages, code may change." — [GitHub repo](https://github.com/dialogic-godot/dialogic)
- Last updated Nov 19, 2026. It is the #3 most-starred repo in the visual-novel topic, behind LunaTranslator and Ren'Py. — [GitHub topic, by stars](https://github.com/topics/visual-novel?o=desc&s=stars)
- **2.0 Alpha 20 (21 Jul):**
  - portrait animations can repeat indefinitely
  - **breaking** state-system change: custom subsystems may need rewrites and old saves will not load
  - requires Godot 4.5+ (4.6+ recommended); fixes for Godot 4.7
  - background texture filtering for pixel or high-resolution art

  — [Releases](https://github.com/dialogic-godot/dialogic/releases)
- **Alpha 19 (12 Jan):**
  - drag-and-drop event creation (drop a timeline, character, audio or image file to create the matching event)
  - redesigned sidebar
  - Background "Await Fade" option
  - warnings when every choice in a question is disabled or hidden

  — [Releases](https://github.com/dialogic-godot/dialogic/releases)
- **Alpha 17 (26 Sep):**
  - "Play from Here" (Ctrl+F6) starts a test run at the current event
  - character name prefixes and suffixes
  - timeline fade-out on exit
  - Replace in timelines (Ctrl+R)
  - one unified Audio event replaces the separate Music and Sound events

  — [Releases](https://github.com/dialogic-godot/dialogic/releases)

**Authoring model: timelines and events**
- Timelines can be written in the visual editor or in a text editor, created from code, and tested with a "Play Timeline" button. You start one with `Dialogic.start(timeline)`. — [Getting Started](https://docs.dialogic.pro/getting-started.html)
- **Text syntax:**
  - `Speaker (expression): line`
  - `join "Char" (portrait) center` and `leave --All--`
  - choices as `- Option | [if {John.Relationship} > 23]`
  - indented `if / elif / else` blocks
  - `set {Var} += 10`
  - `label`, `jump Timeline/Label`, `return`
  - `do Autoload.method()`
  - `# comment`

  — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Event classes in the reference:** Background, Call, Character, Choice, Comment, Condition, End Branch, End Timeline, Glossary, History, Jump, Label, Clear, Music, Position, Return, Save, Setting, Signal, Sound, Style, Text, TextInput, Variable, Voice, Wait, WaitInput. — [Docs SUMMARY.md](https://github.com/dialogic-godot/documentation/blob/main/documentation/SUMMARY.md)
- **Subsystems:** Audio, Backgrounds, Portraits, Choices, Animation, Expression, Input, Glossary, History, Jump, Save, Settings, Styles, Text, Text Input, Variables, Voice. Custom events and subsystems can be added as extensions. — [Docs SUMMARY.md](https://github.com/dialogic-godot/documentation/blob/main/documentation/SUMMARY.md)

**Characters, portraits and expressions**
- **Each character has:** a default portrait, a display name (which can be a variable), nicknames, its own style, typing-sound "moods", and a name prefix and suffix. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Expressions** are usually separate portraits, grouped by path (`Group/SubGroup/Portrait`), e.g. `(happy)`. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Positions** can be presets (`leftmost … rightmost`) or a transform string such as `pos=x0.5y1 size=y400px rot=20`. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Join and update options:** animation, length, wait, repeat, fade, mirrored, z_index, move_time, move_trans, move_ease. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Layered portraits** are driven by `extra_data`, e.g. `set Mouth/Happy`, `show Group/Layer`, `hide Group`. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Custom portrait animations** extend `DialogicAnimation`. The filename suffix sets when they play: `_in` for join, `_out` for leave, anything else for update. — [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

**Text effects (inline tags)**
- **Box control:**
  - `[n]` / `[n+]` start a new text box (`+` appends without clearing)
  - `[input]` waits for input inside one event
- **Speed and pauses:**
  - `[lspeed=x]` sets letter speed (`!` ignores the player's speed setting)
  - `[speed=x]` sets a speed multiplier (0 means instant)
  - `[pause=x]` pauses for x seconds
- **Hooks:**
  - `[signal=arg]` sends a signal to game code
  - `[portrait=name]` changes the speaker's expression mid-line
  - `[mood=name]` changes the typing sound
  - `[extra_data=…]` passes data to the portrait
- **Advance control:**
  - `[aa]` / `[aa=x]` turn on auto-advance for this line, with an optional delay
  - `[ns]` / `[ns=x]` block skipping and manual advance for this line

  — [Text Effects](https://docs.dialogic.pro/text-effects.html)
- **The Text Effects page lists no shake or wave tags.** The Writing Texts page says Text events accept BBCode (bold, italics, colours, fonts, images, "crazy wave effects"). Choice buttons need a custom RichTextLabel to show BBCode. — [Writing Texts](https://docs.dialogic.pro/writing-texts.html)
- **Text modifiers:**
  - `[br]` line break
  - `<A/B/C>` picks one option at random
  - `[if {Expr} true text/false text]` shows text by condition
  - custom modifiers can be registered

  — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Auto-pauses** after chosen punctuation are set in the Text settings. — [Docs (print)](https://docs.dialogic.pro/print.html)

**Choices**
- Each choice can hide or disable itself based on a condition. A fallback such as `[else="disable" alt_text="…"]` shows a greyed choice with different text. — [Docs (print)](https://docs.dialogic.pro/print.html)
- Custom choice buttons can read extra data, e.g. `[color="Blue" icon="res://icon.svg"]`, by extending `DialogicNode_ChoiceButton`. — [Docs (print)](https://docs.dialogic.pro/print.html)

**History and backlog**
- **Three tracks:**
  - simple history (`simple_history_content`, `get_simple_history()`) feeds the history display
  - full event history stores every event the player saw
  - visited-event tracking: `has_event_been_visited`, plus signals `visited_event` and `unvisited_event`
- `open_history()` and `close_history()` open the history window. — [History subsystem](https://docs.dialogic.pro/classes/subsystem_history.html)
- Visited history is not saved by default. It can be saved on save or autosave into the global file, so "already read" carries across saves. — [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

**Auto-advance, skip and manual advance**
- **Auto-advance** has per-character and per-word delays and several modes: `enabled_until_user_input`, `enabled_forced`, `enabled_until_next_event`. It can wait for the voice line to finish (`await_playing_voice`), and the player can scale it with `autoadvance_delay_modifier`. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Auto-skip** has `time_per_event` and `skip_voice`. It can stop on player input (`disable_on_user_input`), stop at unread text (`disable_on_unread_text`, needs History), and switch on by itself over already-seen text (`enable_on_seen`). — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Manual advance** uses the `dialogic_default_action` input action. It can be blocked with `system_enabled = false`. — [Docs (print)](https://docs.dialogic.pro/print.html)

**Save and load**
- **Named slots** live in `user://dialogic/saves/`. There are methods to list, add, delete and reset slots, track the latest slot, attach info to a slot, and read and write custom files inside a slot. — [Save subsystem](https://docs.dialogic.pro/classes/subsystem_save.html)
- **Thumbnails:** three modes (`NONE`, `TAKE_AND_STORE`, `STORE_ONLY`). You call `take_thumbnail()` before opening the save menu, so the screenshot shows the game and not the menu. — [Save subsystem](https://docs.dialogic.pro/classes/subsystem_save.html)
- **Autosave:** off by default. Modes are `ON_TIMELINE_JUMPS`, `ON_TIMER` (default 60 s) and `ON_TEXT_EVENT`. — [Save subsystem](https://docs.dialogic.pro/classes/subsystem_save.html)
- **Encryption:** an encryption password can be set in project settings (`get_encryption_password()`). — [Save subsystem](https://docs.dialogic.pro/classes/subsystem_save.html)
- **Global info** holds data outside any slot, such as text speed. `Dialogic.get_full_state()` and `load_full_state()` cover manual saves. — [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

**Glossary**
- A glossary resource holds entries with a name and alternative spellings. Matching words are highlighted in dialogue, and hovering shows the definition as a tooltip. Glossary entries are translatable. — [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

**Voice**
- A Voice event placed before a Text event sets that line's audio. The subsystem has `set_file`, `play_voice`, pause and resume, `stop_audio`, `set_volume`, `set_bus` and `get_remaining_time`, and the signal `voiceline_started` and its finished and stopped counterparts. — [Voice subsystem](https://docs.dialogic.pro/classes/subsystem_voice.html)
- Auto-advance can wait for the voice line to finish, and auto-skip can skip voice. — [Docs (print)](https://docs.dialogic.pro/print.html)

**Text input, variables and conditions**
- Text Input is a variant of Set Variable: it stores what the player types in a variable, e.g. their name. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Variables:** foldered (`{Folder.var}`). Game code can also be read with `{Autoload.var}` or `{Autoload.method()}`. Conditions use GDScript-style operators, and `Dialogic.VAR` raises the signals `variable_changed` and `variable_was_set`. — [Docs (print)](https://docs.dialogic.pro/print.html)

**Styles and layouts (the visual layout system)**
- A style is one Base layout plus a stack of Layer layouts, e.g. textbox, portraits, choices, history. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Switching styles:** a Change Style event, `Dialogic.Styles.load_style()`, or a style assigned per character. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **"Make Custom"** copies a built-in layout for editing. Exported variables in a layout show up as style settings. — [Docs (print)](https://docs.dialogic.pro/print.html)
- **Node classes include:** a TextBubble (speech-bubble layout), TypeSounds, ButtonSound, TextInput, ChoiceButton, NameLabel and PortraitContainer. — [Docs SUMMARY.md](https://github.com/dialogic-godot/documentation/blob/main/documentation/SUMMARY.md)

**Translation**
- **CSV only.** You switch it on under Settings → Translation and choose one file per project or one per timeline.
- "Update CSV files" writes a CSV with a `keys` column plus one column per locale. Timeline lines get `#id:N` translation IDs. Character names and nicknames, and glossary entries, are translated too.
- There is an editor-only "Testing locale" dropdown. At runtime you call `TranslationServer.set_locale()`.
- The docs say Dialogic supports CSV only. Godot itself supports gettext, but the docs do not cover POT.

— [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

**Pausing and signals**
- `Dialogic.paused` pauses Dialogic only, not the whole Godot scene. Signals include `timeline_started` and `timeline_ended`, `text_signal`, `Text.about_to_show_text`, `Portraits.character_joined` and `character_portrait_changed`. — [Docs (print), offset 100k](https://docs.dialogic.pro/print.html)

### Inferences
- Dialogic's strongest player-facing ideas worth borrowing:
  1. skip that stops at unread text, driven by a global "seen" record
  2. auto-advance timed per character and per word, which waits for the voice line
  3. expressions changed mid-line inside the text (`[portrait=…]`)
  4. per-line "no-skip" for key beats
  5. hover-to-define glossary words, highlighted inside dialogue
  6. disabled choices with different text, so the player sees a road exists but is locked
  7. save thumbnails taken before the menu opens
- Alpha 20 breaking old saves shows the cost of a save format that is not versioned.
- Release years are inferred, not confirmed. The releases page shows only day and month. Alpha 19 targets Godot 4.6.x and Alpha 20 fixes Godot 4.7 issues, so Alpha 17 is most likely Sep 2025, Alpha 19 Jan 2026 and Alpha 20 Jul 2026.

### Gaps
- The docs found say nothing about accessibility: no screen reader, dyslexia font or high-contrast option is documented.
- No dedicated shake or wave Dialogic tags were found. Visual text effects come from Godot BBCode (Godot's RichTextLabel has built-in `[wave]` and `[shake]` effects, but that is general Godot knowledge and was not fetched here).
- The fetched pages do not describe the history layout's look (e.g. whether you can jump back from the log, or replay voice from it).
- The Text Input event's options (default text, allow empty) were not fetched.

---

## VoidNovelEngine: what it is, node-based scripting, features, platforms, how it differs

### Takeaway
VoidNovelEngine is a young, MIT-licensed **node-graph (blueprint/flowchart) visual novel engine** for Windows, written in C++ and Lua on Raylib, SDL and Dear ImGui. Authors connect dialogue, choice, transition and character-control nodes "like drawing a mind map" instead of writing script. Its README describes authoring features only, not player-facing ones.

### Cited Findings
- **What it is:** described as "A free, modern engine for visual novels".
- **Built with:** C++ and Lua, using Raylib, SDL, imgui and LuaBridge3.
- **License:** MIT, including commercial use.
- **Scale:** about 1.7k stars, 156 forks, 17 commits.

— [GitHub repo](https://github.com/VoidmatrixHeathcliff/VoidNovelEngine)
- **Authoring model:** node-based, no-code. Logic, branching dialogue and presentation are built by dragging and connecting nodes in a flowchart editor, with ready-made nodes for dialogue, choices, transitions and character control. Custom nodes and gameplay modules can be added. — [GitHub repo](https://github.com/VoidmatrixHeathcliff/VoidNovelEngine)
- **Other points:**
  - a portable, install-free editor
  - error and console messages point to the exact node
  - fully offline work with local packaging
  - shader support, multi-role team collaboration and possibly AI-assisted features are *planned*

  — [GitHub repo](https://github.com/VoidmatrixHeathcliff/VoidNovelEngine)
- **Platforms:** Windows binaries are on Releases, plus a Visual Studio 2022+ project. Android and macOS are "planned". — [GitHub repo](https://github.com/VoidmatrixHeathcliff/VoidNovelEngine)
- **Maturity:** migrated from an earlier experimental project. The docs are still being written and the newest code is on the `dev` branch. — [GitHub repo](https://github.com/VoidmatrixHeathcliff/VoidNovelEngine)

### Inferences
- **How it differs from Dialogic, Ren'Py and others:** the whole story is one visible graph, so branching structure is the editing surface itself. Text-script engines (Ren'Py, Naninovel, Monogatari) and Dialogic's event list hide that structure.
- **Lesson for a web player:** a graph view is useful to authors, and could be turned around into a player-facing route map (see tsukiweb's flowchart below).
- **Maturity:** with only 17 commits it is early-stage and Windows-only. It is a source of ideas, not a production engine.

### Gaps
- The README gives no last-commit date, release version or player-facing features (save, backlog, auto, skip).
- The screenshots were not analysed.

---

## Wider GitHub "visual-novel" topic: distinctive player-facing ideas, plus how web engines handle mobile and preloading

### Takeaway
The topic holds 1,609 repos. By stars it is dominated by **reading aids and translators** (LunaTranslator 14.3k, MisakaTranslator, LinguaGacha, MeguLit, kimochi) and by engines (Ren'Py 7.1k, Dialogic 6.2k, WebGAL 4.1k, Monogatari 896). Web engines handle phones by being responsive, by becoming installable PWAs with offline service workers, and by preloading and unloading assets to control memory (Monogatari). tsukiweb adds an interactive flowchart and save previews. The "recently updated" sort is mostly spam: leaked or "community edition" game builds.

### Cited Findings
**Topic landscape (sorted by stars, Nov 2026)** — [Topic by stars](https://github.com/topics/visual-novel?o=desc&s=stars)
- **1,609 repositories.**
- **Translators and reading aids:**
  - LunaTranslator 14.3k (C++, VN translator)
  - MisakaTranslator 5.8k
  - LinguaGacha 2.8k (AI translation)
  - YUKI 1.6k
  - ja-learner 852 (reading aid for learning Japanese)
- **Engines and frameworks:**
  - Ren'Py 7.1k
  - Dialogic 6.2k
  - WebGAL 4.1k (TypeScript, web)
  - Monogatari 896 (TypeScript, web)
  - avg-core 863 (React and Pixi.js, last updated 2020)
- **Library and player tools:**
  - GARbro 3.4k (resource browser)
  - PotatoVN 1.5k (VN library manager)
  - vnite 1.4k (game library with play-time tracking and cloud sync)
- **Ports and fan projects:** tsukiweb-public 883 (web port of Tsukihime).
- **AI:** zenstory-ai/novel-to-game 1.2k, an agent "skill pack for adapting novels into playable games".

**Topic sorted by recently updated** — [Topic by updated](https://github.com/topics/visual-novel?o=desc&s=updated)
- Most of the newest entries have 0–1 stars and describe "unofficial leaked" builds, "community editions" or pre-alpha devlogs of adult VNs. They look like spam or possible malware, so treat them as untrusted.
- **Genuine new tools in that list:**
  - **NarraLeaf/Skills:** skills that let AI agents build VNs in NarraLeaf Studio over MCP
  - **uiwwsw/yavn:** a YAML-based browser VN engine
  - **kako-jun/name-name:** VN authoring with Markdown scripts and a PixiJS player
  - **MeguLit:** Japanese word lookup with furigana and Anki
  - **hamstu/kimochi:** Rust OCR text-hooker overlay

**WebGAL (web, 4.1k stars)**
- A "brand new web Visual Novel engine" that claims nearly all mainstream VN features, custom effects through Pixi.js, write-once run-in-browser, and a no-code graphical editor (WebGAL_Terre). MPL-2.0. — [WebGAL repo](https://github.com/OpenWebGAL/WebGAL)

**Monogatari (web)**
- "Responsive and mobile-ready out of the box." — [Monogatari repo](https://github.com/Monogatari/Monogatari)
- Installable, offline play as a PWA through service workers, which need HTTP serving. — [Monogatari repo](https://github.com/Monogatari/Monogatari)
- Asset preloading *and unloading* for memory control. — [Monogatari repo](https://github.com/Monogatari/Monogatari)
- Save/load with optional screenshots on slots. — [Monogatari repo](https://github.com/Monogatari/Monogatari)
- Desktop packaging through Electron or Electrobun. — [Monogatari repo](https://github.com/Monogatari/Monogatari)

**Pixi'VN (web, PixiJS + Motion + Vite)**
- **Scripts:** ink, TypeScript or JSON. ink "hashtag commands" show images, move characters and ask for input straight from ink. Choices can be one-time only. — [Pixi'VN](https://pixi-vn.com/)
- **Characters:** ready-made Spine 2D and Live2D components. — [Pixi'VN](https://pixi-vn.com/)
- **Distribution:** browser, plus desktop and mobile builds through Tauri, with guides for Steam, itch.io and Reddit. — [Pixi'VN](https://pixi-vn.com/)
- **AI:** the wiki is written for LLMs, it names Claude Code, Codex, Cursor and Copilot, and it points to ComfyUI and VNCCS for making assets. — [Pixi'VN](https://pixi-vn.com/)

**narrat (web, narrative RPG engine)**
- **RPG layer:** dice-roll skill checks against skill levels, levelling up, a quest log with objectives and quests with several endings, inventory, and a HUD for currency and stats. — [narrat.dev](https://narrat.dev/)
- **Screens:** interactive "viewport" screens next to the dialogue. — [narrat.dev](https://narrat.dev/)
- **Presentation and export:** CSS theming, save/load, and web and PC export. The page cites a Steam title made with it. — [narrat.dev](https://narrat.dev/)

**Naninovel (Unity, commercial)**
- **Built in:** a complete UI, save/load, **state rollback**, backlog, localization, auto-voicing, a **CG gallery**, dialogue triggers and "dozens of other systems". The sample script unlocks a CG into the gallery with one line (`@unlock CG/Rooftop`), and camera shake is a script command. — [naninovel.com](https://naninovel.com/)
- **Minimal Mode (v1.21+)** uses Naninovel as a dialogue system inside games of other genres. — [Unity Asset Store reviews](https://assetstore.unity.com/packages/tools/game-toolkits/naninovel-visual-novel-engine-135453/reviews)
- One developer reports that only the CG gallery comes out of the box; other extra screens are built with uGUI. — [Malheur Games devlog](https://malheurgames.itch.io/once-more/devlog/244249/exploring-naninovel)

**tsukiweb (web port of Tsukihime)**
- **Quality-of-life features:** savedata previews, an **interactive flowchart** of the story, several languages, and an **installable PWA** from the title screen. Fully offline play is possible once the game's resources are rebuilt locally. — [tsukiweb-public](https://github.com/requinDr/tsukiweb-public)

**TyranoScript / TyranoBuilder**
- Third-party listings describe export to Windows, Mac, iOS, Android and browser, free commercial use, and embedding in a website. — [AlternativeTo](https://alternativeto.net/software/tyranostudio/about)
- A developer thread reports that Android APK export breaks when Android requirements change. — [itch.io thread](https://itch.io/post/5581833)
- A third-party listing describes TyranoBuilder Next with one-click Android export and AI-assisted translation. — [itch.io](https://idglab.itch.io/tyranobuilder-next)

### Inferences
- **Player features that recur across engines:**
  - backlog / history (Dialogic, Naninovel)
  - rollback (Naninovel)
  - CG gallery unlocked by a script command (Naninovel)
  - skip that respects read state (Dialogic)
  - save thumbnails or previews (Dialogic, Monogatari, tsukiweb)
  - route flowchart (tsukiweb; VoidNovelEngine's graph on the authoring side)
  - glossary or codex hover (Dialogic)
  - quest log, stats HUD and skill checks (narrat)
  - Spine/Live2D animated characters (Pixi'VN)
- **The web mobile recipe is consistent:** responsive layout, installable PWA with a service worker for offline play, preloading plus *unloading* to stay inside phone memory, and Tauri, Electron or Capacitor wrappers for app stores.
- **The size of the translator and reading-aid ecosystem** suggests that built-in translation, furigana and dictionary look-up of on-screen text is something players value, but this is an inference.
- **AI-agent authoring is an emerging trend in 2026:** Pixi'VN docs written for LLMs, NarraLeaf MCP skills, novel-to-game.

### Gaps
- Not found in the sources fetched: achievements, chapter select, relationship meters, "tips" or encyclopedia screens, searchable text logs, and on-screen choice consequences (e.g. a "she will remember that" toast). Ren'Py and others may have them, but they were not checked within this budget.
- Not fetched, out of call budget: Kirikiri/KAG, inkle's own web player (Inky web export), WebGAL docs (backlog, gallery, preloading details), and TyranoScript official docs.
- Not checked: the details of tsukiweb's flowchart (whether locked nodes are hidden and whether you can jump to a scene from it).
- WebGAL and Monogatari release versions were not visible on the fetched README pages.
