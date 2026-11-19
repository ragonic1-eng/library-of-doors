# AI story games that put free, player-typed play inside an authored world (state as of 2026-11-20)

Method note: everything below comes from public pages only (no sign-in, no accounts). Pages were read on 2026-11-20 unless another date is given. Several detailed reviews come from comparison sites that run rival products (Arcanum RPGs, DungeonsDeep.ai, Lifesim). They are flagged where used. To stay within quoting limits, player and critic complaints are **paraphrased**. The only direct quote is one founder phrase, which is marked.

---

## Q0. Per-game inventory: how each one turns free generation into a game

### Takeaway
The games that hold up best let players type freely but do not let the language model own the world. A fixed layer sits underneath: an authored world file, a world-state engine, a rules or dice system, or a single fixed story with a few endings. The model writes the scene on top of that layer. Pure "the model decides everything" designs (early Hidden Door choices, Where Winds Meet's chat NPCs, Suck Up!) are the ones players say they can talk past or break.

### Cited Findings

**Hidden Door (hiddendoor.co): licensed and public-domain book worlds**
- Worlds listed on the site (read 2026-11-20): Dracula, Burn Rate, The Land of Oz, The Call of Cthulhu, Saturn's Children, Pride & Prejudice, Sherlock Holmes, A Courtship of Frost, The Crow, The Tavern Door — [Hidden Door site](https://hiddendoor.co/blog/introducing-early-access)
- The blog shows when worlds were added: Early Access 13 Aug 2025; Big Fan 9 Oct 2025; Dracula 15 Oct 2025; a social network 2 Dec 2025; Saturn's Children 12 Dec 2025; Sherlock Holmes and A Christmas Carol 26 Dec 2025; "You can build your own worlds" 21 May 2026; "Inside our agentic story harness" 2 Oct 2026; "Choose your own demise" 12 Oct 2026; MCP server 30 Oct 2026 — [Hidden Door blog index](https://hiddendoor.co/blog)
- 2023 design: the Oz playtest (June 2023) was described as an AI narrator plus a "story governor" that pushes back on implausible actions, so players can fail as well as succeed. It drew on "thousands" of pre-generated, hand-curated tropes. Each story had **3–5 scenes of a few minutes each**, with a beginning, middle and end. Players built a story from **cards**: they collected cards, picked a character, a location and a "vibe" (horror, romance), and could use a starter deck. Any place, item or character a player interacted with was saved and became permanent in that world. Art was pre-computed image components assembled by an algorithm, to keep characters consistent — [GamesBeat, 19 Jun 2023, updated 17 Jun 2025](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- The 2022 TechCrunch demo showed characters, places and plot elements as a deck of cards dealt into a tray, from which the AI proposed a premise. Finished stories unlocked cards that could be carried into other stories — [TechCrunch, 27 Oct 2022](https://techcrunch.com/2022/10/27/hidden-door-wants-to-turn-fiction-into-immersive-roleplaying-experiences)
- 2025 interview with the founders: each licensed book becomes a **"world seed"**, a roughly 100-line Python definition that maps the world onto the trope library. World rules combine LLM instructions, language rules and programmatic rules (for example, what happens when a character dies). Writers hand-author beat structures; a heist, for instance, has setup, a "gone horribly wrong" turn and an aftermath. Scenes last about 5–8 minutes, each with a setup, a provocation and several possible endings. A story runs 1–3+ scenes (a heist can run 9, with a midpoint break). A world's overall narrative never ends and its lore updates over time. A narrator ("Twist") gives "last time on" recaps to returning players. Many beats are pre-generated and cached, then picked live using embeddings and classifiers. In Hilary Mason's words, they are "turning generation problems into ranking problems" — [AI Gamechangers interview, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- In the same interview: all art is hand-drawn by the art director's team with content partners, in one house style. The team **decided against real-time multiplayer**; players share cards and story excerpts with friends asynchronously instead — [AI Gamechangers, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- 2026 design (current site): a "narrative world model" (a typed, auditable record of canon, characters, rules and state, with embeddings for retrieval) and an agentic "story engine" that turns each player intent into planned beats and world-state changes. About 100 specialised narrative tasks keep multi-hour sessions coherent, and each beat is checked against canon before the player sees it. Worlds also define **starting knowledge**, **secrets revealed in play**, **trope pillars** (Dracula: seduction and dread; hunters and hunted; old world and new), archetypes, physics and magic rules, a content rating, and a **death setting: None / Normal / Permadeath**. The same world can be delivered as interactive fiction, character chat, social games, microdramas (~90 s episodes), comics or audio — [Hidden Door homepage / "skeleton of a good story" URL, read 2026-11-20](https://hiddendoor.co/blog/the-skeleton-of-a-good-story)
- Third-party view (rival comparison site): Hidden Door's engine was replaced (blog post 2 Oct 2026), and the older "hand-authored trope library" explanation now describes the old engine. Canon is said to be kept by "fractal memory" (context by moment and by long-term path, with open threads tracked), which the reviewer had not verified. Stories have three layers: **storylines** (novel-length), **arcs** (runs of scenes with a shared premise; the top three candidate arcs are offered at each arc start) and **scenes**. **Twelve minigames** were added 3 Jul 2026 (combat, dueling, tactical grid battles, cooking, hacking, fishing), and their results carry into the story. Modifier cards remix a world's tone. Pricing read 12 Nov 2026: free plan with unlimited play and character chat; Creator $9.99/mo with a world studio and creator payouts. An archived 5 Jul 2026 page limited free users to 5 worlds and 1 chat/day, and a 14 Oct 2026 screenshot showed Fan $7.99 / Creator $19.99, so the tiers conflict — [Arcanum RPGs review, 2 Jul 2026, re-tested 12 Nov 2026](https://arcanumrpgs.com/blog/hidden-door-review/)

**Friends & Fables (AI game master "Franz")**
- Uses SRD 5.1 (5e-inspired, not official D&D). Characters have sheets with HP, XP and stats; Franz calls for dice rolls (a d20 Perception check, for example). Features include inventory, quests, battlemaps with tokens and initiative, and a world map pinning every location. A world builder covers regions, maps, areas, NPCs, monsters, items, spells, factions, quests, races, classes and lore, and players can "lore dump" setting text. An Image Studio makes portraits, items, maps and covers, plus in-game scene illustrations, with some models costing credits. TTS is included. Memories are written every 5 turns and pulled into a "Working Context". Prices (captured 14 Jul 2026): Free $0 (25 turns/day, up to 3 players); Starter $19.95; Pro $29.95; Legend $39.95 (up to 6 players). Friends play free under the host's plan — [DungeonsDeep.ai (rival), 20 Jul 2026, updated 19 Aug 2026](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026)
- Franz is described as an orchestration layer: up to a dozen specialised models run in parallel per action (lore retrieval, character sheet, map coordinates, narration). Players can see and edit the Working Context. "Combat V4" uses hex battlemaps with line of sight, resistances, cover and initiative, and voice commands are supported. Score 3.9/5, 4th on that site's board, with Mechanical Depth 5/5 and Determinism & Fairness 5/5 but Longevity 2/5. The developer has released a successor, **Craft**, and paused major Friends & Fables updates until 2027 — [Arcanum RPGs (rival), 23 Jun 2026, re-tested Nov 2026](https://arcanumrpgs.com/blog/friends-and-fables-review/)
- A company representative told Yahoo/Polygon-syndicated coverage that the game was still in beta — [Yahoo Tech](https://tech.yahoo.com/ai/articles/generative-ai-dividing-rpg-fans-013630531.html)

**Book of Infinity: 1001 Nights (Ada Eden)**
- The player is Scheherazade/Shahrzad and types stories to King Shahryar, who executes a new bride each dawn. When the King's replies use words like sword, knife or shield, **those words materialise as real weapons**, made in real time from the player's tales (shawarma kitchen knives, witch's spears, for example). Strange words can provoke the King's deadly anger. Battles against the King are staged as theatrical performances using effects and lines drawn from the player's earlier stories. The model is DeepSeek V4 Pro and V4 Flash; the engine adapts Persian folklore and **hand-written story frameworks by paid writers** to player input. All art is by human artists. Release date: TBA. It began in 2020 as an academic and art project — [Steam page, read 2026-11-20](https://store.steampowered.com/app/2542850/1001_Nights/)
- Research papers: "Language as Reality…" (AIIDE-23) and "Bringing Stories to Life in 1001 Nights…" (ICIDS 2022). Earlier English builds needed the player's own OpenAI key (LLM configuration devlog, 2 May 2024) — [itch.io page](https://ada-eden.itch.io/1001-nights-official), [devlog](https://ada-eden.itch.io/1001-nights-official/devlog/724545/1001-nights-llm-configuration)

**Whispers from the Star (Anuttacon)**
- Stella, a research crew member, has crash-landed on the alien planet Gaia. She contacts the player by video call, voice message or text. There is "no script", and the player's talk shapes what she does and **whether she survives**. She sends updates through the day and asks for advice. The performances are "fully voiced, AI-powered" and were made with an actor. A microphone is required and the game is online-only; full audio is in English only, with 14 other languages subtitled. Released 14 Aug 2025 on Steam — [Steam page, read 2026-11-20](https://store.steampowered.com/app/3730100/Whispers_from_the_Star/)
- Price $9.99 on Steam and $4.99 on iPhone (iOS 1.0 listed 13 Nov 2025). One run is about 1–2 hours in fast mode. **Slow mode spreads the story over real days**: Stella goes offline, a countdown shows hours to the next call, and the timer runs while the game is closed. The call screen shows her **heart rate, temperature and signal strength**. Two endings are reported (she leaves on a rocket, or stays to explore Gaia), along with an endless talk mode after the story and an achievement where she confesses feelings. Chapters alternate between voice calls and text messages. A safety filter can show a black screen with a helpline on certain words — [Lifesim (third party), updated 9 Nov 2026](https://lifesim.com/blog/whispers-from-the-star)
- Founded by miHoYo co-founder Cai Haoyu in 2023. Critics compared the game to Lifeline (2015). Anuttacon staff reportedly called it a "weather vane" rather than a full-content game, and reports say no new versions followed. Anuttacon's companion app AnuNeko was set to close 29 Jul 2026 — [36Kr](https://eu.36kr.com/en/p/3918936259833473), [KrASIA](https://kr-asia.com/mihoyos-ceo-is-back-with-a-new-game-and-its-nothing-like-genshin-impact)

**Suck Up! (Proxima)**
- The player is a vampire who must **talk AI townspeople into letting them in** so they can feed without being caught. Players use their real voice; disguises and costumes (knight, superhero) change how residents react. Extra modes are Love Bites (break up couples at a Valentine's party) and Mic Drop (rap battle). Players can share their own characters and neighbourhoods on Steam Workshop. It uses OpenAI ChatGPT. Steam 1.0 launched 1 Oct 2025 — [Steam page, read 2026-11-20](https://store.steampowered.com/app/2726370/Suck_Up/)
- The game first launched standalone on 12 Dec 2023 — [Know Your Meme](https://amp.knowyourmeme.com/memes/subcultures/suck-up). Early access ran on paid **tokens** for AI conversations, and 1.0 removed them (Steam review, 15 Oct 2025). Named residents include Rusty, Raven and Grandma Maude, and insulting a resident can get the door slammed — [Steam negative reviews](https://steamcommunity.com/app/2726370/negativereviews/?browsefilter=toprated)

**AI Realm (airealm.com)**
- Sells itself as an AI RPG for D&D 5e-style adventures. Its own site claims 200K+ campaigns created and 10K+ Discord members. No independent reviews were found; one directory lists zero reviews — [airealm.com](https://airealm.com), [SeekTool listing](https://seektool.ai/en/ai/airealm-com)

**Latitude: AI Dungeon to Voyage**
- AI Dungeon's planned "Heroes" mode (2023 preview) promised inventory, quests, levels and skills — [AI Dungeon help, 2023](https://help.aidungeon.io/heroes-early-preview)
- Voyage launched 23 Apr 2026, billed as an RPG where "nothing is scripted". A deterministic **World Engine** acts as an impartial game master over the language model and tracks health, inventory, currency, geography, relationships and long-term consequences across thousands of turns. There are no pre-scripted quests or dialogue trees. The world keeps changing after players log off, and creators describe a world in plain English and invite others in — [GamesBeat, 23 Apr 2026](https://gamesbeat.com/latitude-launches-ai-game-voyage/)
- An open beta separates world state from narration, with free public multiplayer and paid private servers on web and mobile (26 Aug 2026). Parties of up to 8 are reported in search snippets of the same paywalled article — [RuntimeWire, 26 Aug 2026](https://runtimewire.com/article/latitude-opens-voyage-ai-roleplay-world-engine)

**Character.AI: Stories (Nov 2025) and Books (Apr 2026)**
- Stories is a guided, visual, choice-driven interactive fiction format launched when under-18s lost open-ended chat. Sessions can be replayed for alternate endings that can be shared — [TechCrunch, 25 Nov 2025](https://techcrunch.com/2025/11/25/character-ai-will-offer-interactive-stories-to-kids-instead-of-open-ended-chat), [Engadget](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html)
- Books launched 16 Apr 2026 with 20+ Project Gutenberg titles, including Alice in Wonderland, Pride and Prejudice, Dracula, Frankenstein, Romeo and Juliet and The Great Gatsby. Players can be an existing character or their own persona. **"Book arc mode"** follows the original plot, plot points and stakes; **"Off-script mode"** allows free play in the world; "TapTale" (guided prompts plus typing) was listed as coming soon. Players can make and share alternate-universe remixes (Alice as a space rom-com, Oz centred on Toto). It runs on the mobile app and the Labs web hub, with a handful of free turns — [AIChief citing The Verge, 16 Apr 2026](https://aichief.com/news/characterais-books-mode-read-stories-as-roleplay/), [ATDb citing Variety, 16 Apr 2026](https://www.theatdb.com/news/characterai-launches-ai-powered-books-feature-letting-users-play-inside-classic-literature-like-pride-and-prejudice-the-great-gatsby)

**Other well-known titles with free typing or speech**
- **Where Winds Meet** (NetEase, Nov 2025): some optional side-quest NPCs are generative chatbots players type to. The game had 10M pre-registrations in launch week and "hundreds of thousands" of Steam players, and its Steam rating moved from Mixed to Mostly Positive — [PCGamesN, updated 15 Nov 2025](https://www.pcgamesn.com/where-winds-meet/reception-ai-chatbots)
- **Uncover the Smoking Gun** (ReLU Games): a detective adventure where suspects are ChatGPT-driven NPCs. $19.99. About 95.6% positive (367 positive / 17 negative per SteamDB snapshot) and a Metascore of 80 from 4 critics — [SteamDB](https://steamdb.info/app/2492290/charts), [Metacritic](https://legacy.prod.metacritic.com/game/pc/uncover-the-smoking-gun/critic-reviews)
- **Dead Meat** (Meaning Machine): a murder-mystery interrogation where the player can ask a suspect anything by voice or keyboard. The developer says high-quality AI dialogue needs a "wealth of hand-written content". Release planned for 2026 and not released as of the search — [Steam page](https://store.steampowered.com/app/2628740/Dead_Meat/)
- **AI Roguelite**: a text RPG where every entity gets a Stable Diffusion illustration, made on the player's GPU or in the cloud. Actions are resolved by a **dice roll using stats and skills plus an AI plausibility check**, and failed rolls show in the story. Very Positive, 80% of 211 reviews (snapshot) — [Steam page](https://store.steampowered.com/app/1889620/AI_Roguelite)
- **Infinite Worlds** (Friendly Fox Games, Feb 2024): GPT-4 text with Stable Diffusion images, premade adventures or player prompts, and 500 starter credits — [Decrypt](https://decrypt.co/217340/infinite-worlds-generative-ai-text-adventure-game)
- **Status** (WishRoll): an AI social-media life sim. It reached 1M registered users and 500K DAU within a month of public launch (GDC write-up dated 1 Apr 2025) and earns money through an energy mechanic — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month)
- **Inworld**: its own Steam demo "Origins" is a detective case where you question witnesses — [Steam community](https://steamcommunity.com/app/2199920). One 2026 analysis says Inworld now mainly supplies voices and infrastructure rather than a character engine for shipped games — [Arcanum RPGs (rival)](https://arcanumrpgs.com/blog/inworld-ai/)

### Inferences
- There are three working ways to make free typing into a game: (a) an **authored world file plus a beat or arc planner** that screens every turn (Hidden Door, Character.AI Books arc mode); (b) a **deterministic state or rules engine** that owns numbers and outcomes while the model only narrates (Friends & Fables, Voyage, AI Roguelite); (c) **one fixed story with a single talk-driven mechanic** (1001 Nights' words into weapons, Suck Up!'s get through the door, Whispers' keep Stella alive, detective interrogations).
- Hidden Door shows a clear path: cards and hand-written tropes (2022–2025), then an agentic engine that checks each beat against an auditable canon model (Oct 2026), then minigames for outcomes the model shouldn't decide (Jul 2026).

### Gaps
- No independent review of AI Realm was found; only vendor claims.
- Infinite Craft-style games: no source was found that adds story or narrative goals to that formula, so it was left out.
- Inworld-powered commercial games that actually shipped and kept Inworld as of 2026: sources are mostly SEO listicles and could not be verified.

---

## Q1. How do open-ended stories get a sense of purpose without a fixed ending?

### Takeaway
Purpose comes from small, closable units inside a world that never ends: scenes with a provocation and endings, arcs, quests, a single survival or persuasion goal. On top of those sit things that persist: collected cards, permanent world changes, character memory, recaps. A real ending exists only in fixed-story games (Whispers, 1001 Nights), and those get criticised as short and linear.

### Cited Findings
- Hidden Door: each scene has a setup, a provocation and several possible endings. Stories close after 1–3+ scenes, but "the world" never ends and its lore keeps updating. Returning players get "last time on" recaps — [AI Gamechangers, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- Hidden Door 2023: 3–5 scenes per story with a beginning, middle and end. An example story was a cursed village where the player finds the cause and then hunts down or befriends whoever is responsible. Multiple stories in the same world build on each other — [GamesBeat, 2023](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- Hidden Door: finishing stories **unlocks cards** that carry into other stories, a collection meta-goal — [TechCrunch, 2022](https://techcrunch.com/2022/10/27/hidden-door-wants-to-turn-fiction-into-immersive-roleplaying-experiences)
- Hidden Door 2026: storylines, arcs and scenes are layered, with the top three arc candidates offered as a choice at each arc start. Twelve minigames feed results back into the story. Creators earn payouts when their worlds are played, a social incentive — [Arcanum RPGs, Nov 2026](https://arcanumrpgs.com/blog/hidden-door-review/)
- Hidden Door 2026: worlds have **secrets revealed in play** and starting knowledge, which gives a discovery goal — [Hidden Door site](https://hiddendoor.co/blog/the-skeleton-of-a-good-story)
- Hidden Door's on-screen **objectives** (for example, "Deal with Boq") were criticised as sometimes made up just before they were resolved, so they felt unstable — [Ian Bicking, 27 Aug 2025](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Whispers from the Star: one goal (keep Stella alive and get her off Gaia), two reported endings, an endless talk mode afterwards, and a real-time slow mode that spreads the story across days — [Lifesim, 9 Nov 2026](https://lifesim.com/blog/whispers-from-the-star)
- 1001 Nights: the goal is to end the King's reign by making him say weapon words, collecting the weapons and then fighting him — [Steam](https://store.steampowered.com/app/2542850/1001_Nights/)
- Suck Up!: each house is one goal (get in). Extra modes give new goal types (break up couples; win a rap battle) — [Steam](https://store.steampowered.com/app/2726370/Suck_Up/)
- Voyage: there are no authored quests; storylines and quests come from player decisions, and the world keeps going after logoff — [GamesBeat, 23 Apr 2026](https://gamesbeat.com/latitude-launches-ai-game-voyage/)
- Friends & Fables: campaign structure comes from 5e-style quests, XP, levels and inventory. That reviewer rated Longevity 2/5 — [Arcanum RPGs](https://arcanumrpgs.com/blog/friends-and-fables-review/), [DungeonsDeep](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026)
- Character.AI Stories: replay a story with different choices to reach and share **alternate endings** — [Engadget](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html)

### Inferences
- The pattern that holds up is "a world that never ends, made of stories that do". Each story has its own provocation and ending, and what the player keeps between stories (cards, world changes, relationship memory, a recap) carries purpose from one to the next.
- An objective the model makes up at the moment it's resolved reads as fake. Goals should be set before a scene starts, either authored or chosen from a menu like Hidden Door's three arc choices.

### Gaps
- No public completion or retention figures for Hidden Door or Friends & Fables.

---

## Q2. How is canon protected while the player improvises?

### Takeaway
Canon is protected by layers: the rights holder defines what can and cannot change; a world file or typed world model holds rules and facts; every generated turn is checked (or picked from pre-generated options) against that file; and player input is rewritten into an in-world attempt instead of being carried out as typed. Where Winds Meet, which had no such layer, showed players simply telling NPCs the quest was done.

### Cited Findings
- Hidden Door: rights holders say "what is canon, what can change and what cannot". Each story turn is checked against canon and rules before the player sees it. An action that breaks a rule is resolved inside the story rather than blocked: when a player has Dracula walk into the Harkers' house, the Count stops at the threshold because he must be invited in — [Hidden Door site, read 2026-11-20](https://hiddendoor.co/blog/the-skeleton-of-a-good-story)
- Hidden Door: partners decide who players may be. In Oz, players are humans from 1920s Earth, not Porcelain people. Content ratings are set per world (The Crow allows heavy violence but no sex). Mash-ups are kept inside **modifier cards** (a "pirates" modifier applies pirate rules within the world), so the source brand stays bounded. Author review is capped at 10 hours per agreement. The system checks whether an action makes sense in the current situation and can be stricter or looser depending on whether a scene is closing or opening — [AI Gamechangers, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- Hidden Door, early access as played: typed input wasn't executed directly; it was turned into new choices (an "I summon an ancient demon" input became a "mythical creature" option). The reviewer still got an implausible action to succeed and almost always succeeded overall, and said nothing hidden sat behind the text (no "hidden truth", e.g. traps exist only once narrated) — [Ian Bicking, 27 Aug 2025](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Hidden Door 2023: a "story governor" pushes back on actions that aren't plausible within world rules — [GamesBeat, 2023](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- Friends & Fables: reviewers say players can't talk their way into a reward they haven't earned, though creative approaches are judged on their merits. Lore retrieval, character sheet and map coordinates are handled by separate models — [Arcanum RPGs](https://arcanumrpgs.com/blog/friends-and-fables-review/)
- Voyage: a deterministic World Engine handles rule enforcement as an "impartial Game Master" over the language model — [GamesBeat, 23 Apr 2026](https://gamesbeat.com/latitude-launches-ai-game-voyage/)
- AI Roguelite: success comes from a dice roll using stats plus an AI plausibility check, and the developer says the story reflects the failure on purpose — [Steam](https://store.steampowered.com/app/1889620/AI_Roguelite)
- 1001 Nights: the model works over hand-written story frameworks by paid writers and Persian folklore — [Steam](https://store.steampowered.com/app/2542850/1001_Nights/)
- Dead Meat: the developer says the AI needs a large body of hand-written content to sound good — [Steam](https://store.steampowered.com/app/2628740/Dead_Meat/)
- Failure case: in Where Winds Meet, players skipped side quests by confusing chatbot NPCs until they handed over rewards (for example, answering a question with the same question, or faking bracketed actions). One report says players "solved" riddles just by telling the AI they had solved them. The exploit only affected optional minigames with minor rewards — [GamesRadar](https://www.gamesradar.com/games/action-rpg/where-winds-meet-players-find-a-way-to-skip-side-quests-by-manipulating-the-mmos-ai-chatbot-npcs-into-just-giving-over-the-goods-instead), [OpenCritic news](https://opencritic.com/news/24047/where-winds-meet-players-are-now-solving-riddles-by-telling-the-game-s-ai-they-solved-the-riddles)
- Failure case: in Suck Up!, players reported they could hardly make a conversation fail without extreme insults, while some doors wouldn't open no matter what they said (Steam reviews, Oct–Dec 2025) — [Steam negative reviews](https://steamcommunity.com/app/2726370/negativereviews/?browsefilter=toprated)
- Whispers from the Star added a patch some months after launch that restricted sensitive topics. One long-playtime reviewer objected (review dated 24 Dec) — [Steam negative reviews](https://steamcommunity.com/app/3730100/negativereviews/?browsefilter=toprated)

### Inferences
- What decides success (a world-state check, dice, a plausibility judge) should be separate from the model that writes the prose. Games that let the speaking NPC decide success get talked past.
- "Resolve the rule inside the story" (the Count stops at the threshold) protects canon without a refusal message that breaks the mood.

### Gaps
- No public description of how Hidden Door's per-turn canon check works internally (classifier, LLM judge or rule engine) beyond "checked against canon".

---

## Q3. Book adaptations: wandering off the plot, and the book's famous moments

### Takeaway
Two working models exist. Hidden Door makes the player a **new character placed in the book's world** under the rights holder's rules, with famous moments as fixed authored set-pieces and the book's rules enforced in-story. Character.AI Books offers a switch between **following the book's arc** and **off-script** play, plus shared remixes. Neither publishes how the book's canon events are kept from being contradicted later.

### Cited Findings
- Hidden Door, Oz: the famous threshold is fixed. The player must lose consciousness to reach Oz — [AI Gamechangers, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- Hidden Door, Oz in early access: a "Canon Story" option in chapter 2 followed the Yellow Brick Road. The broad arc (arrive, see the Wizard, meet companions) appeared prewritten while passages and choices were generated — [Ian Bicking, 27 Aug 2025](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Hidden Door, The Crow: the origin scene (the hero's murder) hit LLM refusals, so the team built a brutal version by hand. Pride and Prejudice has several versions for different sub-fandoms; player feedback led to more decorum and dances. "Courtship in Crimson" adds vampires and more mature content. Unusual plots (a heist in Pride and Prejudice) unlock through "recipes". **World changes persist**: burning down the Emerald City changes that world from then on — [AI Gamechangers, 20 Oct 2025](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative)
- Hidden Door, Dracula: the book's rules become hard constraints (must be invited in; can't cross running water), canon events are tracked as state (the Demeter runs aground; Lucy falls ill), and book facts can be **secrets revealed in play** (the Count has already bought a house in England) — [Hidden Door site, read 2026-11-20](https://hiddendoor.co/blog/the-skeleton-of-a-good-story)
- Hidden Door uses only public-domain or officially licensed works (2023) — [GamesBeat](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- Character.AI Books: play as a book character or your own persona. Book arc mode follows the original plot points and stakes; Off-script mode is free play. Players can make and share alternate-universe remixes — [AIChief, 16 Apr 2026](https://aichief.com/news/characterais-books-mode-read-stories-as-roleplay/)
- 1001 Nights takes the frame story (Scheherazade telling tales to stay alive) and turns the frame itself into the mechanic — [Steam](https://store.steampowered.com/app/2542850/1001_Nights/)

### Inferences
- Famous moments work best as **fixed, hand-built set-pieces** (Oz's faint, The Crow's origin) that the free play flows into and out of, especially where model refusals or tone would spoil them.
- Book rules written as state and constraints (invitation rule, running water), plus book facts held back as secrets, let players wander off the plot and still run into the book's logic.

### Gaps
- No source explains what Hidden Door does when a player's choices make a later canon event impossible (for example, killing a character the book needs).

---

## Q4. What creates tension in free play?

### Takeaway
Tension comes from either real-time pressure (Whispers' vital signs and real-day waits), real failure (permadeath settings, dice, slammed doors, the King's anger) or an antagonist with a fixed agenda (the King, a murder suspect). The most common complaint across Hidden Door and Suck Up! is that the player almost always succeeds.

### Cited Findings
- Hidden Door death setting: None / Normal / Permadeath, set by the world's creator. Stakes are framed as costs: investigate at the cost of sanity (Cthulhu); every invitation is a risk (Dracula) — [Hidden Door site](https://hiddendoor.co/blog/the-skeleton-of-a-good-story)
- Hidden Door's own engine claim, that the narration never decides survival, hasn't been tested. Determinism & Fairness scored 2/5 — [Arcanum RPGs, Nov 2026](https://arcanumrpgs.com/blog/hidden-door-review/)
- Hidden Door early access: the reviewer almost always succeeded; the one failure (injuring themselves and the Scarecrow) was quickly erased. They recommended consequential failure — [Ian Bicking, 27 Aug 2025](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Whispers from the Star: survival depends on the player's advice. Heart rate, temperature and signal strength are on screen, and slow mode imposes real-time waits that keep running while the game is closed — [Steam](https://store.steampowered.com/app/3730100/Whispers_from_the_Star/), [Lifesim](https://lifesim.com/blog/whispers-from-the-star)
- 1001 Nights: odd words can provoke the King's deadly anger, so the antagonist reacts to how the player tells the tale — [Steam](https://store.steampowered.com/app/2542850/1001_Nights/)
- Suck Up!: insults can get a door slammed, but players said failing was too hard (Steam reviews, Oct 2025) — [Steam negative reviews](https://steamcommunity.com/app/2726370/negativereviews/?browsefilter=toprated)
- Friends & Fables: 5e dice, HP and hex tactical combat. Reviewers complained that the GM can force combat or mishandle turn order, and that encounters were switched off by default during a rework (Jul 2026). The later Combat V4 description suggests it came back — [DungeonsDeep](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026), [Arcanum RPGs](https://arcanumrpgs.com/blog/friends-and-fables-review/)
- AI Roguelite: stat-based dice plus a plausibility check, with failure shown in the story on purpose — [Steam](https://store.steampowered.com/app/1889620/AI_Roguelite)
- Voyage: health, currency and long-term consequences tracked deterministically — [GamesBeat](https://gamesbeat.com/latitude-launches-ai-game-voyage/)
- Hidden Door minigames (combat, dueling, grid battles) whose results carry into the story — [Arcanum RPGs](https://arcanumrpgs.com/blog/hidden-door-review/)

### Inferences
- Failure has to be decided outside the narrating model (dice, state, a minigame) and must stick. Otherwise players learn that every attempt works.
- A visible meter (vital signs, HP, trust) is the cheapest way to make free talk feel risky.

### Gaps
- No published data on how often players fail or die in any of these games.

---

## Q5. Exploration: maps, places, travel, and discovering places by asking

### Takeaway
Few of these games have true maps. Friends & Fables has world maps and battlemaps; Hidden Door tracks places as cards and authored archetypes; Voyage tracks geography in state. Places created by asking become permanent in Hidden Door, but grounding between places was criticised.

### Cited Findings
- Hidden Door 2023: once a generated place, item or character is interacted with, it is saved and becomes permanent in that world — [GamesBeat, 2023](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- Hidden Door: places are cards; the reviewer said scenes jumped between settings (car, road, cornfield, toll bridge) without consistent grounding — [Ian Bicking, 2025](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Hidden Door 2026: authored places in the world model (Carfax Abbey, Whitby harbour), plus a blog post on location art design (23 Apr 2026) — [Hidden Door site](https://hiddendoor.co/blog/inside-our-agentic-story-harness), [blog index](https://hiddendoor.co/blog)
- Friends & Fables: a world map pins every location, battlemaps use tokens, and the world builder covers regions, maps and areas. The reviewer praised map generation — [DungeonsDeep, Jul 2026](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026)
- Voyage: the World Engine tracks geography and locations — [GamesBeat, 23 Apr 2026](https://gamesbeat.com/latitude-launches-ai-game-voyage/)
- Suck Up!: a town of houses, one per goal; players share neighbourhoods on Steam Workshop — [Steam](https://store.steampowered.com/app/2726370/Suck_Up/)

### Inferences
- "Ask for a place and it becomes permanent" (Hidden Door) plus a state record of where the player is (Voyage) is the documented pattern. Consistent look and position across visits is the weak spot reviewers name.

### Gaps
- No source describes travel time, fast travel or a visual map in Hidden Door or Character.AI Books.

---

## Q6. Pictures, voice and video: how they are made and how long they take

### Takeaway
The book-world leader (Hidden Door) avoids live image generation: art is hand-drawn or pre-computed and assembled at play time, which keeps characters consistent and costs no wait. Live generation is used by DIY RPGs (Friends & Fables, AI Roguelite, Infinite Worlds). The only shipped game with real-time voice and video (Whispers) streams from the cloud and needs a constant connection.

### Cited Findings
- Hidden Door: art is hand-drawn by an in-house team with partners (2025); image components were pre-computed and assembled by algorithm for consistency (2023). Card avatars were criticised as inconsistent (a "disappointingly human" Scarecrow), and the reviewer noted the model never sees the avatars — [AI Gamechangers](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative), [GamesBeat 2023](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/), [Ian Bicking](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Whispers from the Star: speech is turned into text, the AI writes Stella's reply, and she answers with synthesised voice and facial expressions, streamed from the cloud. It was made with an actor, some visuals use AI tools, and it is online-only. Voice recognition failures are a common complaint — [Steam](https://store.steampowered.com/app/3730100/Whispers_from_the_Star/), [Lifesim](https://lifesim.com/blog/whispers-from-the-star)
- 1001 Nights: hand-drawn and pixel art by humans; only text and weapon generation are live — [Steam](https://store.steampowered.com/app/2542850/1001_Nights/)
- Friends & Fables: Image Studio plus scene illustrations, with premium image models metered by credits; TTS included — [DungeonsDeep](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026)
- AI Roguelite: a Stable Diffusion picture per entity on the player's GPU or in the cloud, and the character image is regenerated when equipment changes — [Steam](https://store.steampowered.com/app/1889620/AI_Roguelite)
- Infinite Worlds: GPT-4 plus Stable Diffusion — [Decrypt](https://decrypt.co/217340/infinite-worlds-generative-ai-text-adventure-game)
- Suck Up!: real voice input; ChatGPT backend — [Steam](https://store.steampowered.com/app/2726370/Suck_Up/)
- Hidden Door now outputs microdrama video episodes (~90 s), comics and audio series from the same world model — [Hidden Door site](https://hiddendoor.co/blog/inside-our-agentic-story-harness)

### Inferences
- Pre-made or pre-assembled art for recurring characters and places, with live generation only for new things, is what the book-adaptation leader chose for consistency.

### Gaps
- **No published generation times (seconds per image, voice or video)** were found for any of these games. One review reportedly says Whispers switches to text chat to save rendering, but I could not verify which source said it.

---

## Q7. Measured reception: ratings, player numbers, top complaints (with dates)

### Takeaway
The talk-driven fixed-story games score well on Steam (Whispers 81% of 1,670; Uncover the Smoking Gun ~95.6%), while the purely persuasion-driven Suck Up! is Mixed (62%). Platform reviews of Hidden Door and Friends & Fables are middling to good, with complaints about weak stakes, memory drift and price. Privacy, short length and repetitive AI are the top complaints for voice games.

### Cited Findings
- Whispers from the Star: Very Positive, **81% of 1,670** all-time, 81% of 11 recent (read 2026-11-20) — [Steam](https://store.steampowered.com/app/3730100/Whispers_from_the_Star/). Launch period 92% of 202 (Notebookcheck); ~83% of ~1,400 (Nov 2025, iXBT); App Store 4.4/5 from 136 ratings; OpenCritic one review, 8/10 — [Lifesim, 9 Nov 2026](https://lifesim.com/blog/whispers-from-the-star). One critic gave 2/5, saying it collapses under its ambition — [GamesCreed](https://www.gamescreed.com/reviews/whispers-from-the-star-review)
- Whispers complaints (Steam negative reviews, Aug 2025 to 2026, paraphrased): the voice-data terms ask players to give up rights to their voice; the AI asks far more questions about the player's own life than the player asks; the story is very linear and much dialogue doesn't move it; Stella's positivity feels forced; a later patch censored sensitive topics; it feels like a data-collection exercise — [Steam negative reviews](https://steamcommunity.com/app/3730100/negativereviews/?browsefilter=toprated). Players also cite crashes, dropped connections, no manual save, repetition and failed voice recognition — [Lifesim](https://lifesim.com/blog/whispers-from-the-star)
- Whispers praise: natural talk and memory of earlier chats, a fresh concept, emotional attachment, and use as speaking practice — [Lifesim](https://lifesim.com/blog/whispers-from-the-star)
- Suck Up!: Mixed, **62% of 233** all-time; 64% of 14 recent (read 2026-11-20) — [Steam](https://store.steampowered.com/app/2726370/Suck_Up/). Complaints (paraphrased, Oct 2025 to Mar 2026): it's too hard to fail; some doors never open; bugs and server overload stayed unfixed; players fear it's abandoned; 1.0 plays worse than earlier builds; an external login and product key were required — [Steam negative reviews](https://steamcommunity.com/app/2726370/negativereviews/?browsefilter=toprated)
- 1001 Nights demo (23 Oct 2024): Very Positive, 90% of 130 (Chinese Steam page, per search snippet). The full game has no reviews; it won awards from AMaze and SIGGRAPH Asia — [Steam demo](https://store.steampowered.com/app/2782660/1001_Nights_Demo/?l=schinese), [Steam main](https://store.steampowered.com/app/2542850/1001_Nights/)
- Hidden Door: Arcanum composite 2.7/5 (2 Jul 2026), raised to 3.3/5 (12 Nov 2026; joint 9th of 31). Player Agency rose from 1 to 3, Memory & Continuity 4, NPC Fidelity 4, Fairness 2. Pros: the most coherent AI storyteller tested, and creators get paid. Cons: one of the least flexible tested (July), systems support the story more than drive it, and AI Dungeon-type tools offer more freedom — [Arcanum RPGs (rival)](https://arcanumrpgs.com/blog/hidden-door-review/)
- Hidden Door early access criticism (paraphrased, 27 Aug 2025): the story isn't grounded in hidden truth; the reviewer stopped having fun; objectives are unstable; attributes, pronouns and avatars don't match; the model seemed weak (Llama-level, a guess); vague choices like "follow my lead" with no plan behind them — [Ian Bicking](https://ianbicking.org/blog/2025/08/hidden-door-design-review-llm-driven-game)
- Hidden Door: no player numbers are published. The 2026 site shows a "24 players online" mockup in its social-games preview (marketing art, not a statistic) — [Hidden Door site](https://hiddendoor.co/blog/introducing-early-access). In 2023 it had raised $9M with 13 staff — [GamesBeat](https://gamesbeat.com/hidden-door-launches-playtests-for-wizard-of-oz-games-created-by-generative-ai/)
- Friends & Fables: 3.9/5 (Arcanum, Jun to Nov 2026). Complaints: the GM forces combat or mishandles turns, errors compound in long sessions, premium price, interface complexity, memory drift on lower tiers, credit friction (the host pays) — [Arcanum RPGs](https://arcanumrpgs.com/blog/friends-and-fables-review/), [DungeonsDeep](https://dungeonsdeep.ai/blog/friends-and-fables-review-2026)
- Uncover the Smoking Gun: ~95.6% positive (SteamDB snapshot), Metascore 80 (4 critics). Gameluster said the AI dialogue got in the way of investigations and disliked the AI-generated decor — [SteamDB](https://steamdb.info/app/2492290/charts), [Metacritic](https://legacy.prod.metacritic.com/game/pc/uncover-the-smoking-gun/critic-reviews), [Gameluster](https://gameluster.com/uncover-the-smoking-gun-review-crossed-wires/)
- AI Roguelite: Very Positive, 80% of 211 (snapshot; another snapshot showed 543 reviews) — [Steam](https://store.steampowered.com/app/1889620/AI_Roguelite)
- Where Winds Meet: 10M pre-registrations in launch week; Steam moved from Mixed to Mostly Positive (Nov 2025). Some players said NPC conversations were the most fun part; the editor worried about normalising AI at writers' expense — [PCGamesN, 15 Nov 2025](https://www.pcgamesn.com/where-winds-meet/reception-ai-chatbots)
- Status: 1M registered users and 500K DAU within a month of launch (as of 1 Apr 2025) — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month)
- A Meaning Machine / University of Bristol study (Mar 2026) said 96% of players enjoy AI NPCs, but it covered only 68 Dead Meat players and was run with the studio — [PC Gamer](https://www.pcgamer.com/software/ai/company-that-makes-generative-ai-powered-npcs-reports-that-95-percent-of-players-enjoy-their-generative-ai-powered-npcs), [Wccftech](https://wccftech.com/genai-study-conducted-by-studio-making-game-with-ai-powered-npcs-claims-96-of-players-enjoy-ai-powered-npcs/)
- AI Realm: only vendor claims (200K+ campaigns, 10K+ Discord) — [airealm.com](https://airealm.com)

### Inferences
- Players reward a strong single premise with real stakes (Whispers, Uncover the Smoking Gun) more than open sandboxes. They punish talk that can't fail, AI that asks about their personal life, and lost progress (no manual save, dropped connections).
- Being able to save and resume, and being clear about voice and data use, matter as much as AI quality in reviews.

### Gaps
- No Hidden Door, Character.AI Books or Voyage player counts or store ratings were found.
- No major-outlet (PC Gamer, RPS, Eurogamer, Polygon) scored review of Whispers from the Star or Hidden Door was found in these searches.
- No GDC 2024–2026 postmortem from Hidden Door, Anuttacon or Friends & Fables was located. The Hidden Door blog lists a "guide to GDC 2026" post (5 Mar 2026) but its content was not read.
