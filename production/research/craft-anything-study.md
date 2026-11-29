# Craft Anything (storytold/craft-anything): what it is, and how it could serve the game

Studied 2026-11-29 from the repository itself (README, docs/tools.md, docs/tool-status.md, docs/schemas, the
walkthrough checker's source). Apache-2.0 / MIT, about 45,000 stars, early alpha, updated daily.

## What it does
A pure-Rust "study, build, check" engine with a desktop app, a command line and an MCP server (320 tools):
1. **Study** a target: a website (screenshots at three widths, visible text, measured layout, colours, fonts, opened
   menus and dialogs), a desktop/phone app or a game; in "Deep" mode it also reads code (its own decompiler, Ghidra).
2. **Build**: a coding agent (Claude Code first, the user's own sign-in) makes a new project in the stack asked for.
3. **Check**: compares the build with the original (pages at three widths, a game's self-test, an app's runs) and
   lists what does not match.
4. **Ready**: open or play it, or ask for changes and it refines.
Every answer comes with evidence (confidence, coverage, limits). "Clean room" (default) only uses what a visitor sees.

## The parts that matter for this game
Its rebuilding is for making a copy of something else; this game should not be rebuilt from another game. What is
useful is its **checking** half, pointed at OUR OWN live game:

| Its tool | What it would do for the game | Bug families it answers (audit/bug-register.md) |
|---|---|---|
| `web_walkthrough_record` / `web_walkthrough_check` (scripted steps: goto, click, press, select, fill, wait) | Play the game's main paths as she does (library, a scene, a talk, free play, Draw this, an ending) on every deploy, the same way each time | Screen layers overlapping (12 bugs, 6 came back); timing and reveal order (8); a fix that broke something else (5) |
| `web_page_screenshot_take` + `web_pixels_compare` / `web_snapshots_compare` | Screenshot each screen at phone sideways, phone upright and desktop, and compare with the approved look: any screen that changed unasked is flagged | Overlays covering the picture or words; "the menu looks different" |
| `web_page_states_capture` | Open every menu, dialog and panel and capture each | Settings, the eye button, end cards |
| `web_standin_build` / `web_standin_start` / `web_standin_show` | A stand-in backend: it records what her phone asks our server and answers with recorded replies. Her real sessions could be replayed through the real screens **without paying any AI** | Free play vs talks behaving differently (6); her real lines handled wrongly; testing costs (tonight's tests used the day's Venice pictures) |
| `web_page_watch` | Watch a screen over time | Lines gone before she can read them; waits that never end |
| `app_graphs_compare` / `app_changes_summarize` | Compare two versions of our own app: a plain "what changed" before each deploy | Regressions |

Not for the game: Deep mode on other people's software, rebuilding another game (and the game's own rule: never a
copy of an existing game), its generated pictures (the game has its own pipeline).

## How it would be wired in
1. Install the command line on this computer (from its Releases page, or build it: Rust 1.97 or newer) and run
   `craft-anything-cli doctor`.
2. Connect its MCP server to Claude Code (`craft-anything-cli setup`), so the checks run from here.
3. Write the walkthroughs as files in the project (`app/walkthroughs/*.json`: the library, Coraline 1.4 free play,
   the 1.5 parlour talk, a picture, an ending), with the approved screenshots beside them.
4. Record her real sessions once through the stand-in backend, then replay them for free after every change.
5. Add it to the deploy steps after the tests: walkthroughs pass and no screen changed unasked, or no deploy.

## Honest limits
- Early alpha; the website tools are tested mostly against stand-ins (docs/tool-status.md).
- It runs on this computer, not on her phone, and it needs a browser it controls.
- Much of the same can be built with tools the project already has (the browser pane, Playwright-style scripts); its
  real gains are the stand-in backend (free replays of her sessions) and the ready-made pixel comparisons.
- Installing means downloading and running a large program: the owner's yes first.
