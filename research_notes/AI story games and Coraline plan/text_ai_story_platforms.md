# Text-first, open-ended AI story games: module inventory (as of 20 Nov 2026)

*Method: everything below comes from public pages only: official help pages and docs, store listings, press, hands-on reviews and third-party trackers. I did not sign in, create accounts or play behind logins. Reddit itself refused automated fetches, so Reddit sentiment comes from mirrors, store reviews and third-party summaries, and is labelled that way. Every figure carries its source date. FlowGPT/Kaon apps (Emochi, Tickle, Yatoon, Branches, Loopcat) are left out because they are covered elsewhere.*

---

## Q0. What gameplay modules does each product have? (start, movement, consistency, steering, media, pacing, mechanics, retention, money, scale)

### Takeaway
There are three families. **Pure prose engines** (AI Dungeon, NovelAI, Dreamily) have no game rules and rely on memory tools. **Prose plus tracked state** (Infinite Worlds, Latitude's Voyage, which was "Heroes", Friends & Fables, Hidden Door) keep stats, HP, inventory, objectives or cards outside the prose. **Tap-choice story apps** (Talefy, Character.AI Stories) offer 3–4 choices plus optional typing and often push the player back onto a preset plot. Latitude moved its game layer out of AI Dungeon and into a separate app: "Heroes" became Voyage, which has been in open beta since 26 Aug 2026.

### Cited Findings

#### AI Dungeon (Latitude) — web, iOS, Android, Steam
- **Start:** Adventures start from *Scenarios*: "templates for starting an Adventure, usually with customizable fields", mostly made by other players and found on the Discovery page. Saved play-throughs are "Adventures", and *My Stuff* holds a player's Adventures, Scenarios and Worlds — [AI Dungeon help glossary, © 2026](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
- **Movement (input modes):** Four modes. **Do** turns "I" into "You" and keeps first-person speech inside quotes. **Say** wraps input as You say "…". **Story** is free-form with minimal formatting. **See** generates an image from your text or recent context and does not change the story — [AI Dungeon New Player Guide, © 2026](https://help.aidungeon.com/new-player-guide)
- **Steering buttons:** **Continue** lets the AI write on without a player turn. **Retry** gives a different version of the last output and builds a "Retry Stack" to choose from; each retry costs a generation. **Erase** removes the latest entry, and the erase itself can be undone. **Restore** brings back anything removed by Undo or Retry — [AI Dungeon help: How to play](https://help.aidungeon.com/faq/how-to-play). **Erase to Here** (`/erase-to-here` or `/eth`) cuts everything below a chosen point and can be undone — [AI Dungeon help: Erase to Here](https://help.aidungeon.io/faq/what-is-erase-to-here). Any action can be clicked to edit or undo it individually — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
- **Plot Components (consistency and steering):**
  - **AI Instructions:** rules sent as a separate system prompt.
  - **Author's Note:** a short text at the end of the context that controls style, themes and pacing.
  - **Plot Essentials:** always in context.
  - **Story Cards:** brought in only when a trigger word appears.
  - **Memory Bank:** past events recalled automatically when relevant.
  - **Scripting:** JavaScript that changes text during play.
  — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
  - Story Cards use up to 25% of the context left over by the other components. **Story Summary** updates only when Auto Summarization is on — [AI Dungeon help: Plot Components](https://help.aidungeon.com/faq/plot-components)
  - Scripts can generate Story Cards or simulate dice rolls. Scenario creators can attach them, or players can find them on Discover — [New Player Guide](https://help.aidungeon.com/new-player-guide)
- **Context guidance (official):** 2k tokens means you manage key details yourself. 8k "rarely needs intervention". 16k holds 100+ actions and 32k holds 200+ actions — [New Player Guide](https://help.aidungeon.com/new-player-guide)
- **Tiers (captured 14 Jul 2026):**

  | Tier | Price/month | Credits | Memories | Context |
  |---|---|---|---|---|
  | Wanderer | free | 0 | 25 | 4k |
  | Journey | $14.99 | 760 | 100 | 8k |
  | Legend | $29.99 | 1,650 | 200 | 16k |
  | Mythic | $49.99 | 2,750 | 400 | 32k |
  | Ultimate | $99.99 | 5,200 | 800 | 32k |

  The free tier has unlimited play on free models (Dynamic Small, Muse, Wayfarer Small 2, Madness, Fable, DeepSeek V4 Flash). Premium models include Dynamic Large, Hearthfire, Harbinger, Wayfarer Large, Hermes 3 70B/405B, DeepSeek up to V4 Pro and GLM 5.1 — [DungeonsDeep review, 16 Jun 2026, upd. 19 Aug 2026 (competitor blog)](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
  - Unlisted "Shadow" plans: Banshee $246.66, Reaper $496.66, Apocalypse $996.66/month. One shared subscription covers AI Dungeon and Voyage — [Arcanum, Voyage vs AI Dungeon, 12 Jul 2026, upd. 15 Sep 2026](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
  - The iOS in-app purchase list still shows older names: Mythic $49.99, Legend $29.99, Champion $14.99, Adventurer $9.99, Legacy Traveler $4.99, 1700 credits $19.99, 800 credits $9.99 — [App Store listing, read Nov 2026](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416). The price ladders conflict; the iOS store appears to keep legacy SKUs.
- **Currencies and retention:** **Credits** are the premium currency, given monthly to subscribers. **Scales** are a soft currency earned through Daily Login Rewards or tips; they speed up free models or can be given to other players — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon). Credits pay for both text and images, which makes budgeting hard — [RoleForge blog, 2026 (competitor)](https://roleforge.ai/blog/best-ai-dungeon-alternatives-2026/); [Companionwise review 2026](https://companionwise.com/reviews/ai-dungeon/)
- **Energy history:** The "Unchained" update (Dec 2022) ended energy as a resource needed to play — [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/AIDungeon2). The free tier is now described as ad-free — [Arcanum, 2026](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/); the App Store listing says "Free to play without ads", with a one-week premium trial — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
- **Pictures and voice:** Pictures come from the See action. The store listing advertises AI image generation and "rewind decisions" — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416). I found no voice or narration feature (see Gaps).
- **Multiplayer:** Sessions with friends are offered — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416). Arcanum calls it casual and asynchronous, with no shared stakes — [Arcanum](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
- **Game mechanics:** "No mechanics by design": no dice, no hard rules, no character sheets — [Arcanum, 2026](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/). It does not track HP or enforce dice rolls — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
- **Scale:**
  - iOS: 4.4★ from 27K ratings, age 13+, #117 in Adventure. Version 1.4.39 shipped about 18–19 Nov 2026; 1.4.8 (23 Apr) was "a completely new native app" — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
  - Google Play: 4.03★ from 107K ratings and 3.9M installs (AppGoblin estimate). First released 17 Dec 2019; store updated 10 Nov 2026. AppGoblin also estimates about 50K MAU and under $10K/month revenue, but that is Android only and probably understates web subscriptions — [AppGoblin, crawled 19 Nov 2026](https://appgoblin.info/apps/com.aidungeon)
  - Store install band 1,000,000+, 4.0★ from 105.1K; AndroidRank estimates about 3.2M installs — [AndroidRank](https://www.androidrank.org/application/ai_dungeon_rpg_story_maker/com.aidungeon)
  - Latitude's own materials describe "millions" of players — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026); AI Dungeon "attracted millions of players" after its 2019 launch — [TechCrunch, 21 Apr 2026](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)

#### Voyage (Latitude; formerly "Heroes", the AI Dungeon game mode with stats and quests) — web (voyage.io), iOS, Android
- **Name and lineage:** Latitude dropped the name "Heroes" because it is too common in gaming — [Latitude Heroes Dev Log #19](https://latitude.io/news/we-cant-launch-heroeswith-that-name). The earlier Heroes dev logs pitched inventory, character progression and persistent state as "the next evolution of AI Dungeon" (taken from a search-result excerpt of Latitude's dev-log pages; the page itself would not render) — [Heroes Dev Log #11](https://latitude.io/news/11)
- **Timeline:** Unveiled 21 Apr 2026 in expanded beta — [TechCrunch, 21 Apr 2026](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). Open beta began 26 Aug 2026 with no invite code; CEO Nick Walton expects full release by early 2027 — [Arcanum Voyage guide](https://arcanumrpgs.com/blog/voyage-guide/); [Arcanum review, 23 Jun 2026, upd. 11 Sep 2026](https://arcanumrpgs.com/blog/voyage-review/)
- **Start:** Creators set regions, cities, landmarks, main quests and villains, plus rules: abilities, leveling and combat challenges. A world is described in plain language and the AI generates the code to build it — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). The studio defines characters, lore, quests and maps — [AppGoblin store copy](https://appgoblin.info/apps/io.voyage)
- **Movement:** Players type what their character does, with optional audio narration. When a player is stuck, a chatbot can suggest actions or skip ahead in the story — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). The game is built mobile-first, with a touch interface and short sessions — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
- **Mechanics:**
  - The World Engine runs skill checks against stats, tracks HP as a number and keeps spatial positioning. Death is permanent; a new character starts in the same world and inherits the earlier run's consequences — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
  - Abilities unlock by beating bosses or finishing quests, including D&D-like spells such as Counterspell. Luck works like dice rolls — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)
  - Several DM personalities range from "cozy and forgiving" to "hardcore and punishing" — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
- **Consistency:** The World Engine (five years in development) uses several AI systems to narrate, manage play and track characters and objects. NPCs remember past interactions; betray one and they may avoid you or become a rival — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). HP, position and death are stored as game state rather than left to the model — [Arcanum vs](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
- **Media:** Gemini Flash makes the images; Gemma handles text, audio and video, alongside Latitude's own models — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)
- **Social:** Public servers run by Latitude take parties of up to 8. Private co-op takes up to 4, and only the host uses up their allowance. A player can run the game as DM — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/); [AppGoblin](https://appgoblin.info/apps/io.voyage)
- **Money:**
  - Free tier: a limited single-player demo plus unlimited public-server play. The shared plans run Journey $14.99 → Ultimate $99.99 — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
  - In April, TechCrunch reported plans of $15/$30/$50 — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). This conflicts with the later 4-tier ladder.
- **Scale:**
  - Beta testers met over 160,000 unique AI characters, and the average player made nearly 3,000 choices (as of Apr 2026) — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)
  - Android: 40K+ installs, 4.1★ from 527 ratings, store release 14 Jul 2026, updated 13 Nov 2026 — [AppGoblin, crawled 17 Nov 2026](https://appgoblin.info/apps/io.voyage)
- **Walton quote:** Voyage "solves all the problems that I think AI Dungeon alone couldn't fully get to" — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)

#### NovelAI (Anlatan) — browser-first writing tool with a Text Adventure mode
- **Start:** New Story → Text Adventure button for a blank prompt, or a pre-made prompt tagged Text Adventure. The docs say the AI writes more coherently with more starting material — [NovelAI docs: Text Adventure](https://docs.novelai.net/en/text/textadventure)
- **Movement:**
  - **Do** adds `> You`. **Say** picks `You say` / `You ask` / `You yell` from the closing punctuation. **Story** starts with `!` and is taken as written. The `>` marks a player action that the AI interprets.
  - Parser-style shortcuts: `l` look, `i` inventory, `x [thing]` examine, compass directions, `z` wait.
  - Wildcards: end with `*` or `,` and the AI completes the action; `!` gives a random action and `?` an inquiry.
  — [NovelAI docs: Text Adventure](https://docs.novelai.net/en/text/textadventure)
- **Consistency:**
  - **Lorebook** entries fire on keys: case-insensitive text, regex between slashes, `&` to require several keys. Search Range goes up to 10,000. Cascading activation lets one entry trigger another — [NovelAI docs: Lorebook](https://docs.novelai.net/en/text/lorebook)
  - **Author's Note** is inserted much later in the context than Memory, "like a supercharged version" of it — [NovelAI docs: Story Settings](https://docs.novelai.net/en/text/editor/storysettings)
- **Models:**
  - **Xialong** (flagship): a finetune of ZhipuAI's GLM-4.6 (355B), released "March 31st" (no year on the page; secondary sites say 2026). Context is 28,672 tokens + 8,192 rollover. In Text Adventure, user inputs are sent as instructions.
  - **GLM-4.6** (untuned): launched as GLM-4.5 on 25 Sep 2025, updated 1 Oct 2025.
  - **Erato** (Llama 3 70B, 23 Sep 2024) and **Kayra** (13B, 28 Jul 2023, 8,192 tokens).
  — [NovelAI docs: Models](https://docs.novelai.net/en/text/models)
- **Tiers:**
  - **Paper** free trial: 50 text generations, 30 images, 100 TTS.
  - **Tablet** $10 and **Scroll** $15: 1,000 Anlas each; unlimited text and TTS.
  - **Opus** $25: Xialong, 28,672 tokens, 10,000 Anlas, some images free of Anlas.
  — [NovelAI docs: Subscription](https://docs.novelai.net/en/subscription). No annual plan — [NovelAI FAQ via search](https://docs.novelai.net/en/faq)
- **Media:** Text-to-speech on all paid tiers — [Subscription docs](https://docs.novelai.net/en/subscription). NovelAI Diffusion V5 (images) launched 21 Aug 2026 — [WeavAI, 29 Aug 2026](https://weavai.app/blog/2026/08/29/novelai-diffusion-v5-review-anime-character-art/)
- **Mechanics:** No stats or quests beyond the parser verbs above. Lorebooks and scenarios are shared through community channels, not an in-app store; I found no in-app community feed (see Gaps).
- **Platform:** Browser-only, no mobile app (per 2026 review aggregators) — [search summary of G2/review sites](https://www.g2.com/products/novelai/reviews)

#### Infinite Worlds (Friendly Fox Games, a solo developer) — browser
- **Origin:** Launched 14 Feb 2024 on GPT-4 text and Stable Diffusion images. Each turn offered three options plus a custom action. Players could upload a custom character image or their own photo. A turn cost the developer about 4 cents — [Decrypt, 14 Feb 2024](https://decrypt.co/217340/infinite-worlds-generative-ai-text-adventure-game). Developer quote: "You could do whatever you want, and AI will make it make sense."
- **Start:** One library holds community, example and own worlds, with Mature/NSFW filters. Starting a game copies the world, so later edits by its author don't affect games already running — [Arcanum, 23 Oct 2026](https://arcanumrpgs.com/blog/infinite-worlds/). A world-generator AI builds the Main Instructions, Skills and Player Characters from a short description — [Infinite Worlds wiki, edited 15 Dec 2025](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
- **Turn engine:**
  - Inputs: main instructions, the action, the last 2–8 turns verbatim, a summary and a list of characters met (recent ones in full, old ones summarised).
  - Outputs: the outcome, suggested actions, `secretInfo`, tracked items and any triggers that fire.
  - A separate Summary AI rewrites the summary from turn 8 and then every 6 turns.
  — [wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works). The wiki names Kimi K2.5 as the summary model — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
- **Mechanics:**
  - **Tracked items** cover skills, inventory and relationships, up to 10,000 characters each.
  - **Triggers** are evaluated at the end of each turn, in list order, and can fire on item values such as "is_exactly" or "at_most".
  - Worlds can set an **objective with victory and defeat conditions**.
  — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/); [wiki: Trigger events](https://infiniteworlds.mywikis.wiki/wiki/Trigger_events)
  - A scripting language, **PawScript**, was added 14 Jul 2026; scripts can only change tracked-item values (per a blog summary) — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/). A community authoring kit offers a schema and validator — [IW-Builder GitHub](https://github.com/IW-Builder/IW-Builder.github.io)
- **Steering:** **Storyteller Mode** shows the hidden fields (secretInfo, tracked items) and adds a box for a strong directive for the next turn. Models can be switched mid-game — [wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works); [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
- **Media:** An illustration every turn, about 3–5 credits per image. No voice found — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
- **Models (Oct 2026):** 14 storytellers routed via OpenRouter, including Hermes 3 405B, Claude Haiku 4.5, Sonnet 4.5 and Opus 4.6, GPT-4.1, Gemini 2.5/3.1 Pro and a custom "Dolphin" — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
- **Money and retention:**
  - No subscription; credit packs only. Free turns: 1–3 per model per day, 3 a day at most. About 30–60 credits a turn on cheap models, 150+ on the dearest.
  - Creator economy: referrers earn 3% of a referred player's spending. World authors earn 10% of spending in their world (5% for a world they shared but did not make). At 50,000+ bonus credits, $50 can be cashed out via PayPal.
  — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
  - Share links on community worlds always point to the latest published version — [wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
- **Access:** 18+, email account — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)

#### Talefy (AIceberg Labs) — web, iOS, Android
- **Start:**
  - A library of about 200 community stories by genre, each with a hover preview animation.
  - "Create your own": characters (appearance, age, personality, communication style), category, tone, at least one **story milestone**, and an age rating (0+/13+/18+). An AI-generated setup costs 20 coins.
  — [DreamGen hands-on, tested 24 Mar 2026, publ. 2 Apr 2026](https://dreamgen.com/blog/articles/talefy-ai-review)
- **Movement:** **Four narrative choices** per step, or a custom command. Steps cannot be edited, deleted or regenerated once sent. Replies take about 10 s — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)
- **Media:** Scene illustrations; a custom image costs 5 coins — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review). The iOS version notes list text-to-speech, speech-to-text, **series and episodes**, AI story creation, on-demand images and a Character Marketplace — [App Store, read Nov 2026](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435). DreamGen said in Mar 2026 that TTS was "not available", so this conflicts with the version notes; TTS may be newer or app-only.
- **Money:**
  - The free tier locks after about 5 story steps.
  - Spark $29.99/week ($9.99 first week, 1,000 coins); Flame $61.99/month (3,000 coins); Passion $99.99 for 3 months (8,000 coins). Prices are often discounted.
  - Daily login gives 30–90 coins; leaving a review gives 10 coins.
  — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)
  - iOS in-app purchases: Premium $19.99–$46.99; 165/475/855 "Taleys" for $1.99/$5.99/$10.99 — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
- **Scale:**
  - iOS 3.5★ from 102 ratings, 18+, v1.48 (16 Aug) — [App Store, Nov 2026](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
  - Google Play 2.7★ (130+ reviews, 10k+ downloads) — [WeavAI, 17 Jul 2026](https://weavai.app/blog/en/2026/07/17/talefy-ai-review-2026-is-it-worth-it/)
  - Google Play 2.6★ (110) and iOS 3.4★ (86); Discord about 700 members — [DreamGen, Apr 2026](https://dreamgen.com/blog/articles/talefy-ai-review)

#### Dreamily (ColorfulClouds Technology) — iOS/Android story co-writer
- **Features:**
  - Three options offered for the next plot point, with an adjustable length for the AI's suggested sentences.
  - Writing models: General, Romance, Fantasy, Pure Love.
  - World-building: story background, entries for characters and objects, and relationships between characters; the app "will remember your world".
  - v2.9.0 added picking a character for roleplay.
  - A shareable story image, Discover search, auto-intros in exploration, and "Recently Deleted" recovery.
  - Free with subscriptions and word-count packs.
  — [App Store listing (version notes undated)](https://apps.apple.com/app/id1568683439)
- **Scale:** iOS 3.7★ from 463 ratings on the main storefront; about 27.1K installs and 542 ratings (tracker estimate) — [App Store via search](https://apps.apple.com/app/id1568683439); [AppGoblin](https://appgoblin.info/apps/1568683439)

#### Other popular titles worth comparing (2025–2026)
- **Character.AI Stories** (launched 25–26 Nov 2025, when under-18s lost open chat):
  - A "visual, narrative-first format". Pick 2–3 characters and a genre, then write a premise or have one generated.
  - Players make frequent choices on branching paths and can replay for different outcomes.
  — [Engadget, 26 Nov 2025](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html); [TechCrunch, 25 Nov 2025](https://techcrunch.com/2025/11/25/character-ai-will-offer-interactive-stories-to-kids-instead-of-open-ended-chat)
  - Alternate endings can be shared to the Feed — [TechRadar](https://www.techradar.com/ai-platforms-assistants/character-ai-launches-stories-to-keep-teens-engaged-as-it-scales-back-open-ended-chat-for-under-18s)
- **Hidden Door** (browser, early access since Aug 2025):
  - Play in licensed or classic fiction worlds (Pride and Prejudice, Wizard of Oz, The Crow; Dracula and others added for Halloween 2025). An omniscient Narrator runs the story and the player creates a character.
  - When a player is stuck, **example actions appear as cards**. Characters show stats (energy, attributes, location).
  - **Collectible cards** (characters, items, locations, stories) form a deck. Finishing a story unlocks cards that can be reused across stories and shared. Select worlds are free.
  — [GamesBeat, 19 Oct 2025](https://gamesbeat.com/hidden-door-has-halloween-games-for-adults-who-love-fan-fiction/); [RightsTech, Aug 2025](https://rightstech.com/2025/08/new-ai-driven-role-playing-platform-launches-with-plans-to-gamify-fan-fiction/)
- **Friends & Fables** (AI GM "Franz", D&D-like):
  - 5e-style character sheets and turn-based combat. The GM tracks HP, inventory and conditions automatically. Quests, world maps, battlemaps with tokens, and a world-building suite with a long-term lore system. Image generation; TTS on paid plans.
  - Campaigns take 3 players on Free up to 6 on Legend.
  - Pricing (late 2025): Free gives 5–25 AI turns/day; Starter $19.95, Pro $29.95, Legend $39.95/month. When one player subscribes, the friends they invite play free.
  — [Friends & Fables comparison, 4 Dec 2025](https://fables.gg/blog/ai-game-master-vs-friends--fables-plan--feature-comparison); [F&F search summary](https://fables.gg/patch-notes/franz-20-working-context-lore-improved-planning-and-more)
  - The "ACE" engine name was retired; everything is now "Franz" — [F&F patch notes](https://fables.gg/patch-notes/franz-20-working-context-lore-improved-planning-and-more)

### Inferences
- **Copied features:**
  - AI Dungeon's Do/Say/Story split is now generic: NovelAI's Text Adventure uses the same three verbs and adds `!` and `>`.
  - Trigger-keyed lore (AI Dungeon Story Cards, NovelAI Lorebook, Dreamily entries, Friends & Fables lore) is the standard memory pattern. NovelAI's key logic (regex, AND, cascading) is the most advanced version.
  - "Suggested actions plus free text" (Infinite Worlds, Talefy, Dreamily, Hidden Door cards, Voyage's stuck helper) has become the default answer to the blank-page problem.
- **The newest wave keeps state outside the prose:** Voyage's World Engine, Infinite Worlds' tracked items and triggers, Friends & Fables' sheets and HP, and Hidden Door's stats and cards all store numbers and facts the model cannot casually overrule. Latitude building Voyage as a separate product, rather than adding stats to AI Dungeon, suggests it believed the prose-only engine could not carry them.
- **Choice-tap apps (Talefy, Character.AI Stories) are closest to a branching video novel:** a preset plot with milestones, 3–4 choices and illustrations. They are also the most criticised for railroading and weak memory.

### Gaps
- AI Dungeon's 2025–26 changelog pages would not load (404/403), so I could not confirm current story-start tools (a character creator, a "story generator", Auto Cards as an official feature) or any achievements system.
- No official 2026 AI Dungeon MAU or revenue. AppGoblin's ~50K MAU and <$10K/month are Android-only estimates and look far below Latitude's "millions" framing.
- A secondary site reports that AI Dungeon shares new accounts' story text for training by default from 28 Sep 2026; I could not verify this from an official source.
- No user, download or revenue numbers found for NovelAI (browser-only, so no store data) or Infinite Worlds.
- Voyage iOS rating and count were not retrieved.
- The Dreamily Google Play listing was not found; its version notes carry no dates.

---

## Q1. Which input and steering tools do players actually use and praise, and which are confusing?

### Takeaway
The steering tools players praise are the cheap, reversible ones: Retry, the retry stack, Undo/Erase, rewind and direct text edits. Visible choices plus free text are the friendliest way to move a story. The confusing part is the layered memory panel: AI Dungeon has six "Plot Components" and NovelAI has Memory, Author's Note, Lorebook and biases. Apps that offer no rewind or regenerate (Talefy) draw the sharpest complaints.

### Cited Findings
- **AI Dungeon reversibility:**
  - Retry builds a "Retry Stack" to choose from; Erase can itself be undone; Restore recovers removed actions — [AI Dungeon help: How to play](https://help.aidungeon.com/faq/how-to-play)
  - "Erase to Here" was moved to a slash command (`/eth`) in the "Phoenix" version — [help: Erase to Here](https://help.aidungeon.io/faq/what-is-erase-to-here)
  - The iOS listing sells "rewind decisions" as a headline feature — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
- **AI Dungeon friction:**
  - A Feb 2025 Reddit thread reported "when I edit an action, all the buttons below disappear" — [r/AIDungeon mirror, Feb 2025](https://axebps-redlib.hf.space/r/AIDungeon/comments/1ijc4ok/editing_text_makes_continueretryerase_buttons)
  - An iOS reviewer (31 Mar 2025) wanted control over the automatic memory, which "fills up with minor story details" (paraphrased) — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
- **Too many memory layers:**
  - AI Dungeon's official guide explains context management by token tiers. It says the components "can be used in many ways" but gives no recommended usage per component — [New Player Guide](https://help.aidungeon.com/new-player-guide)
  - Community advice sends main-character facts to Plot Essentials, but notes some cards (e.g. houses) "can be hard to trigger" — [r/AIDungeon mirror](https://reddit.birdcat.cafe/r/AIDungeon/comments/1kkngph/what_makes_for_a_good_scenario_setup)
  - The "why your cards never appear" problem has its own guide — [RoboRhythms, Auto-Cards](https://www.roborhythms.com/?p=35926)
- **NovelAI:**
  - Reviewers call memory, Author's Note, Lorebook and generation settings "powerful but intimidating" for writers used to a chat box; mastering Lorebooks and biases takes technical effort — [search summary of 2026 NovelAI reviews](https://shakespeareai.net/blog/novelai-review-2026)
  - The same 2026 review calls the Lorebook the feature it would transplant everywhere: "Nothing else comes close for managing fictional world information." — [ShakespeareAI, 2026](https://shakespeareai.net/blog/novelai-review-2026)
- **NovelAI power-user input:** parser shortcuts (`l`, `i`, `x`, directions) and wildcards (`*`, `!`, `?`) — [NovelAI docs](https://docs.novelai.net/en/text/textadventure)
- **Suggested actions:**
  - Infinite Worlds offered three options plus a custom action from launch — [Decrypt, Feb 2024](https://decrypt.co/217340/infinite-worlds-generative-ai-text-adventure-game)
  - Hidden Door shows example actions as cards when the player is stuck — [GamesBeat, Oct 2025](https://gamesbeat.com/hidden-door-has-halloween-games-for-adults-who-love-fan-fiction/)
  - Voyage's helper can suggest actions or skip ahead when players are stuck — [TechCrunch, Apr 2026](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)
- **Infinite Worlds director tool:** Storyteller Mode shows hidden state and accepts a strong one-turn directive — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
- **Talefy:**
  - Players can't edit, delete or regenerate a step, so a disliked path means starting over — [DreamGen, Apr 2026](https://dreamgen.com/blog/articles/talefy-ai-review)
  - iOS reviewers still praise the choice format ("it feels like my choices matter") and call the voice-over natural — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
  - One iOS reviewer said their own written decisions sometimes break continuity — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
- **Voyage input complaints:** The narrator cleans up typed dialogue and moves the character in small unrequested ways. Deception can be misread — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
- **Tone and genre controls:**
  - AI Dungeon's Author's Note sets "style, themes, and pacing" — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
  - Dreamily has genre models (General/Romance/Fantasy/Pure Love) — [App Store](https://apps.apple.com/app/id1568683439)
  - Talefy has narrative styles (cinematic drama, fast-paced adventure) — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
  - Voyage has DM personalities from cozy to hardcore — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)

### Inferences
- **Reversibility:** One-tap undo and regenerate is the most valued steering tool across the field. Removing it (Talefy) turns every AI misstep into a restart and is a top complaint.
- **Front-of-house vs back-of-house:** Tone controls framed as a persona the player picks (Voyage DM personalities, Dreamily genre models) are easier to grasp than free-text Author's Notes. The free-text notes are powerful but only power users use them well.
- **Stuck helpers:** "Suggested actions when stuck" is converging as a fix for blank-page fatigue: cards, three options, a skip-ahead helper.

### Gaps
- No usage telemetry (e.g. share of players who touch Author's Note or Story Cards) was published by any vendor.
- Direct Reddit threads could not be fetched; sentiment is from mirrors and summaries.

---

## Q2. How does each keep a long story coherent (memory), and what breaks?

### Takeaway
Every product uses some mix of five tools: (1) a rolling verbatim window, (2) always-on pinned facts, (3) keyword-triggered lore, (4) AI-written summaries or memories, and (5) structured state outside the prose (stats, HP, tracked items). Only (5) reliably survives long play. Everything that lives in text drifts: forgotten facts, resurrected characters, wrong names, repetition. Small context on free tiers (4k on AI Dungeon) makes it worse.

### Cited Findings
- **AI Dungeon:**
  - Context runs from 4k (free) to 32k tokens, with 25–800 Memory Bank slots by tier — [DungeonsDeep, Jul 2026 pricing](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
  - Plot Essentials are always in context. Story Cards are triggered and capped at 25% of the leftover context. Memory Bank condenses chunks of the story and picks the most relevant. Story Summary needs Auto Summarization — [help: Plot Components](https://help.aidungeon.com/faq/plot-components); [New Player Guide](https://help.aidungeon.com/new-player-guide)
  - The oldest text is trimmed once context fills — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
- **What breaks in AI Dungeon:**
  - It "hallucinates past events, sometimes brings back dead characters, and loses spatial and plot logic as the context fills" (paraphrase of Arcanum, 2026) — [Arcanum](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
  - DreamGen's 12+ hours of testing found that even paid, larger-context models missed plot points (as cited by DungeonsDeep) — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
  - Google Play low-star reviews put repetition and memory loss behind only bugs, crashes and login problems (Kimola analysis; the page now returns 410, figures via search snippet) — [Kimola](https://kimola.com/reports/ai-dungeon-feedback-report-unlock-user-insights-google-play-en-144455)
  - A 2021 iOS review reported World Info entries "forcibly deleting" — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
- **NovelAI:**
  - Lorebook keys support regex, AND, a Search Range up to 10,000 and cascading activation — [docs: Lorebook](https://docs.novelai.net/en/text/lorebook)
  - Author's Note sits late in the context — [docs: Story Settings](https://docs.novelai.net/en/text/editor/storysettings)
  - Opus context is 28,672 tokens; Xialong has an 8,192 rollover — [docs: Subscription](https://docs.novelai.net/en/subscription); [docs: Models](https://docs.novelai.net/en/text/models)
  - G2 users still report it "loops plot points or forgets context" (via search summary) — [G2](https://www.g2.com/products/novelai/reviews)
- **Infinite Worlds:**
  - Each turn sends the last 2–8 turns verbatim, a rolling summary rewritten from turn 8 and then every 6 turns, and a character list that summarises characters not seen recently — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
  - State lives in tracked items (up to 10,000 characters each) and a hidden `secretInfo` field — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
  - The wiki says the AI forgets because the model makes mistakes and the summary loses information. Cheaper models misremember or ignore instructions — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
- **Voyage:**
  - HP, position and death are kept as game state. NPCs remember promises and betrayals — [Arcanum vs](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/); [AppGoblin store copy](https://appgoblin.info/apps/io.voyage)
  - Hands-on: a planted fact was recalled over a long campaign, and continuity slipped only "once or twice". NPCs did not drift into one voice — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
  - But inventory and equipment "still misbehave" — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
  - Latitude's Heroes Dev Log #11 is titled "Fulfilling on the Promise of Memory" (contents not retrievable) — [Latitude](https://latitude.io/news/11)
- **Talefy:**
  - Forgot a planted sunflower allergy by about step 20. Swapped a planted item for one never mentioned. Used a wrong character name. Let a character know something only another character knew. The article's own summary contradicts itself on memory — [DreamGen, Apr 2026](https://dreamgen.com/blog/articles/talefy-ai-review)
  - iOS reviewers say the AI ignores corrections or stated rules — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
- **Friends & Fables:** a long-term lore system the AI reads during play, long-term memories on the free tier, and automatic HP, inventory and condition tracking — [F&F, Dec 2025](https://fables.gg/blog/ai-game-master-vs-friends--fables-plan--feature-comparison)
- **Dreamily:** World-building entries for characters, objects and relationships, which the app says it will "remember" — [App Store](https://apps.apple.com/app/id1568683439)

### Inferences
- **What lasts:** Facts that matter mechanically (alive or dead, HP, items, who knows what) hold up best when stored as data and fed back each turn. Voyage and Infinite Worlds fail less on exactly those facts than AI Dungeon or Talefy.
- **Summaries drift:** Summaries written by another AI cause a drift of their own (Infinite Worlds' wiki admits this), so a summary works as a crutch, not a source of truth.
- **Character knowledge:** Who-knows-what leaks (Talefy) show that per-character knowledge needs its own tracking. A single shared story memory is not enough.

### Gaps
- No vendor published a long-session memory benchmark. The evidence is hands-on tests (DreamGen, Arcanum) and store reviews.
- NovelAI coherence complaints from 2026 specifically about Xialong were not found.

---

## Q3. What game mechanics make open-ended text stories feel like a game rather than a chat?

### Takeaway
The mechanics that create stakes all share one property: the model cannot talk its way out of them. These are skill checks against stats, numeric HP and permadeath (Voyage), objectives with victory and defeat conditions plus rule-driven triggers (Infinite Worlds), tracked inventory, conditions and turn-based combat (Friends & Fables), and collectible cards unlocked by finishing stories (Hidden Door). AI Dungeon deliberately has none of these. Its sharpest critique is that the AI is "infinitely persuadable", so nothing the player does really matters.

### Cited Findings
- **AI Dungeon:** "No mechanics by design"; success "feels identical to the AI simply agreeing with you" (Arcanum's paraphrase of a player complaint) — [Arcanum, 2026](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/). Scripts can simulate dice and generate Story Cards, as add-ons from creators — [New Player Guide](https://help.aidungeon.com/new-player-guide)
- **Voyage:**
  - Skill checks against stats, numeric HP, permadeath, and a new character inheriting the world's consequences — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
  - Abilities unlocked by bosses and quests, leveling systems, combat challenges, main quests and villains set by creators. NPC grudges ("become a rival later") — [TechCrunch, Apr 2026](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/)
  - Combat is "hard", and parties that overreach get wiped — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
- **Infinite Worlds:** Objectives with victory and defeat conditions; tracked skills, inventory and relationships; end-of-turn triggers that change the instructions when events happen; PawScript for rules (Jul 2026) — [Arcanum, Oct 2026](https://arcanumrpgs.com/blog/infinite-worlds/); [wiki: Trigger events](https://infiniteworlds.mywikis.wiki/wiki/Trigger_events)
- **Friends & Fables:** 5e-style sheets, turn-based combat, automatic HP, inventory and conditions, quests, world maps, battlemaps with tokens and movement — [F&F, Dec 2025](https://fables.gg/blog/ai-game-master-vs-friends--fables-plan--feature-comparison)
- **Hidden Door:** Visible character stats (energy, attributes, location). A collectible deck of characters, items, locations and stories. Finishing a story unlocks cards that carry into other stories and can be shared — [GamesBeat, Oct 2025](https://gamesbeat.com/hidden-door-has-halloween-games-for-adults-who-love-fan-fiction/)
- **NovelAI:** Only classic parser verbs (`i` inventory, `l` look, `x` examine, directions); no enforced state — [docs](https://docs.novelai.net/en/text/textadventure)
- **Talefy:** Creator-set **story milestones**; series and episodes — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review); [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
- **Character.AI Stories:** Branching paths, frequent choices, replay for different outcomes — [Engadget, Nov 2025](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html)
- **Retention layers:**
  - AI Dungeon: Daily Login Rewards pay Scales — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
  - Talefy: daily login pays 30–90 coins — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)
  - Infinite Worlds: daily free turns and creator revenue share — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
  - Friends & Fables: friends play free with one subscriber — [F&F](https://fables.gg/blog/ai-game-master-vs-friends--fables-plan--feature-comparison)
- **Not everyone wants rules:** Some players want zero mechanical pushback, while others find that a lack of stakes makes choices feel meaningless — [Arcanum vs](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)

### Inferences
- **Three ingredients recur:** (a) a visible goal or win/lose condition, (b) state the narrator must respect (stats, HP, items, NPC attitudes), and (c) something collected or unlocked that persists beyond one session (abilities, cards, a world shaped by a dead character's actions).
- **Discoveries as collectibles:** Hidden Door's "complete a story → unlock a card" loop is the clearest example of turning discoveries into collectibles in a text format.
- **Difficulty as a persona:** Voyage's DM personalities let one ruleset serve players who want stakes and players who don't.

### Gaps
- No product publishes achievement or badge systems that I could verify. AI Dungeon achievements were not found.
- No retention or engagement data compares rule-based and rule-free modes.

---

## Q4. Endless vs ending: how do they handle arcs, chapters and "what do I do now" fatigue?

### Takeaway
AI Dungeon and NovelAI are endless by default and leave arcs to the player, which leads to drift and stories that never end. The newer designs add structure in four ways: authored goals with victory and defeat conditions (Infinite Worlds), creator main quests and villains plus permadeath "runs" (Voyage), milestones and series/episodes (Talefy), and short branching stories built to be replayed for other endings (Character.AI Stories, Hidden Door). The fixes for fatigue are suggested actions, example-action cards and a skip-ahead helper.

### Cited Findings
- **AI Dungeon endlessness:**
  - A Reddit user with about 2,100 actions over seven months reported "hiccups and repeats" and trouble reaching an ending (as cited by DungeonsDeep) — [DungeonsDeep, 2026](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)
  - The story bends around any failure, so "nothing the player does really matters" (Arcanum's summary of complaints) — [Arcanum vs](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
- **Voyage:** Creators set main quests and villains. When players get stuck, the helper suggests actions or skips ahead — [TechCrunch](https://techcrunch.com/2026/04/21/voyage-is-an-ai-rpg-platform-for-creating-custom-gaming-worlds-with-ai-generated-npc-interactions/). Permadeath ends a run, and the world carries on for the next character — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
- **Infinite Worlds:**
  - Objective plus victory and defeat conditions per world — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
  - On save and return, players land on the latest turn of their most recent world — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
  - The wiki recommends editing worlds for "linear stories" — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
- **Talefy:**
  - At least one story milestone per created story — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)
  - Series and episodes appear in the iOS version notes — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
  - The cost of strong arcs: "heavy narrative railroading" back to the preset plot even after the player declined it — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review); WeavAI calls it a "disobedient plot" — [WeavAI, Jul 2026](https://weavai.app/blog/en/2026/07/17/talefy-ai-review-2026-is-it-worth-it/)
- **Character.AI Stories:** Built for replay; branching gives different outcomes — [Engadget](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html). Alternate endings can be shared to the Feed — [TechRadar](https://www.techradar.com/ai-platforms-assistants/character-ai-launches-stories-to-keep-teens-engaged-as-it-scales-back-open-ended-chat-for-under-18s)
- **Hidden Door:** Stories complete and unlock cards. Example-action cards appear when stuck — [GamesBeat](https://gamesbeat.com/hidden-door-has-halloween-games-for-adults-who-love-fan-fiction/)
- **Pacing knob:** AI Dungeon's Author's Note explicitly controls pacing — [glossary](https://help.aidungeon.com/faq/how-do-i-know-what-everything-means-in-ai-dungeon)
- **Dreamily:** offers three next-plot-point options at every step — [App Store](https://apps.apple.com/app/id1568683439)

### Inferences
- **The tension:** Products that guarantee an arc (Talefy) override player intent. Products that honour intent (AI Dungeon) never land an arc. The middle path is authored goals and win/lose states plus free action inside them (Infinite Worlds, Voyage).
- **What a finished story should give:** Something to keep (a card, a shareable ending, a world changed by a dead character) and a reason to start again (replay for another ending).

### Gaps
- No product publishes average session length or completion rates.
- Whether AI Dungeon has any built-in "chapter" or ending feature in 2026 could not be confirmed.

---

## Q5. Top player complaints per product (with short quotes and sources)

### Takeaway
The complaint patterns differ by family:
- **AI Dungeon:** memory drift and repetition, credit confusion, no stakes, app bugs.
- **NovelAI:** learning curve, cost, no mobile app.
- **Infinite Worlds:** forgetting, unpredictable credit cost, slow or weak models, crude moderation.
- **Talefy:** railroading, crashes and lost progress, an aggressive paywall, weak memory.
- **Voyage:** inventory bugs and a narrator that edits the player's words.

### Cited Findings

**AI Dungeon**
1. **Memory drift and repetition:** "hiccups and repeats" — [DungeonsDeep citing Reddit, 2026](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026). Low-star Google Play reviews rank memory loss and repetition next after bugs — [Kimola via search](https://kimola.com/reports/ai-dungeon-feedback-report-unlock-user-insights-google-play-en-144455)
2. **No stakes:** the AI is "infinitely persuadable" — [Arcanum, 2026](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
3. **Credits and pricing hard to predict:** credit use depends on model and response length; text and images share one pool — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026); [RoleForge](https://roleforge.ai/blog/best-ai-dungeon-alternatives-2026/). The $49.99 Mythic tier and tier changes recur as gripes — [Companionwise](https://companionwise.com/reviews/ai-dungeon/)
4. **Bugs and UI:** "when I edit an action, all the buttons below disappear" — [Reddit mirror, Feb 2025](https://axebps-redlib.hf.space/r/AIDungeon/comments/1ijc4ok/editing_text_makes_continueretryerase_buttons). Text goes invisible after switching apps — [App Store review, 31 Mar 2025](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416). Recent sentiment cites loading failures and softlocks (third-party AI summary, low reliability) — [AppGoblin/aggregators via search](https://appgoblin.info/apps/com.aidungeon)
5. **The AI acts for the player or breaks the setting:** it takes actions for the player's character unasked — [RoleForge](https://roleforge.ai/blog/best-ai-dungeon-alternatives-2026/); modern guns show up in a medieval setting (2020 iOS review) — [App Store](https://apps.apple.com/us/app/ai-dungeon-rpg-story-maker/id1491268416)
- **Legacy trust issue:** the 2021 moderation controversy. Current policy: unpublished content isn't moderated; published content is — [DungeonsDeep](https://dungeonsdeep.ai/blog/ai-dungeon-review-2026)

**NovelAI**
1. **Learning curve:** settings are "powerful but intimidating" — [2026 review summary](https://shakespeareai.net/blog/novelai-review-2026)
2. **Cost:** "subscription tiers get expensive for heavy users" — [G2 via search](https://www.g2.com/products/novelai/reviews)
3. **Limited trial:** "the free trial is very limited" (50 text generations per docs) — [G2 via search](https://www.g2.com/products/novelai/reviews); [docs](https://docs.novelai.net/en/subscription)
4. **Loops and forgetting:** "loops plot points or forgets context" — [G2 via search](https://www.g2.com/products/novelai/reviews)
5. **No mobile app (browser-only)** — [review aggregators via search](https://www.capterra.com/p/10014775/NovelAI/)

**Infinite Worlds**
1. **Memory loss:** the summary loses information and cheap models misremember — [Arcanum, Oct 2026](https://arcanumrpgs.com/blog/infinite-worlds/)
2. **Unpredictable cost:** per-turn cost is "highly variable and impossible to predict without testing" — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)
3. **Model trade-offs:** Smilodon is wordy and expensive; Caracal can take over a minute per turn; Leopard over-weights skill tests — [Arcanum](https://arcanumrpgs.com/blog/infinite-worlds/)
4. **Moderation:** "not terribly smart" — [Arcanum quoting the wiki](https://arcanumrpgs.com/blog/infinite-worlds/)
5. **Site bugs:** favourites don't save reliably; authors locked out of editing their own worlds — [IW wiki](https://infiniteworlds.mywikis.wiki/wiki/How_Infinite_Worlds_works)

**Talefy**
1. **Railroading:** "heavy narrative railroading" — [DreamGen, Apr 2026](https://dreamgen.com/blog/articles/talefy-ai-review); "disobedient plot" — [WeavAI, Jul 2026](https://weavai.app/blog/en/2026/07/17/talefy-ai-review-2026-is-it-worth-it/)
2. **Crashes, freezes and lost progress:** the most common iOS complaint — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435); [WeavAI](https://weavai.app/blog/en/2026/07/17/talefy-ai-review-2026-is-it-worth-it/)
3. **Paywall:** locked after about 5 free steps; weekly plan $29.99 — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review); a user could not renew Premium in the app — [App Store](https://apps.apple.com/us/app/talefy-novels-ai-story-games/id6504186435)
4. **Memory and continuity:** forgot an allergy, wrong names, leaked knowledge — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)
5. **No edit or regenerate; slow replies (~10 s); images that don't match the story** — [DreamGen](https://dreamgen.com/blog/articles/talefy-ai-review)

**Voyage (open beta)**
1. **Inventory and equipment "still misbehave"** — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
2. **The narrator rewrites the player's dialogue and moves the character unasked; deception is misread** — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
3. **The world editor is limited to Latitude's ruleset** — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)
4. **Memory tiers are opaque:** the top tiers sell "enhanced"/"max" memory with no numbers — [Arcanum vs](https://arcanumrpgs.com/blog/voyage-vs-ai-dungeon/)
5. **Free tier is only a limited solo demo** — [Arcanum review](https://arcanumrpgs.com/blog/voyage-review/)

**Dreamily**
- Reviews are mixed: one user felt the AI had got worse recently, another praised the world-building tools (paraphrased; small sample) — [App Store via search](https://apps.apple.com/app/id1568683439)

### Inferences
- **Memory and repetition** is the one complaint shared by every prose-led product. Mechanics-led products move the complaints to *bugs in the mechanics* (inventory) rather than *forgetting*, which players seem to forgive more easily (Voyage scored highest at Arcanum).
- **Paywall placement matters:** Talefy blocks after 5 steps with weekly billing, and it has the worst ratings in the set (2.6–2.7★ on Google Play). AI Dungeon's unlimited free tier on small models keeps its rating around 4.0–4.4★.

### Gaps
- I could not do a direct, dated Reddit sample (r/AIDungeon, r/NovelAi) because Reddit blocked fetching. The top-5 lists rely on store reviews, hands-on reviews and third-party summaries, several of which come from competitors (DungeonsDeep, RoleForge, Arcanum's own AI-RPG interests). Treat the ranking order as approximate.
- Dreamily and Character.AI Stories lack enough public complaint data for a top-5.
