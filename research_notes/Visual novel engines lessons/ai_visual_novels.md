# AI-driven visual novel projects on GitHub (state as of Nov 2026)

Research date: 2026-11-25. Star counts and facts come from the GitHub pages as fetched on that date. Last-commit dates were not visible in the fetched pages, so "how fresh" is judged only from the 2026 footers and the model names they use.

Overall picture: there is no large, mature open-source "AI visual novel engine" on GitHub. The topic tag `ai-visual-novel` has **zero** public repositories ([GitHub topic](https://github.com/topics/ai-visual-novel)). None of the 20 most-starred repos under `visual-novel` (out of 1,609) generate VN content with AI. The AI-tagged ones are translators, plus zenstory-ai/novel-to-game ([GitHub topic, sorted by stars](https://github.com/topics/visual-novel?o=desc&s=stars)). The serious work splits three ways: asset tools (VNCCS, 1.8k stars), offline LLM pipelines (AI4VisualNovel, novel-to-game), and small real-time hobby or student games (0-star repos, a Show HN alpha, a note.com write-up). Research papers (Unbounded, Multiverse of Greatness) supply the hard numbers on latency and branching.

## 1. Notable repos: what each does, stack, models, player flow, consistency, state, latency, safety

### Takeaway
Two patterns show up. Offline pipelines generate the whole branching game ahead of time (AI4VisualNovel, Multiverse of Greatness, novel-to-game, voice-visual-novel). Live games call the LLM each turn and let it emit structured tags (emotion, pose, outfit, music, portrait swap) that the app turns into pre-made or generated media (Dynamic Visual Novel, the tsuru_mitsu demo, the Show HN RPG, SillyTavern). Character consistency nearly always comes from a LoRA or reference images plus app-owned prompt fragments the LLM cannot remove. Latency hiding beyond "pre-generate" and "prepare in the background" is rarely documented.

### Cited Findings

**AntttPe/dynamic-visual-novel** (student course project, 0 stars, 72 commits, no LICENSE file)
- It is a course project for "Eksploracja modeli i metod AI" (exploring AI models and methods), written in Polish. AI models write the plot, dialogue and images during play, and there are no fixed choices: the player types free-form actions and a narrator says what happens next — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)
- Player flow: pick a ready-made world or type a custom premise, with optional hints and an optional turn limit. Each session ends on a Win or Loss screen and can be exported as an illustrated "comic" PDF. Saves can be replayed in a history mode or resumed, and are stored locally in `data/` — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)
- Stack: Python (uv/pyproject), Docker Compose and pytest. The text model is any of OpenAI, Anthropic, Gemini or OpenRouter (chosen by a provider-prefixed model name), local Ollama, or a university model. Images come from an institute GPU server or an image API, and a `bench/images/` folder suggests image models were benchmarked. A "Lektor" text-to-speech option reads the narration and character lines with a male or female voice, and the README says it sounds best in Edge — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)
- State: a debug panel shows the "world state", and a "technical data" view shows the raw JSON for each turn — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)
- Latency hiding: an admin assigns each player account a scenario, text model and image model. The player's game is then built in the background, so after logging in "the player doesn't wait for world building" — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)
- The README does not cover character consistency, safety or cost — [GitHub](https://github.com/AntttPe/dynamic-visual-novel)

**aegisfleet/voice-visual-novel** (0 stars, 321 commits, MIT; well-engineered hobby work)
- Three fully voiced browser cyber-mystery VNs: PROJECT EVE (questioning an android suspect against a time limit, with a true-ending novel), BOX WORM and POME. The writing is Japanese, with Japanese and English voice and text — [GitHub](https://github.com/aegisfleet/voice-visual-novel); playable at [GitHub Pages portal](https://aegisfleet.github.io/voice-visual-novel/)
- Stack: static HTML5/CSS/JS with the Web Audio API and no server; Rive and WebGL are named in the development guide — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- Voice: Google `gemini-3.8-flash-tts` through Vertex AI, with Japanese and English tracks for every scene that the player switches from the HUD. Acting direction goes into a separate `SpeechMetadata`/style field so the model does not read it aloud. Output is 24 kHz WAV converted to 128 kbps MP3 with ffmpeg — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- Music: `lyria-3-clip-preview` through Vertex AI. `scripts/process_fade_bgm.py` adds a fade-out and a short silent tail so loops do not clash. Scenes crossfade, and voice and SFX sit over music at about 15% volume — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- Lip sync without a lip-sync model: one standing portrait is split procedurally into eyes, brows and mouth, and blinks and mouth movement are synced to the voice and dialogue — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- Branching: scenes link with `jump`, `choices` and `present` (show evidence) commands. An integrity test checks that every link resolves, and the design docs require reversibility so the player cannot get stuck. A "scenario consistency framework" uses "why-why" analysis to remove contradictions and convenient coincidences — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- Testing: static tests check scene links, assets and matching Japanese/English text. A Playwright E2E suite checks autoplay restrictions, dialogue auto-advance and audio stopping when the tab is hidden, including on iOS WebKit and the LINE in-app browser — [GitHub](https://github.com/aegisfleet/voice-visual-novel)
- No model is called during play: all audio is generated in advance by batch scripts and shipped as static MP3s. The repo does not say this outright; it follows from the pipeline it describes — [GitHub](https://github.com/aegisfleet/voice-visual-novel)

**ttsmallHot/AI4VisualNovel** (101 stars, 24 commits, Apache-2.0; research-style)
- A multi-agent "studio" of Producer, Writer, Actor and Artist agents that turns a requirement into a multi-branch VN. The Actor agent writes dialogue and also audits visuals, so assets follow the character settings "rather than generic descriptions" — [GitHub](https://github.com/ttsmallHot/AI4VisualNovel)
- Story structure is a topologically sorted DAG for "causally consistent" non-linear stories. The stages are design (an outline, then a story graph), script and render, and the output is `data/story_graph.json` — [GitHub](https://github.com/ttsmallHot/AI4VisualNovel)
- Each character in `input.yaml` has appearance, personality, background and a `neutral_image_path` reference image — [GitHub](https://github.com/ttsmallHot/AI4VisualNovel)
- Output: a built-in Pygame player, Ren'Py export (`--mode export-renpy` writes `script.rpy` and assets) and PyInstaller builds. No models are named, there is no voice, and the paper is "coming soon" — [GitHub](https://github.com/ttsmallHot/AI4VisualNovel)

**zenstory-ai/novel-to-game** (1.2k stars, 183 commits, MIT)
- Five agent skills for Claude Code, Codex or Kimi Code that adapt a novel into a playable game. The stages are: analyze (a `SOURCE_BIBLE.md` with chapter citations, with invented material labelled as new), design (`CONCEPT.md`, `GAME_DESIGN.md`, `ART_DIRECTION.md`), build (a graybox first, then the full build) and QA — [GitHub](https://github.com/zenstory-ai/novel-to-game)
- QA plays the game as a new player in a separate session, without the source code, then checks it against the design, writing `qa/playtest-report.md` and `qa/verification.json` — [GitHub](https://github.com/zenstory-ai/novel-to-game)
- Its Jin Ping Mei example has five routes plus a no-route ending, for 16 endings in total. Endings depend on rules plus a hidden affection threshold, and the affection number is never shown to the player — [GitHub](https://github.com/zenstory-ai/novel-to-game)
- Image, video and voice generation is off by default and the agent asks before using it. If the target engine's tools are missing, the agent asks before using a substitute test setup and records the untested parts as limitations instead of silently falling back. `_progress.md` lets an interrupted run resume — [GitHub](https://github.com/zenstory-ai/novel-to-game)
- It has no visual character-consistency mechanism; characters exist only in the documents — [GitHub](https://github.com/zenstory-ai/novel-to-game)

**abhiram1809/VN_Game_Generator** (tiny hobby project)
- A pygame app that turns plain text into a VN, with Llama 2 13B for text and SDXL for images, each hosted on a separate Colab notebook behind ngrok. This comes from a search-result summary; I did not fetch the repo — [GitHub](https://github.com/abhiram1809/VN_Game_Generator)

**tsuru_mitsu local AI VN demo** (a note.com write-up, not a repo; personal, about 8 days of work)
- Stack: LM Studio (an OpenAI-compatible server), Stable Diffusion WebUI/Forge with `--api`, LayerDiffuse for transparent sprites, and irodori-tts for voice. Logs go to MongoDB, with in-memory storage as the fallback — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- Consistency: a LoRA trained with OneTrainer on about 35 images, plus up to 10 costume presets (5 used: suit, lab coat, casual, skirt, Gothic Lolita) — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- The LLM returns emotion tags (joy, angry, sad, surprise, neutral, shy, love) and up to 4 English pose tags. **The app, not the LLM, builds the final image prompt**, inserting fixed quality and character tags so a bad LLM output cannot remove them — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- Cost and latency throttle: background CG is generated only on a location change, a turn-count trigger or an event flag, with at least 5 turns between generations — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- State: affection in four stages (COLD, NORMAL, LIKE, DESTINY), driven by an `aff_delta` value the LLM returns. DESTINY unlocks its own system prompt, image prompts and LoRA. There are 5 save slots, and summarizing long histories is described as a direction rather than a finished feature — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- Problems: the LLM sometimes returns JSON the parser cannot read, the browser resets when prompts grow too large, and character setup is tedious. A debug tab showing the LLM and image prompts, with an affection slider, was key to finding faults. The author's main lesson: separating what the LLM decides (dialogue, emotion, pose, outfit, events) from what the app renders made the character feel like a VN character rather than a chat partner — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)

**Show HN: voiced, image-based D&D-style AI RPG** (a free solo alpha; not open source as far as the post shows)
- Stack: a Godot 4.5 client, a FastAPI backend and WebSocket streaming. Flux 2 Klein 4B on Replicate makes stills on the fly, Inworld TTS voices characters in real time, and the LLMs are Gemini 3.1 Flash Lite and Claude Haiku 4.5. The world, characters and lore are hand-written, and the AI runs the game inside them — [HN](https://hn.svelte.dev/item/47275483)
- The AI emits structured commands: change music, move NPCs, handle items, swap portraits by emotion and trigger cutscenes. Separate agents keep a quest journal and write save summaries — [HN](https://hn.svelte.dev/item/47275483)
- Cost: images are cached on Cloudflare R2 (the free tier was enough for a few dozen users) and saved to the client. The developer pays for inference until a $100 budget runs out — [HN](https://hn.svelte.dev/item/47275483)

**SillyTavern Character Expressions / VN mode** (a mature chat front-end, included for its sprite-swap design)
- In VN mode, expression sprites appear at the centre of the screen — [SillyTavern docs](https://docs.sillytavern.app/usage/user-settings/visual-novel/)
- Emotion classification has four options. Local uses `Cohee/distilbert-base-uncased-go-emotions-onnx` (28 GoEmotions labels, about a 100 MB one-time download, or a 6-label variant). Main-API LLM classification can use "limited" or "full" context and works with custom labels. The other two are WebLLM and the deprecated Extras server — [SillyTavern docs](https://docs.sillytavern.app/extensions/expression-images/)
- Fallbacks: a chosen fallback expression, "[No Fallback]" (show nothing) or default emojis. When streaming, expressions change per message or at intervals. Several images per emotion (`joy.png`, `joy-1.png`) are picked at random, with an optional "re-roll if same sprite" setting. `/costume` switches to an outfit subfolder — [SillyTavern docs](https://docs.sillytavern.app/extensions/expression-images/)
- Live2D and VRM avatars map each classified emotion to an expression or motion — [SillyTavern Live2D docs](https://docs.sillytavern.app/extensions/live2d/)

**Research reference points**
- **Unbounded** (Google/UNC, ICLR 2025): Gemma-2B distilled from GPT-4o on 5,000 synthetic sessions runs the game. Images come from SDXL with an LCM LoRA, so each new scene takes about 1 second. A 7B model took about 5 s per reply, which is why they distilled to 2B — [arXiv](https://arxiv.org/html/2410.18975v2)
- Unbounded's character consistency: a DreamBooth LoRA (rank 16, about 500 steps, about 30 minutes on one A100) merged with the LCM LoRA. Its **regional IP-Adapter** conditions on the environment image and the character image separately, with a dynamic mask built from cross-attention (keeping the top 60%) that routes each to its own region. The adapter is dropped from down-sample blocks — [arXiv](https://arxiv.org/html/2410.18975v2)
- Ablation: environment CLIP-I is 0.123 without the IP-Adapter, 0.414 with it, and 0.563 with the regional version plus block drop. Against StoryDiffusion, character CLIP-I is 0.676 vs 0.629. Unbounded's state is meters (hunger, energy, fun, hygiene) plus the dialogue history. No code release is stated — [arXiv](https://arxiv.org/html/2410.18975v2)
- **Multiverse of Greatness** (arXiv 2411.14672): Claude 3 Opus generates story chunks from a breadth-first queue of open chunks, with prompts per chunk type (branch, chapter end, game end). Each chunk carries its own branch's history and an LLM-written summary. When history passes 80% of the token limit it is cut to about 60%, keeping the initial story data and the recent messages — [arXiv](https://arxiv.org/html/2411.14672)
- Multiverse images: DALL-E 3 profile and scene images with BriaRMBG-1.4 background removal. The LLM may only use characters and scenes generated in advance, and a default image is shown if it names one that does not exist. Reported artifacts: failed background removal, malformed shapes and solid-colour borders — [arXiv](https://arxiv.org/html/2411.14672)
- Multiverse code: [story-branching-algorithms](https://github.com/multiverse-of-greatness/story-branching-algorithms), [multiverse-ui](https://github.com/multiverse-of-greatness/multiverse-ui) — [arXiv](https://arxiv.org/html/2411.14672)

### Inferences
- Safety and content handling is almost entirely undocumented across these projects. The only content-related items are secrets kept in `.env` (dynamic-visual-novel, voice-visual-novel) and novel-to-game asking before using media generation. None publishes a moderation layer.
- The projects that feel most like a VN (tsuru_mitsu, Show HN, SillyTavern) all use the same contract: the LLM outputs a small fixed vocabulary (emotion, pose, outfit, portrait, music, cutscene), and the app owns the media. This matches the project's existing "live pictures plans the shot first" approach.
- Fully offline generation (voice-visual-novel) is the only approach with zero play-time latency. Every live project throttles image generation or caches it.

### Gaps
- None of the fetched pages gave measured end-to-end latency for live VN turns, except Unbounded's figure of about 1 s per scene image.
- I found no per-session cost figures for any project; the Show HN game gives only a $100 total budget.
- I did not fetch VN_Game_Generator, the jymnils2 VNCCS fork, or the Multiverse UI repos directly.
- Searches found no open-source project doing real-time AI lip sync (audio-driven video or viseme models) in a VN. Only procedural portrait-part animation (voice-visual-novel) and Live2D/VRM emotion mapping (SillyTavern) turned up.

## 2. ComfyUI_VNCCS: how it makes consistent sprite sets, and would it help a game with approved reference sheets?

### Takeaway
VNCCS (about 1.8k stars, MIT, active in 2026) builds one canonical character, then derives outfits, poses and emotions from it, and the emotion step edits only the face. It has a Cloner that starts from an existing image, so an approved reference sheet can be its starting point. Its design lessons transfer well: a fixed base sprite, edit-only expression passes, a denoise dial trading identity against expression strength, and chroma-key with segmentation recovery. Its anime-model focus (Illustrious/Anima) and ComfyUI dependency make it a poor direct fit for photoreal faces of real people.

### Cited Findings
- Purpose, in the README's words: "making a unique character that looks the same in every image is much harder than generating a single picture" — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- The pipeline has these steps — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS):
  - Character Creator V2 builds the character from descriptions, presets or a wizard. Race presets add anatomy text, and styles come from a library with previews.
  - Character Cloner builds the character from an existing image. The README warns "the model will invent everything that is not visible in the picture!" and recommends full-body, good-quality input.
  - Clothes Designer defines outfits as fields (top, bottom, shoes, head, face). A wizard fills them from text, and a "CLONE CLOTHES" tab copies an outfit from an image. The `Naked` and `Original` sets are protected.
  - Pose Studio chooses poses and their count, can import a pose from a picture, and sets height, body type and age to match the character. It needs the separate VNCCS-Utils package.
  - The Character Generator renders the posed sprites, with an optional upscaler.
  - BG Remove uses chroma-key presets (Balanced is the recommended default). SAM3 Details Recovery restores eye and clothing colours close to the key colour.
  - Emotion Studio and the Emotions Generator produce each costume × emotion, including custom emotions.
  - Output goes to `ComfyUI\output\VNCCS\Characters\`.
- Models: Illustrious ("old" but makes "excellent characters", with many LoRAs) and Anima (newer, heavier, fewer LoRAs, "still too young, so it can be unstable"). Qwen Image 2.1 can produce transparent backgrounds, has a Turbo option, and **edits the face during emotion generation while keeping the rest of the sprite**. Flux Klein9b does clothing and pose work in "just 4 steps", and the README says the MiniMax H3 video model can help with poses and clothes — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- The identity-versus-expression trade-off is explicit: Face Detailer Denoise sets emotion strength, and "the higher the denoise, the more the original image changes." Higher values give stronger emotions but risk changing identity — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- Costume and style edits use revision checks: a stale edit returns HTTP 409 and an edit without a revision returns 428 — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- Planned but not built: animations, 3D environments and CG images made inside them, character voice and music — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- The README does not describe LoRA training or dataset building; it mentions LoRAs only as add-ons for Illustrious and Anima — [GitHub](https://github.com/AHEKOT/ComfyUI_VNCCS)
- Issue themes (81 issues in total; from the titles shown):
  - Open #149, "Outfits are generated with different model than the character", has 9 comments and is the clearest consistency complaint.
  - Requests to import proportions or pose only (#148), multi-character poses (#147), ControlNet poses (#88) and pose-from-image (#117).
  - Many install and tensor-shape crashes (#79, #84, #90, #93, #95, #98).
  - A closed stored-XSS security report on the Emotions Generator node (#133).
  - [GitHub issues](https://github.com/AHEKOT/ComfyUI_VNCCS/issues?q=is%3Aissue)
- A fork, jymnils2/Visual-Novel-Creator, describes the same suite and mentions animated sprites — [GitHub](https://github.com/jymnils2/Visual-Novel-Creator)

### Inferences
- For a game whose characters already have approved sheets, the Cloner-to-Emotion route is the one that matters: it starts from the approved image and runs only the face-edit expression pass (Qwen Image edit mode), keeping body, outfit and hair pixel-stable. That is a narrower edit than regenerating whole stills, which should mean fewer identity failures.
- Running every expression and outfit from one locked base sprite, then auditing the results against the sheet, would fit the project's likeness-audit rule (face score ≥ 0.40). The denoise dial is effectively the same trade-off the audit enforces.
- Weak points for this project: the models are anime-focused, it needs a local GPU and ComfyUI, it does not do photoreal real-person faces, it works at sprite level (not cinematic stills or video), and setup is fragile (the issue tracker). It is better treated as a source of design patterns than as a dependency.

### Gaps
- No fetched source shows VNCCS identity-similarity numbers or VRAM requirements.
- The repo's own last-commit date was not visible; "2026" comes from the page footer and the 2026-era model names.

## 3. D4eee/Visual-Novel-Editor: branching story graph, layered scenes, timeline animation

### Takeaway
It is a feature-rich desktop and web VN authoring tool (Electron + React, MIT, v1.2.0). It has a chapter/scene graph with weighted-random branches, After Effects-style timelines, Spine/skeleton characters, and a Claude/OpenAI chat assistant that drives the editor through 24 MCP-style tools. It is a tiny project (2 stars, 24 commits, one owner), so its value is as a feature reference, not a dependency.

### Cited Findings
- Tagline: "Build branching stories. Compose each scene. Bring your world to life." It runs on macOS, Windows and Linux, in English and Simplified Chinese — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- Stack: Electron shells for the editor and exported games, a React editor, a browser web editor on Node 20+, and one shared runtime for preview and exported games. It also has a module SDK and extensions, and is probably TypeScript (it has a `tsconfig.json`) — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- Story graph — [GitHub](https://github.com/D4eee/Visual-Novel-Editor):
  - Chapters of scenes, with a separate output for each choice.
  - Conditions, events, weighted random branches, waits, jumps and endings.
  - A view of one chapter or the whole story.
  - Import of a plain-text script that creates scenes, dialogue and choices at once.
  - Validation of broken routes and missing assets before export.
- Layered scenes: backgrounds, portraits, images, text and wrapping text boxes, dialogue, shapes, buttons, hotspots, audio and video. Scenes also have a Script text view, groups and reusable compositions. Characters can be a skeleton of image parts with motions and expressions, or imported from Spine — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- Timeline: layer bars with in and out points, and stopwatch properties with a bezier graph editor. It also has markers, a work area, parent links and motion paths. Expressions include follow, wiggle and loop. Precomps, audio waveforms, entrance/emphasis/exit presets, node-graph procedural effects and custom GLSL shaders are supported — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- Visual scripting uses Scratch-style blocks (triggers, actions, values, conditions) with a Test mode that traces execution — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- AI: a chat panel for Claude or any OpenAI-compatible model, using your own key. It has 24 MCP-style editor tools, can look at the canvas, makes every reply undoable and offers a read-only mode. Image drafting goes through OpenAI-format, Stability or Replicate services — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)
- Player features in exported games — [GitHub](https://github.com/D4eee/Visual-Novel-Editor):
  - Save/load and quick save.
  - A log with voice replay.
  - Auto mode, and skip that stops at unread text.
  - Several languages per project, with AI batch translation, CSV round trips and in-game language switching.
  - HUD and inventory elements, tracked variables, and choices unlocked by items.
- Size: 2 stars, 0 forks, 24 commits, MIT licence, one visible owner — [GitHub](https://github.com/D4eee/Visual-Novel-Editor)

### Inferences
- Useful ideas for a web VN: weighted-random branch nodes (variety without the LLM), export-time validation of broken routes and missing assets (the same goal as check-story), skip that stops at unread text, a log with voice replay, and an assistant whose every edit can be undone.
- The 24-tool assistant shows a pattern for safe LLM authoring: the model edits through typed editor tools instead of writing raw files.

### Gaps
- Whether the author is a student is not stated. There are no screenshots of the graph UI, and no data on users or adoption.

## 4. What players liked or complained about

### Takeaway
Player evidence is thin; most of these repos have 0-2 stars and no issues from players. The recurring complaints about AI story games are forgetting, things changing mid-scene, ignoring the player's choices, PG-only limits, and API outages or cost. On the developer side, the pain points are malformed JSON from the LLM, prompt growth, and setup burden.

### Cited Findings
- Comments on AI story games on itch.io (the game is not named in the snippets, so they cannot be pinned on Endless Visual Novel):
  - "the AI seems to forget almost everything that the player doesn't actively interact with" — [itch.io search results](https://itch.io/post/8681991)
  - details change between sentences, for example a creature turning from a creeping mass into a tree
  - the AI "only barely listening to whatever choices I pick"
  - the AI forcing itself to be rated PG
  - needing much fiddling to stop the AI referring to the player in the first person
  - a developer admitting "the consistency is something i still struggle with"
  - [itch.io](https://itch.io/post/8681991)
- The Show HN RPG's main reported problem was Google models often returning "503: model unavailable due to high usage". A commenter warned image costs "add up fast" and suggested pre-computing images locally (Z-Image Turbo or Klein on a daily cron job) as a fallback for when credits run out or the API is slow — [HN](https://hn.svelte.dev/item/47275483)
- The tsuru_mitsu demo's problems: JSON parse failures, browser resets from oversized prompts and tedious setup. A debug tab with the prompts and an affection slider made faults findable — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- In Multiverse of Greatness, the baseline generator produced disconnected scene changes, characters appearing without introduction, speaker and scene mismatches, and choice screens with only one option. The improved method was smoother but had "fairly standard" stories and similar synopses. There was no human player study — [arXiv](https://arxiv.org/html/2411.14672)
- VNCCS users' visible complaints are about setup crashes and outfits generated with a different model than the character (#149) — [GitHub issues](https://github.com/AHEKOT/ComfyUI_VNCCS/issues?q=is%3Aissue)

### Inferences
- The complaints line up with rules this project already has: one-button scenes (choices-and-replies), forgetting (the stretch record in understand.ts), "her acts always happen" and "her world" (choices being ignored), and the gateway outage and balance notes (503s and cost). This confirms they target real, common failures.

### Gaps
- I found no reviews that name Endless Visual Novel or the other commercial AI VNs; the G2 and SourceForge listings had no user reviews.
- None of the GitHub repos had player-facing feedback threads.

## 5. Clever ideas worth borrowing (with links)

### Takeaway
The best ideas to borrow are:
- an app-owned prompt frame the LLM cannot override
- a separate field for acting direction in TTS
- face-only edit passes for expressions on a locked base image
- regional reference conditioning (character and place separately)
- per-branch context with a summary and an 80→60% trim rule
- throttled, event-triggered image generation
- blind new-player QA in a separate session
- offline pre-rendered fallbacks for when the API fails

### Cited Findings
- **App-owned prompt assembly**: the LLM returns only tags, and the app inserts fixed character and quality tags so a bad output cannot drop them — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- **TTS direction field**: acting notes go in a `SpeechMetadata` style field so they are never spoken. Speech is generated in advance and compressed to 128 kbps MP3 for mobile and in-app browsers — [aegisfleet/voice-visual-novel](https://github.com/aegisfleet/voice-visual-novel)
- **Music loop tail**: music gets a fade-out plus a short silent tail to avoid clashing loops, with voice over music at about 15% — [aegisfleet/voice-visual-novel](https://github.com/aegisfleet/voice-visual-novel)
- **Procedural lip sync**: a portrait split into eyes, brows and mouth, animated to the voice. It is cheap and needs no model — [aegisfleet/voice-visual-novel](https://github.com/aegisfleet/voice-visual-novel)
- **Autoplay and hidden-tab tests**: Playwright on iOS WebKit and the LINE in-app browser — [aegisfleet/voice-visual-novel](https://github.com/aegisfleet/voice-visual-novel)
- **Face-only expression edits and a denoise dial**: keep the sprite and change only the face. Higher denoise gives stronger emotion but risks identity — [ComfyUI_VNCCS](https://github.com/AHEKOT/ComfyUI_VNCCS)
- **Chroma key plus segmentation recovery** for cut-outs — [ComfyUI_VNCCS](https://github.com/AHEKOT/ComfyUI_VNCCS)
- **Regional IP-Adapter**: separate character and environment references routed by an attention mask. Environment consistency rose from 0.414 to 0.563 CLIP-I over a plain IP-Adapter — [Unbounded](https://arxiv.org/html/2410.18975v2)
- **Distilling a small model for turn logic** to get about 1 s turns. A 7B model took about 5 s — [Unbounded](https://arxiv.org/html/2410.18975v2)
- **Per-branch context**: each branch keeps its own history and summary, and is trimmed to about 60% when it passes 80% of the window — [Multiverse of Greatness](https://arxiv.org/html/2411.14672)
- **Closed asset list**: the LLM may only pick characters and scenes that already exist, with a default image when it names one that does not — [Multiverse of Greatness](https://arxiv.org/html/2411.14672)
- **Throttled CG**: a new background only on a location change, an event flag or a turn count, at least 5 turns apart — [note.com](https://note.com/gb10_tsurumitsu/n/n35973c684e72?hl=en)
- **Background world build** while the player logs in — [dynamic-visual-novel](https://github.com/AntttPe/dynamic-visual-novel)
- **Session-to-comic PDF export** of a finished playthrough — [dynamic-visual-novel](https://github.com/AntttPe/dynamic-visual-novel)
- **Structured LLM commands** for music, NPC movement, portrait swaps and cutscenes, plus a separate journal agent and save-summary agent — [Show HN](https://hn.svelte.dev/item/47275483)
- **Pre-computed image fallback** on a daily cron job for when credits or the API fail — [Show HN comment](https://hn.svelte.dev/item/47275483)
- **Blind new-player QA**: a separate session without the source code plays the game, then checks it against the design — [novel-to-game](https://github.com/zenstory-ai/novel-to-game)
- **Hidden affection thresholds** decide endings without showing numbers — [novel-to-game](https://github.com/zenstory-ai/novel-to-game)
- **Expression fallbacks and variety**: a fallback expression when a sprite is missing, several images per emotion, and "re-roll if same sprite" — [SillyTavern docs](https://docs.sillytavern.app/extensions/expression-images/)
- **Weighted random branch nodes**, export-time route validation, and skip that stops at unread text — [D4eee/Visual-Novel-Editor](https://github.com/D4eee/Visual-Novel-Editor)

### Inferences
- Several of these already exist in the project in some form: the shot planner, voices.json, the likeness audit, check-story, sense reads, echo.ts and wardrobe.json. These seem to be the ideas it does not yet have:
  - face-only expression edits on approved stills
  - regional character-plus-place references
  - the TTS direction field (if Gemini TTS prompts currently mix direction and text)
  - a pre-rendered fallback image bank for gateway outages
  - the session-to-comic keepsake export

### Gaps
- I could not confirm whether the Gemini TTS in use accepts a style field separate from the spoken text the way the Vertex setup in voice-visual-novel does; that needs checking against the current API docs.
