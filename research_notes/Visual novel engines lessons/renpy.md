# Ren'Py: player-facing features and the authoring behind them (as of Nov 2026, docs for 8.6.2)

Doc base: https://www.renpy.org/doc/html/ (current docs are for Ren'Py 8.6.2, the newest version in the changelog: https://www.renpy.org/doc/html/changelog.html). Source repo: https://github.com/renpy/renpy.

## 1. Backlog/history, rollback, skip and auto-forward

### Takeaway
Ren'Py's "never lose a line" loop is built from four things that work together. History stores every shown line with its speaker, styling, voice info and a rollback identifier. Rollback is a full state rewind bound to the scroll wheel, PageUp and the Android back key. Skip has "seen only" and "all" modes plus a "keep skipping after choices" switch. Auto-forward times each line by its length and waits for the voice by default. Fixed rollback lets the player rewind to re-read while keeping a choice locked.

### Cited Findings
**History / backlog**
- History is off until `config.history_length` is set. The engine default is `None`, and the default GUI sets it to 250. — [config](https://www.renpy.org/doc/html/config.html); [history](https://www.renpy.org/doc/html/history.html)
- The list lives in `_history_list` as `HistoryEntry` objects, and `_history` turns recording on and off. — [history](https://www.renpy.org/doc/html/history.html)
- HistoryEntry fields:
  - `kind` is "current", "adv" or "nvl".
  - `who` and `what` hold the speaker name and the line.
  - `who_args`, `what_args`, `window_args` and `show_args` keep the styling the line was shown with.
  - `image_tag` holds the character's image tag.
  - `voice` holds the result of `_get_voice_info()`.
  - `rollback_identifier` can be passed to `RollbackToIdentifier()` to jump back to that line, as long as the line is still in the rollback log. — [history](https://www.renpy.org/doc/html/history.html)
- `config.history_callbacks` lets authors add their own fields to each entry. — [history](https://www.renpy.org/doc/html/history.html)
- The `{done}` text tag hides the rest of a line and keeps it out of history. — [text](https://www.renpy.org/doc/html/text.html)
- `VoiceInfo` has the fields `filename`, `auto_filename`, `tag` and `sustain`. `VoiceReplay()` replays the most recent voice, and `voice_can_replay()` / `voice_replay()` are the function forms. — [voice](https://www.renpy.org/doc/html/voice.html)
- `config.clear_history_on_language_change` was added in 8.4.0. — [changelog](https://www.renpy.org/doc/html/changelog.html)

**Rollback**
- Default keymap:
  - `rollback`: PageUp, `K_AC_BACK` (the Android back key) and `mousedown_4` (wheel up).
  - `rollforward`: PageDown and `mousedown_5` (wheel down). — [keymap](https://www.renpy.org/doc/html/keymap.html)
- `config.hard_rollback_limit` (default 100) is how many steps the player can roll back. Setting it to 0 turns rollback off. — [config](https://www.renpy.org/doc/html/config.html)
- `config.rollback_length` (default 128) is the statement count above which the log may be trimmed. — [config](https://www.renpy.org/doc/html/config.html)
- `config.rollback_enabled` turns rollback off entirely. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- Rollback restores every variable changed after init, plus "revertable" objects reachable from them. Inside Ren'Py script, plain lists, dicts and sets are revertable. Objects from imported Python modules generally are not, so authors use Ren'Py's own `defaultdict`. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- API:
  - `renpy.checkpoint(data=None, *, hard=True)`; a soft checkpoint does not stop rollback.
  - `renpy.rollback(...)`
  - `renpy.block_rollback()`, which stops rollback past the current statement.
  - `renpy.suspend_rollback(flag)`
  - `renpy.in_rollback()`
  - `renpy.roll_forward_info()`
  - `NoRollback` / `SlottedNoRollback`, which keep an object out of rollback. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- **Fixed rollback**: `renpy.fix_rollback()` lets the player roll back but not change past decisions, and `renpy.in_fixed_rollback()` reports when this is happening. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- `config.fix_rollback_without_choice` (default False) decides how menus look during fixed rollback:
  - False: only the earlier choice stays clickable.
  - True: the earlier choice is marked, but nothing is clickable. — [config](https://www.renpy.org/doc/html/config.html); [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- `call screen` works poorly with fixed rollback, so the docs say to block rollback there. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- `renpy.retain_after_load()` keeps data changed since the last checkpoint when the game is loaded. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- A "rollback side" preference (`left` / `right` / `disable`) makes tapping one side of the screen roll back. It has separate values for desktop and mobile, `preferences.desktop_rollback_side` and `preferences.mobile_rollback_side`, both defaulting to "disable". — [preferences](https://www.renpy.org/doc/html/preferences.html); [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)
- NVL games: with `config.nvl_paged_rollback`, rollback moves a whole page at a time. — [nvl_mode](https://www.renpy.org/doc/html/nvl_mode.html)

**Skip**
- Keys: holding Ctrl skips (`skip`), Tab toggles skipping (`toggle_skip`), and `>` fast-skips to the next menu (`fast_skip`). — [keymap](https://www.renpy.org/doc/html/keymap.html)
- `Preference("skip", "seen"|"all"|"toggle")` sets the mode, with `preferences.skip_unseen` defaulting to False, meaning read text only. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- `Preference("after choices", "skip"|"stop")` decides whether skipping continues past a choice, with `preferences.skip_after_choices` defaulting to False. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- `Preference("begin skipping")` and `Skip(fast, confirm)` start skipping. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)
- A `skip_indicator` screen (showing "Skipping") is visible while skipping. — [screen_special](https://www.renpy.org/doc/html/screen_special.html)
- `config.allow_skipping` (default True) can turn skipping off. Fast skip outside developer mode needs `config.fast_skipping`. — [config](https://www.renpy.org/doc/html/config.html)

**Auto-forward (AFM)**
- `Preference("auto-forward time", n)`, where n is seconds per 250 characters and 0 means never. Related preferences:
  - `Preference("auto-forward", enable|disable|toggle)`
  - `"auto-forward after click"`
  - `"wait for voice"` — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)
- Defaults: `preferences.afm_time` = 15, `afm_enable` = False, `afm_after_click` = False, `wait_voice` = True. — [preferences](https://www.renpy.org/doc/html/preferences.html)
- The wait for a line is the AFM time scaled by its length against `config.afm_characters` (250), with `config.afm_bonus` (25) characters added to every line. `config.afm_callback` can veto advancing. By default, AFM waits while a voice is playing unless `preferences.wait_voice` is False. — [config](https://www.renpy.org/doc/html/config.html)
- `toggle_afm` has no default key; the quick menu or preferences provide it. — [keymap](https://www.renpy.org/doc/html/keymap.html)
- The say screen must contain a displayable with id "what", because Ren'Py uses it to time auto-forward and click-to-continue. — [screen_special](https://www.renpy.org/doc/html/screen_special.html)

### Inferences
- History entries carry voice and a rollback ID, so a backlog can play each line's voice again and offer "jump back here". Ren'Py's default GUI does this, but I did not fetch that screen code (see Gaps).
- For a web film game, the parts worth copying are:
  - full-state rewind for the last N beats (about 100);
  - a "skip only what you've seen" mode backed by a persistent seen-set;
  - auto-advance timed by text length and capped by voice length;
  - "fixed rollback", where the player can re-watch a choice point but cannot change the answer.

### Gaps
- I did not fetch the default GUI's `screen history` code (screens.rpy), which holds the per-line voice-replay button. The history page does not show it.
- There is no default keyboard binding for opening History in the keymap table I read. It is reached through the quick menu or game menu.
- I found no doc text on `renpy.random`. I recall that it is rollback-safe, meaning the same random results come back on roll-forward, but this is unverified in these notes.

## 2. Save/load, auto-save and persistent data

### Takeaway
Saves are paged slots, each with a screenshot thumbnail, time and save name. Autosave and quicksave each rotate through 10 slots. Persistent data is a separate store that survives across playthroughs: seen labels, unlocked gallery items, achievements and custom flags. It merges field by field, and `MultiPersistent` can share data between games.

### Cited Findings
- Save and load screens:
  - A top row with Previous, Auto, pages 1–8, Next.
  - A 2×5 grid of 10 slots per page, each using `FileAction(i)`.
  - Each slot shows `FileScreenshot(i)`, `FileTime(i, empty="Empty Slot.")` and `FileSaveName(i)`. — [screen_special](https://www.renpy.org/doc/html/screen_special.html)
- Actions: `FileSave`, `FileLoad`, `FilePage`, `FileAction`, `QuickSave(message, newest)` and `QuickLoad(confirm)`. Functions: `FileTime`, `FileScreenshot`, `FileSaveName` and `FileNewest`. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)
- Autosave config:
  - `config.has_autosave` = True
  - `config.autosave_frequency` = 200, roughly the number of interactions between autosaves
  - `config.autosave_on_choice` = True
  - `config.autosave_on_quit` = True, which also covers returning to the main menu or loading over the game
  - `config.autosave_slots` = 10 and `config.quicksave_slots` = 10 — [config](https://www.renpy.org/doc/html/config.html)
- Thumbnails: `config.thumbnail_width` = 100 and `config.thumbnail_height` = 75; the default GUI overrides both. — [config](https://www.renpy.org/doc/html/config.html)
- What a save contains:
  - the current statement and the return stack;
  - the images and screens on show, including screen variables;
  - the music playing;
  - NVL text;
  - every changed store variable, and anything declared with `default`.
- Saves do not contain `define` values, config or styles. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- Save metadata: `_save_name`, `_renpy_version`, `_version`, `_game_runtime`, `_ctime` and `_screenshot`. Authors can add JSON with `config.save_json_callbacks`. The global `save_name` labels a save. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- Saves are written at the start of a statement. Python pickle is the format, so generators, lambdas, sockets and similar objects cannot be saved. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- When the game crashes, Ren'Py writes traceback saves to `_tracesave-1` … `_tracesave-10` (added in 8.4.0). — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html); [changelog](https://www.renpy.org/doc/html/changelog.html)
- Save functions: `renpy.list_slots`, `newest_slot`, `slot_json`, `slot_screenshot`, `rename_save`, `copy_save`, `unlink_save`, `can_load` and `get_save_data`. — [save_load_rollback](https://www.renpy.org/doc/html/save_load_rollback.html)
- Persistent data:
  - `persistent.x` returns None if the field was never set, and `default persistent.x = ...` sets a starting value.
  - It is written when Ren'Py quits or when `renpy.save_persistent()` is called. — [persistent](https://www.renpy.org/doc/html/persistent.html)
- Merging keeps the newest value for each field. `renpy.register_persistent(field, func)` supplies a custom merge; the docs' example merges a set of seen endings by union. — [persistent](https://www.renpy.org/doc/html/persistent.html)
- `persistent._clear(progress=False)` resets the data; with `progress=True` it also resets the record of seen text and labels. — [persistent](https://www.renpy.org/doc/html/persistent.html)
- `MultiPersistent(name, save_on_quit=False)` shares data between games, for example to unlock a bonus in a sequel. — [persistent](https://www.renpy.org/doc/html/persistent.html)
- Seen tracking: `renpy.seen_label(label)` is true if the label ever ran on this system, and the docs suggest it for unlocking scene galleries. `renpy.mark_label_seen` and `renpy.mark_label_unseen` set it by hand. — [label](https://www.renpy.org/doc/html/label.html)
- Choice items have `chosen`, which is True if the choice was picked in any playthrough. — [screen_special](https://www.renpy.org/doc/html/screen_special.html)

### Inferences
- For the web game, keep two stores:
  - a per-save state snapshot with a thumbnail, time, chapter name and playtime;
  - one durable "profile" store for seen lines and scenes, chosen options, endings, gallery unlocks and achievements, merged by union so two devices never lose progress.
- Ren'Py's habit of autosaving at every choice and on quit is a sensible default.

### Gaps
- I did not find doc text for `renpy.seen_image`, `renpy.seen_audio` or read-text tracking per line (`renpy.is_seen`) in the pages I fetched. These functions exist in Ren'Py's API, but the pages above do not confirm them.
- I found no reliable source for cloud or Steam save sync behaviour.

## 3. Galleries and extras

### Takeaway
Ren'Py ships three ready-made extras systems: a `Gallery` of CG images, a `MusicRoom` and a `Replay` of scenes. All unlock from seen state. Achievements are a separate module stored in persistent data, with a Steam backend. An endings list is not built in; authors make one from persistent flags.

### Cited Findings
- `Gallery`:
  - `Gallery.button(name)` declares a button, `Gallery.image(...)` adds an image, and `Gallery.unlock_image()` adds one that unlocks when seen.
  - Conditions: `Gallery.unlock(*images)` (requires the images to have been seen), `Gallery.condition(expr)` and `Gallery.allprior()`.
  - A button unlocks when all its conditions hold and at least one image is unlocked.
  - Locked buttons use `locked_button`; transitions are `enter_transition`, `intra_transition` and `exit_transition`.
  - Navigation: `Action(name)`, `Next`, `Previous`, `Return` and `ToggleSlideshow` (with `slideshow_delay`). `get_fraction(name)` gives a "seen/total" count. — [rooms](https://www.renpy.org/doc/html/rooms.html)
- `MusicRoom(channel, fadeout, fadein, loop, single_track, shuffle, stop_action)`:
  - `add(filename, always_unlocked=False)`; a track unlocks once the player has heard it in the game.
  - Actions: `Play`, `Next`, `Previous`, `RandomPlay`, `Stop`, `TogglePlay`, `TogglePause`, `ToggleLoop`, `ToggleShuffle` and `ToggleSingleTrack`. — [rooms](https://www.renpy.org/doc/html/rooms.html)
- `Replay(label, scope={}, locked=None)`:
  - It stays locked until the label has been seen.
  - `scope` sets variables for the replay.
  - Saving and loading are off during a replay. The scene ends with `renpy.end_replay()` / `EndReplay(confirm=True)`, and control returns to where the replay started.
  - `_in_replay` tells the script it is in a replay.
  - Related config: `config.replay_scope`, `config.enter_replay_transition` and `config.exit_replay_transition`. — [rooms](https://www.renpy.org/doc/html/rooms.html)
- Achievements:
  - `achievement.register(name, steam=, stat_max=, stat_modulo=)`, `grant`, `has`, `progress(name, complete)`, `get_progress`, `clear`, `clear_all`, `sync()` and the `Sync()` action.
  - Data is stored in the persistent file and synced with Steam when Steam support is installed (`config.steam_appid`). — [achievement](https://www.renpy.org/doc/html/achievement.html)
- `config.automatic_steam_timeline` (8.5.0) adds Steam Timeline events automatically. — [changelog](https://www.renpy.org/doc/html/changelog.html)

### Inferences
- The "Replay" pattern maps directly onto a film game's "Scene select" (replay a scene without touching the save) and onto replaying an ending from the endings list.
- The gallery's "seen/total" counter is a cheap way to drive completionist play.

### Gaps
- There is no built-in endings screen or in-game achievement toast; the achievement page documents only the Steam overlay's position. Authors build these themselves.

## 4. Text display

### Takeaway
Text display is a set of player settings plus inline tags:
- a CPS typewriter setting, where 0 means instant;
- inline text tags for pauses, speed and ruby;
- click-to-continue indicators chosen per pause type;
- ADV (one line in a box) or NVL (a full page);
- side images and speech bubbles;
- font-size, line-spacing, kerning and dyslexia-font preferences, plus text shaders for animated text.

### Cited Findings
- `Preference("text speed", n)` sets characters per second, 0 = instant; `preferences.text_cps` defaults to 0. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- Text tags:
  - Dialogue-only: `{w}` / `{w=n}` (wait), `{p}` (paragraph), `{nw}` (no wait), `{fast}`, `{done}` and `{clear}` (NVL monologue).
  - General: `{a}`, `{alpha}`, `{alt}`, `{noalt}`, `{art}`, `{b}`, `{color}`, `{cps}`, `{feature}`, `{font}`, `{i}`, `{image}`, `{k}`, `{outlinecolor}`, `{plain}`, `{rb}`, `{rt}`, `{s}`, `{shader}`, `{size}`, `{space}`, `{u}`, `{vspace}`, `{horiz}`, `{vert}` and `{#comment}`. — [text](https://www.renpy.org/doc/html/text.html)
- Ruby text: write `{rb}…{/rb}{rt}…{/rt}` or 【漢｜かん】, then style it with `ruby_style` / `altruby_style` and `ruby_line_leading`. — [text](https://www.renpy.org/doc/html/text.html)
- Text shaders: `{shader=name}` applies an effect to part of a line. They arrived in 8.3.0; 8.6.0 added the `u_text_time` uniform and a `jitter` shader with per-glyph options. — [text](https://www.renpy.org/doc/html/text.html); [changelog](https://www.renpy.org/doc/html/changelog.html)
- Click-to-continue is set on `Character`:
  - `ctc` is shown at the end of a line.
  - `ctc_pause` is for `{w}` / `{p}` and `ctc_timedpause` is for timed pauses.
  - `ctc_position` is "nestled", "nestled-close", "fixed" or "screen-variable".
  - The `ctc` screen receives `ctc_kind` ("last", "pause" or "timedpause").
  - NVL has its own page-end indicator, `config.nvl_page_ctc`. — [dialogue](https://www.renpy.org/doc/html/dialogue.html); [screen_special](https://www.renpy.org/doc/html/screen_special.html); [nvl_mode](https://www.renpy.org/doc/html/nvl_mode.html)
- ADV and NVL:
  - ADV shows one line at a time in a window at the bottom; NVL shows many lines on screen.
  - NVL uses `kind=nvl`, `nvl_narrator`, `nvl clear`, `define menu = nvl_menu` or `menu (nvl=True)`, and `config.nvl_list_length`. — [nvl_mode](https://www.renpy.org/doc/html/nvl_mode.html)
- Monologue mode (a triple-quoted block, one line per paragraph), `extend`, `centered` / `vcentered`, and `window show` / `hide` / `auto` are all supported. — [dialogue](https://www.renpy.org/doc/html/dialogue.html)
- Side images come from `Character(image=...)`, and 8.4.0 added `HasSideImage()`. Speech bubbles rely on `retain` to keep bubble screens on screen. — [dialogue](https://www.renpy.org/doc/html/dialogue.html); [changelog](https://www.renpy.org/doc/html/changelog.html)
- Temporary expression attributes (`e @ happy "line"`) change a sprite's expression for one line only. — [dialogue](https://www.renpy.org/doc/html/dialogue.html)
- Reading preferences:
  - `Preference("font size", n)`, `"font line spacing"`, `"font kerning"` (8.4.0), `"font transform"` ("opendyslexic" / "dejavusans" / None) and `"high contrast text"`.
  - `"show empty window"` decides whether the dialogue box stays visible when no one speaks. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [changelog](https://www.renpy.org/doc/html/changelog.html)
- `config.font_size_adjust` (8.6.0) adjusts the size of a given font. — [changelog](https://www.renpy.org/doc/html/changelog.html); [config](https://www.renpy.org/doc/html/config.html)
- Other text features:
  - WOFF2 fonts, Unicode 17 and an updated emoji font (8.5.0).
  - Right-to-left text on by default (8.4.1 / 8.5.0).
  - Arabic shaping (8.3.7).
  - OpenType `font_features` (8.4.0). — [changelog](https://www.renpy.org/doc/html/changelog.html)
- `HideInterface()` and the `hide_windows` key (`h` / middle mouse) hide all the UI so the player can look at the picture. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [keymap](https://www.renpy.org/doc/html/keymap.html)

### Inferences
- Players expect these as player-facing reading settings: text speed (with instant), auto-forward speed, text size, a dyslexia font, high contrast, a "hide UI" key, and a click-to-continue cue that differs between "line done" and "mid-line pause".

### Gaps
- I found no specific "dialogue window opacity" preference in the fetched pages. Ren'Py games usually add it as a custom `Preference`-like bar on a variable, but I did not source that.

## 5. Choices, sprites, transitions, ATL and layered images

### Takeaway
Ren'Py's choice tools are:
- conditional choices, which are hidden or shown greyed;
- the `menu set` pattern, where a picked option disappears;
- a "chosen in any playthrough" flag for marking options already seen.

Timed choices are not built in; they are made in the choice screen. Visual staging uses image tags with attributes for expressions, layered images, transitions and ATL animation.

### Cited Findings
- A menu choice can have an `if` clause. With `config.menu_include_disabled = True` (default False), a choice whose condition is false shows as a disabled button. If every condition is false, the menu is skipped. — [menus](https://www.renpy.org/doc/html/menus.html); [config](https://www.renpy.org/doc/html/config.html)
- A `set` clause hides choices already picked, which suits "ask every question" menus. — [menus](https://www.renpy.org/doc/html/menus.html)
- Menus and choices can take arguments, for example `"Chicago, IL" (200):`, which are passed to the screen. `screen=` swaps the screen for one menu, and `config.menu_arguments_callback` handles the arguments. — [menus](https://www.renpy.org/doc/html/menus.html)
- `screen choice(items)`: each item has `caption`, `action`, `chosen` (picked at least once in any playthrough), `args` and `kwargs`. The usual "greyed seen choice" style comes from styling on `chosen`. — [screen_special](https://www.renpy.org/doc/html/screen_special.html)
- Layered images gained the `when` property and `image:` blocks in 8.4.0. — [changelog](https://www.renpy.org/doc/html/changelog.html)
- 8.4.0 also added automatic oversampling of images and movies and GLTF 3D model loading. — [changelog](https://www.renpy.org/doc/html/changelog.html)
- The `transitions` preference ("all" / "none") lets players turn transitions off; `preferences.transitions` defaults to 2. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- `config.say_attribute_transition` animates expression changes. — [dialogue](https://www.renpy.org/doc/html/dialogue.html)
- Live2D: Cubism 5.3 blend modes, offscreens and pose files (8.6.0), and Live2D on the web (8.5.0). — [changelog](https://www.renpy.org/doc/html/changelog.html)

### Inferences
- A timed choice in Ren'Py is a `timer` inside a custom choice screen. The docs show the pattern only for notify (`timer 3.25 action Hide('notify')`), in [screen_special](https://www.renpy.org/doc/html/screen_special.html), not for choices.

### Gaps
- I did not fetch the ATL, transitions, layered-image or 3D-stage (camera) pages, so there are no exact feature lists for `dissolve`, `camera`, `zorder` or `LayeredImage` here. Each lives on its own docs page under /doc/html/.
- No built-in timed-choice feature was found.

## 6. Voice, self-voicing, accessibility and the preferences screen

### Takeaway
Ren'Py's voice and accessibility features:
- Voice is tied to each line: one statement per line, automatic files from dialogue IDs, a volume and mute per character, replay, a "keep playing past the click" option, and music ducking while someone speaks.
- Accessibility is unusually deep: built-in text-to-speech of everything on screen, a screen-reader mode, clipboard voicing, alt text, auto alt text for images, and a Shift+A accessibility menu with a dyslexia font, size, spacing, kerning, high contrast and mono audio.

### Cited Findings
- Voice statements:
  - `voice "file.ogg"` plays with the next line and stops when the next interaction starts. `voice sustain` keeps it playing through the next interaction.
  - `config.auto_voice = "voice/{id}.ogg"` plays a file automatically when one matches the line's ID.
  - `config.voice_filename_format` shortens voice filenames. — [voice](https://www.renpy.org/doc/html/voice.html)
- Per-character voice controls:
  - `Character(voice_tag=...)` with `SetVoiceMute()` / `ToggleVoiceMute()`.
  - `SetCharacterVolume(voice_tag, volume)`, a fraction of the voice volume that also works as a bar.
  - `PlayCharacterVoice(voice_tag, sample)` plays a sample in the preferences screen.
  - `VoiceReplay()` replays the last voice. — [voice](https://www.renpy.org/doc/html/voice.html)
- Translated voice files live in `game/tl/<lang>/`. The launcher's "Extract Dialogue" writes a `dialogue.tab` of line IDs for voice actors. — [voice](https://www.renpy.org/doc/html/voice.html)
- Voice and audio preferences:
  - `"voice sustain"`, `"wait for voice"`, `"voice after game menu"`
  - `"emphasize audio"`, which ducks other audio during voice
  - `"main/music/sound/voice volume"`, `"mixer <x> volume"`, mutes for each, `"all mute"`
  - `"mono audio"`, `"audio when minimized"`, `"audio when unfocused"` — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- Self-voicing keys:
  - `v` toggles text-to-speech of all text, focused buttons and alt text.
  - Shift+V turns on screen-reader mode (NVDA, JAWS, VoiceOver, Orca), falling back to system speech.
  - Shift+C copies text to the clipboard instead of speaking it.
  - Shift+Alt+V shows what would be spoken.
  - Up/Down move focus, and `?` speaks `extra_alt`. — [self_voicing](https://www.renpy.org/doc/html/self_voicing.html)
- Self-voicing settings and alt text:
  - `preferences.tts_voice` and `preferences.tts_speed` set the voice and speed; `renpy.get_tts_voices()` lists voices; `config.tts_substitutions` fixes pronunciation.
  - Alt text comes from the `alt` style property, `who_alt` / `what_alt` on Character, the `{alt}` and `{noalt}` tags, and the `alt` descriptive narrator.
  - `config.auto_image_alt` speaks image names; `config.auto_screenreader_voicing` starts screen-reader mode when one is detected. — [self_voicing](https://www.renpy.org/doc/html/self_voicing.html)
- Recent accessibility work:
  - 8.6.0 added screen-reader mode through the Prism library, selectable voices and speed, and `config.auto_image_alt`.
  - 8.4.0 redesigned the Shift+A menu and added force mono and font kerning. — [changelog](https://www.renpy.org/doc/html/changelog.html)
- `Preference("self voicing volume drop", n)` lowers other audio while text is read aloud. — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)
- Other preferences:
  - `"display"` (fullscreen, window, scale), `"transitions"`, `"video sprites"`, `"show empty window"`
  - `"automatic move"`, `"system cursor"`, `"gl powersave"`, `"gl framerate"`, `"web cache preload"`
  - `"renderer menu"`, `"accessibility menu"`, `"reset"` and `"joystick"` — [screen_actions](https://www.renpy.org/doc/html/screen_actions.html)

### Inferences
- The most borrowable pieces for a web film game are:
  - a volume per character;
  - auto-advance that waits for the voice;
  - music that ducks under the voice;
  - "replay this line's voice" in the backlog;
  - text-to-speech that reads every button and alt text (the Web Speech API is the browser equivalent).

### Gaps
- I did not verify `config.emphasize_audio_channels` or its default; the page I fetched was cut off before it.

## 7. Mobile and web

### Takeaway
Ren'Py packages one script for Windows, Mac, Linux, Android, iOS and the web. On the web it runs as WebAssembly, labelled "Beta" in the launcher, and downloads images, music and voice progressively. Touch play uses tap, swipe gestures (`config.gestures`), optional tap-a-side rollback, and the Android back key for rollback. Phones and browsers have hard limits on video, threads and networking.

### Cited Findings
- The web build is labelled "Web (Beta)" in the launcher. It targets current Chrome, Edge, Firefox and Safari, including their iOS and Android versions. — [web](https://www.renpy.org/doc/html/web.html)
- Progressive download is controlled by `progressive_download.txt`, with `-` meaning download up front and `+` meaning download on demand.
  - Default: `game/gui/**` images load up front; other images, music and voice load progressively.
  - Images show a pixelated placeholder until they arrive; music and voice stay silent until they arrive. — [web](https://www.renpy.org/doc/html/web.html)
- Web limits:
  - Only `renpy.movie_cutscene()` video, played by the browser's own player; `config.web_video_base` and `config.web_video_prompt` handle hosting and the iOS tap-to-play prompt. Safari falls back from .webm to .mp4.
  - No threads and no networking.
  - Browsers do not cache files over 50 MB.
  - Audio waits for the first click.
  - Images cannot preload in the background, which can cause frame hitches.
  - Safari WebAudio has no OGG, so `config.webaudio_required_types` picks the audio system. — [web](https://www.renpy.org/doc/html/web.html)
- The `"web cache preload"` preference exists (`preferences.web_cache_preload` = False). 8.4.0 added `config.web_unload_music`, and 8.5.0 added Live2D on the web. — [preferences](https://www.renpy.org/doc/html/preferences.html); [changelog](https://www.renpy.org/doc/html/changelog.html)
- Gestures:
  - Recognition is on only when "touch" is in `config.variants`.
  - Swipes are read in 8 compass directions and chained with `_`, for example "s_e".
  - `config.gestures` maps gesture strings to events; the docs' example is `"n_s_w_e_w_e": "progress_screen"`. `config.dispatch_gesture` and `renpy.cancel_gesture()` customise handling. — [gesture](https://www.renpy.org/doc/html/gesture.html)
- `K_AC_BACK` (the Android back key) is bound to rollback, and `"rollback side"` has a mobile setting. — [keymap](https://www.renpy.org/doc/html/keymap.html); [preferences](https://www.renpy.org/doc/html/preferences.html)
- Prediction: `config.predict_statements` (default 32) is how many upcoming statements are scanned to preload images, and `config.image_cache_size_mb` defaults to 300. — [config](https://www.renpy.org/doc/html/config.html)
- 8.6.0 platform changes:
  - Moved to SDL3; mobile and web now need OpenGL ES 3.0.
  - Optimised prediction and texture uploads.
  - `renpy.get_user_age()` on Android and iOS 26+, and consumable in-app purchases on Android.
- 8.6.1 fixed Android 16 back-gesture behaviour and background saving on Android. — [changelog](https://www.renpy.org/doc/html/changelog.html)

### Inferences
- The idea worth borrowing for a web interactive film is Ren'Py's look-ahead prediction: it scans the next 32 statements and preloads what they need. Applied to the next scene's clips and stills, it hides network latency.

### Gaps
- I did not fetch android.html or ios.html, so there are no exact notes on APK/AAB packaging, iOS Xcode steps or phone performance figures.
- The default gesture map beyond the docs' example is not given in the docs.

## 8. Authoring, and recent additions (2024–2026)

### Takeaway
Ren'Py's authoring tools are:
- a plain-text script language (`label`, `menu`, `show`, `scene`, `with`, `voice`, Python blocks);
- launcher Lint;
- Shift+R live reload with autoreload;
- a D-key Interactive Director that edits scene, show, hide, with, play and voice lines in place;
- a console, style inspector and warp-to-line;
- a translation framework built on per-line identifiers and string extraction;
- an automated testing framework (new in 8.5).

### Cited Findings
- Developer keys (all need `config.developer`):
  - Shift+R saves, reloads the script and game, then turns on autoreload on file change.
  - Shift+D opens the developer menu.
  - Shift+O opens the console (or when `config.console` is set), which can jump, save and watch values.
  - Shift+I lists the displayables and styles under the mouse.
  - Shift+E opens the editor at the current line.
  - `>` fast-skips.
  - `--warp file:line` starts the game at a line by replaying the statements before it.
- Lint is a launcher tool that finds errors and inefficiencies. — [developer_tools](https://www.renpy.org/doc/html/developer_tools.html)
- Interactive Director:
  - Press `d` (keymap `director`). The first use in a session reloads the game.
  - It adds and edits `scene`, `show`, `hide`, `with`, `play`, `queue`, `stop` and `voice` statements with a live preview, but does not replace a text editor.
  - Transitions must be listed in `director.transitions`. Other config: `director.tag_blacklist`, `director.audio_channels`, `director.button`. — [director](https://www.renpy.org/doc/html/director.html); [keymap](https://www.renpy.org/doc/html/keymap.html)
- Translation:
  - Each line block gets an ID such as `start_636ae3f5`, or a manual `id`.
  - "Generate Translations" writes `translate <lang> <id>:` blocks into `game/tl/<lang>/`.
  - `_()` and `__()` mark strings; menu text is collected automatically; `translate <lang> strings:` blocks hold old/new pairs.
  - The launcher can "Extract" and "Merge" string translations.
  - `translate <lang> style` and `translate <lang> python` blocks change fonts and styles per language.
  - The `Language()` action and `renpy.change_language()` switch language at runtime; files in tl/ override assets, including voice. — [translation](https://www.renpy.org/doc/html/translation.html)
- Recent releases (no dates are printed in the changelog):
  - **8.3.0 / 7.8.0**: audio filters, text shaders, Visual Studio Code support, and changes to Steam and Android.
  - **8.4.0**:
    - Python 3.12 and Windows 10 minimum.
    - Smaller script memory use and faster persistent data.
    - `game/libs` and `game/mods` folders.
    - Layered-image `when` and `image:` blocks.
    - Automatic oversampling.
    - Redesigned Shift+A menu, mono audio and kerning.
    - OpenType features and `reading_order`.
    - Traceback saves and `HasSideImage()`.
  - **8.5.0**:
    - Automated testing framework.
    - Local labels.
    - `renpy.pygame` replaces pygame_sdl2.
    - Live2D on the web.
    - Steamworks 1.62 and automatic Steam Timeline.
    - WOFF2, Unicode 17 and new emoji.
    - RTL on by default.
  - **8.5.1**: `config.safe_text`. **8.5.3**: Live2D 5.3 and better parse errors. **8.5.4**: loops in automated tests.
  - **8.6.0**:
    - SDL3 renderer.
    - Screen-reader mode through Prism.
    - GLSL ES 3.00 shaders and `RawTexture`.
    - `config.font_size_adjust`.
    - `renpy.music.seek()` and a Movie `loop` option.
    - A Windows IME candidate list.
    - Clipboard image and text functions.
    - Warp to a line.
    - `CallInNewContext()`.
    - Wavedash web upload.
  - **8.6.1 / 8.6.2**: fixes, including Android HTTPS certificates, Live2D and blur. — [changelog](https://www.renpy.org/doc/html/changelog.html)

### Inferences
- What makes Ren'Py the reference standard is less any single feature than the fact that every one of these comes free and on by default, and players now expect them in any VN. The full set is history with voice, wheel rollback, skip-read with after-choices, auto-forward waiting for voice, screenshot save slots, autosave on choice, galleries that unlock, a dyslexia font and TTS, and the same game on web and phone.
- A web interactive film that leaves out rollback, history and skip-seen will feel broken to VN players. This is an inference from the defaults above; I did not survey players.

### Gaps
- I did not research community discussion of what players expect, for lack of tool budget, so no player-survey data is cited.
- The GitHub README was not fetched.
- Release dates for 8.4–8.6 are not printed on the changelog page; the GitHub releases page would give them.
