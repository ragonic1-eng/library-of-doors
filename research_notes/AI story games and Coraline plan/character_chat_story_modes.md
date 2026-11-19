# Character-chat and AI companion apps: story/scene modes and gameplay modules (as of 20 Nov 2026)

Method note: built only from public pages: official blogs, press, third-party store trackers and review sites, and Reddit threads as reported by press. No sign-in and no accounts were made. Apple App Store pages returned HTTP 404 to the fetch tool for PolyBuzz, Linky and Talkie, and the Google Play page returned no body, so store-listing details come from secondary trackers. Many 2026 details come from RoboRhythms, an affiliate review blog that is detailed but secondary; they are marked "(secondary)". FlowGPT/Kaon apps are excluded as instructed.

Big context changes since 2025 that a designer should know:
- Character.AI filed Chapter 11 on 12 Oct 2026. Disney is the $20M stalking-horse bidder for a non-exclusive IP licence, and the sale is targeted for late Nov or early Dec 2026.
- Under-18 open-ended chat was removed on Character.AI (25 Nov 2025) and moved to read-only "Viewing Mode" on PolyBuzz (from 31 Dec 2025 in some regions).
- The PolyBuzz iOS app vanished from 17 App Store storefronts in Oct 2026. Talkie has been in and out of both stores since Dec 2024.
- Talkie retired its gacha entry points in Sep 2026, and PolyBuzz removed its Webtoon comic maker on about 23 Oct 2026.

---

## Key Question 0 (objective): What modules does each app use? App-by-app inventory

### Takeaway
Every major app starts from a character card with a greeting or hook line and is chat-first. The 2025-26 trend is to add (a) guided, choice-driven formats for minors or casual players (C.AI Stories, Books, microdramas), (b) tap-to-generate pictures and short animations rationed by currency, and (c) relationship-level gates (Linky bond levels, Grok affection) that unlock voice, outfits or cards. Collection systems (cards, galleries) exist but are being cut back (Talkie gacha retired Sep 2026; PolyBuzz Webtoon removed Oct 2026).

### Cited Findings

#### Character.AI (c.ai)
- **Scale:** About 20M MAU and an average of about 80 minutes per day per user, per CEO Karandeep Anand. Half of users are women, and most are Gen Z or younger. — [The Decoder, 18 Aug 2025](https://the-decoder.com/character-ai-keeps-young-people-glued-to-their-smartphones-for-an-average-of-80-minutes-a-day/). Other reports of the same remarks say 75 min/day. — [CO/AI](https://getcoai.com/news/character-ai-pivots-from-agi-to-entertainment-with-20m-monthly-users/) (conflict noted)
- **Web traffic (weak aggregator):** About 151M monthly visits in Sep 2026, down from about 166M in Jul 2026. — [Autobound signal page](https://www.autobound.ai/companies/character-ai/signals/character-ai-received-151m-monthly-visits-with-traffic-d0246f23)
- **Finances and bankruptcy:** Chapter 11 filed 12 Oct 2026, with an operating loss of about $8-9M per month (CEO sworn statement). The app stays online, users can export chats, and the platform will be shut down if no buyer keeps it running. — [Decrypt, Oct 2026](https://decrypt.co/380894/character-ai-bankruptcy-disney-users-grief-resources). The court approved bidding procedures on 4 Nov 2026. — [c.ai blog index, 5 Nov 2026](https://blog.character.ai/)
- **Under-18 changes:** Announced 29 Oct 2025: open-ended chat for under-18s ends by 25 Nov 2025. Teen chat time was capped at 2 hours/day during the transition, ramping down to zero. Age assurance uses an in-house behavioural model plus Persona, with face or ID checks as fallback. — [TechCrunch, 29 Oct 2025](https://techcrunch.com/2025/10/29/character-ai-is-killing-the-chatbot-experience-for-minors/); [Fortune, 29 Oct 2025](https://fortune.com/2025/10/29/character-ai-ban-children-teens-chatbots-regulatory-pressure-age-verification-online-harms)
  - Anand: "We're not shutting down the app for under 18s". He called creative formats "the big bet we're making to bring back under 18s". — [TechCrunch, 29 Oct 2025](https://techcrunch.com/2025/10/29/character-ai-is-killing-the-chatbot-experience-for-minors/)
  - Under-18s keep Feed, Imagine, AvatarFX, Streams and Stories. — [TechRadar, Nov 2025](https://www.techradar.com/ai-platforms-assistants/character-ai-launches-stories-to-keep-teens-engaged-as-it-scales-back-open-ended-chat-for-under-18s)
- **Stories (launched 25 Nov 2025):**
  - Setup: the player picks 2-3 characters and a genre, then writes a premise or has one auto-generated. The AI narrates, and the player steers by choosing at branch points. Choices are asked "frequently", stories are replayable for other outcomes, and there is no open back-and-forth chat. — [Engadget, 26 Nov 2025](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html)
  - Described as "visual-first, multi-path". Players can compare adventures with friends and share stories on Feed. — [Blockchain.News, 25 Nov 2025](https://blockchain.news/news/character-ai-launches-stories-interactive-adventures)
  - Secondary reporting says each segment carries an illustration and the story moves through fixed waypoints with three choices. — [search-surfaced coverage incl. TestingCatalog](https://testingcatalog.com/character-ai-stories-beta-introduces-genre-selection-and-path-selection) (secondary; not confirmed on the official post, which could not be fetched)
- **AvatarFX, Scenes, Streams, Feed (announced 2 Jun 2025):**
  - AvatarFX: upload a photo, pick a voice and write the line the character speaks. It reached subscribers in May 2025, then all users could make up to 5 videos/day. — [TechCrunch, 2 Jun 2025](https://techcrunch.com/2025/06/02/chatbot-platform-character-ai-unveils-video-generation-social-feeds)
  - Scenes are "interactive, pre-populated storylines" (mobile only). Streams take a topic plus two characters and generate a conversation between them. Imagine Animated Chats (c.ai+ only) animate a chat for sharing. Creator tools for publishing Scenes were promised for summer 2025. — [TestingCatalog, 4 Jun 2025](https://testingcatalog.com/character-ai-shifts-to-media-rich-platform-with-scenes-and-social-feed)
- **Imagine (pictures on request):**
  - Imagine Message: tap the image icon on a standout character message to render that moment, then swipe through variations. Images can be set as wallpaper, posted to Feed or downloaded.
  - Gallery (18 Mar 2026) gathers every generation in a grid that can be filtered by Persona. c.ai+ members can set an image as the chat background, and the Gallery is planned to hold videos, comics and books later. — [c.ai blog, 18 Mar 2026](https://blog.character.ai/imagine-gallery/)
  - Imagine Animate (20 May 2026) turns an image into a short clip for 20 Charms. The image price fell from 20 to 10 Charms.
  - Charms come from daily quests, weekly multi-bot quests and purchases; c.ai+ does not include Charms.
  - Top Reddit reply: "no one really uses this feature" (263 upvotes); another asked "Genuinely what is the point?" — [RoboRhythms, 22 May 2026](https://www.roborhythms.com/character-ai-imagine-moments-video/) (secondary)
- **Memory and persona:**
  - April 2026: memory now records details such as hairstyle, eye colour and quirks automatically, with a chat notice "whenever a memory is recorded". A "Remember this" action and a Memory Visualization meter (for c.ai+) were announced, plus Lorebook (world entries surfaced by context and carried across chats). — [c.ai blog, 14 Apr 2026](https://blog.character.ai/pipsqueak2-and-more/)
  - 21 May 2026: "Story Memory, Facts, and Memory Usage" announced. 24 Jul 2026: Lorebook beta. — [c.ai blog index p.3](https://blog.character.ai/page/3/)
- **New formats in 2026:**
  - c.ai Labs (4 Feb 2026). — [c.ai blog index p.4](https://blog.character.ai/page/4/)
  - c.ai Books (16 Apr 2026): 20+ Project Gutenberg classics (Alice, Pride and Prejudice, Dracula, Gatsby). The player takes a character's role, can choose actions outside the original plot, and can browse community remixes. — [NewsBytes, Apr 2026](https://www.newsbytesapp.com/news/science/character-ai-launches-books-mode-with-over-20-project-gutenberg-titles/tldr). Free users get a few conversations, and fuller access needs c.ai+ from $9.99/month. — [Real Sound (JP), Apr 2026](https://realsound.jp/tech/2026/04/post-2376070.html)
  - (c.ai) series microdramas (4 Aug 2026): studio-made short vertical episodes; after watching, the player chats with the cast. — [c.ai blog index p.2](https://blog.character.ai/page/2/). Some press date the launch to 9 Jul 2026 (conflict).
  - c.ai Comics (2 Sep 2026). — [c.ai blog index p.2](https://blog.character.ai/page/2/)
  - In-house image models that keep a character visually consistent across styles, scenes and pages (16 Sep 2026). — [c.ai blog index](https://blog.character.ai/)
  - PipSqueak 3 and ShortSqueak free chat styles, plus (c.ai) lite at $4.99/month or $2.49/week (28 Sep 2026). — [Decrypt, Oct 2026](https://decrypt.co/380894/character-ai-bankruptcy-disney-users-grief-resources)
- **Voice:** Character Calls (June 2024) gives two-way real-time voice; users can switch between text and voice mid-chat; free at launch. — [AlternativeTo, Jun 2024](https://alternativeto.net/news/2024/6/character-ai-launches-character-call-for-real-time-multilingual-ai-conversations)
- **Next-action aids:**
  - A Suggested Reply test (July 2024) drafted player replies from the last three messages. — [TestingCatalog, Jul 2024](https://www.testingcatalog.com/character-ai-tests-new-suggested-reply-feature-amid-mixed-feedback.md)
  - Chatbots "can send unprompted messages" (proactive pings). — [TechCrunch, 25 Nov 2025](https://techcrunch.com/2025/11/25/character-ai-will-offer-interactive-stories-to-kids-instead-of-open-ended-chat)

#### Talkie (MiniMax; "Talkie: Creative AI Community" on Android, "Talkie Lab" on iOS)
- **Scale:**
  - About 11M MAU by mid-2024, more than half in the US. By mid-2024 it was 4th among AI apps in US downloads (Sensor Tower), ahead of Character.AI. — [Implicator, 2025](https://www.implicator.ai/the-6-5-billion-bet-that-chinese-ai-can-win-america/)
  - MiniMax's AI-native products averaged 27.6M MAU in Jan-Sep 2025, up from 3.1M in 2023. This is company-wide, not Talkie alone.
  - Talkie/Xingye made 63.7% of MiniMax's 2024 revenue and about 35% of Jan-Sep 2025 revenue. Company revenue was $30.52M in 2024 and $53.44M in Jan-Sep 2025.
  - Paying-user figures conflict (1.39M vs 1.77M). — [Tiger Brokers prospectus analysis](https://www.itiger.com/news/1193826952) (figures conflict across write-ups)
- **Store history:**
  - Removed from the US App Store in Dec 2024, back as "Talkie Lab" in Feb 2025.
  - Pulled from Google Play in Apr-May 2026. New iOS downloads paused in late Aug 2026, back on 14 Sep 2026.
  - Android version 2.61.003 live on 24 Sep 2026. Live in 37 of 40 checked App Store countries on 3 Oct 2026. — [RoboRhythms, Jun/Nov 2026](https://www.roborhythms.com/talkie-ai-not-working/) (secondary)
- **Cards and gacha:** Chatting produces collectible character cards, and the rarest cost gems. — [Aixploria](https://www.aixploria.com/en/?p=35820); [Talkie itch.io page](https://talkieai.itch.io/)
  - The Sep 2026 update removed the "Themed Gacha" entry and the "Story Gacha" button on character pages. Old cards remain under Profile > My Cards.
  - The same update removed Talkie FM creation and dropped Challenge and Bilingual modes for new characters. — [RoboRhythms, 2026](https://www.roborhythms.com/talkie-ai-not-working/) (secondary)
  - Bug report: free gacha draws stuck on "ready in 5 minutes". — [Product Hunt reviews](https://www.producthunt.com/products/talkie-soulful-ai-2/reviews)
- **Monetisation:**
  - Free tier: two active characters, plus ads.
  - Talkie+ costs $9.99/month or $7.99/month billed annually. It removes ads, lifts the character limit and adds voice calls, capped at 10-minute sessions. No refunds. — [RoboRhythms Talkie review, Apr/Nov 2026](https://www.roborhythms.com/talkie-ai-review/)
  - Gems are bought separately from the subscription. — [Aixploria](https://www.aixploria.com/en/?p=35820)
  - A "daily message allowance" exists: an error appears when it runs out. — [RoboRhythms](https://www.roborhythms.com/talkie-ai-not-working/)
- **Web front page (2026):** Each character card shows a portrait, a short bio and chat counts (e.g., 615.1K) with a "Chat Now" button. Some bios carry a labelled "Story" scenario as the hook. There is a Memory tab, a "Create a Talkie" generator and a "Talkie Claw" guide, and Talkie+ is promoted with a 50% offer. — [talkie-ai.com, fetched Nov 2026](https://www.talkie-ai.com/)
- **Model design notes from MiniMax (M2-her, 27 Jan 2026):**
  - Turn counts "drop noticeably after turn 20". Users reject loops and repetitive phrasing, and the model must not act or speak for the user.
  - Users signal pacing by regenerating, especially at turning points such as confessions.
  - A planning agent judges whether a story is progressing, stagnating or repeating, and injects new plot when needed. Narration bridges jumps in time or place (e.g., "Three hours later...").
  - Multi-character shared world state is listed as future work. — [MiniMax news, 27 Jan 2026](https://www.minimax.io/news/a-deep-dive-into-the-minimax-m2-her-2)
- **Complaints:**
  - Community bots are "carbon copies with goofy misspelled bios".
  - Free-tier memory across sessions is limited. — [RoboRhythms, 2026](https://www.roborhythms.com/talkie-ai-review/)
  - A filter message, "Please change your topic", blocks ordinary text; chat bans last 15-60 minutes; character images get blanked as "image violation". — [RoboRhythms, 2026](https://www.roborhythms.com/talkie-ai-not-working/)

#### PolyBuzz (Cloud Whale Interactive; launched 2023 as Poly.AI, renamed Jan 2025)
- **Scale:**
  - 50M+ Google Play downloads; 4.4 stars from about 478K App Store ratings; 4.0 from about 1.18M Google Play reviews; more than 20M mostly user-made characters. — [RoboRhythms, Sep/Nov 2026](https://www.roborhythms.com/what-is-polybuzz/) (secondary; download count undated)
  - PolyBuzz and Chai held the top two spots in worldwide companion-app IAP revenue in Q1 2026. — [DigitalToday citing Sensor Tower, 8 Apr 2026](https://www.digitaltoday.co.kr/en/view/46285/ai-companion-app-revenue-up-30-percent-zeta-tops-growth-ranking)
  - Japan: 75 min/day per user over the past year, second only to zeta. — [Sensor Tower JP, Oct 2026](https://sensortower.com/ja/blog/ai-companion-apps-JP)
- **Store status:** The iOS listing disappeared around 15-17 Oct 2026 in 17 storefronts and was still missing on 9 Nov. Android (update 5 Nov 2026) and the web still work. Under-18s were moved to read-only "Viewing Mode" from 31 Dec 2025 in some regions. — [RoboRhythms, 17 Oct/9 Nov 2026](https://www.roborhythms.com/?p=35909) (secondary; no official reason given)
- **Start:** Character cards hold a name, personality and opening message. The web version imports Character.AI and TavernAI cards. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)
  - Onboarding asks the player to pick interests from a visual grid of archetypes. — [ScreensDesign showcase](https://screensdesign.com/showcase/polybuzz-chat-with-ai-friends)
- **Paid in-chat actions and modes:**
  - "Heart Whisper" (coins) reveals the character's inner thoughts. — [ScreensDesign](https://screensdesign.com/showcase/polybuzz-chat-with-ai-friends)
  - Coins are charged for regenerating and for an "AI inspiration reply" (suggested player reply). — [App Store review surfaced via search](https://apps.apple.com/sg/app/id6449190344) (single review)
  - "Sovereign mode" spends Opals on each message for longer replies: 12 Opals/message at 100%, with 1,000 Opals at $5.90. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)
  - Third-party listings describe Standard, Immersive and Story chat modes, Live Photos and "Moments" image sequences. — [SourceForge listing](https://sourceforge.net/app/polybuzz/iphone/) (unverified)
- **Visual features:**
  - Image generation is free on the web.
  - The Webtoon comic maker, where each panel is a "shot", cut its free allowance from 10 to 5 to 2 comics before it was removed on about 23 Oct 2026; Reels vanished the same week. — [RoboRhythms, 14 Nov 2026](https://www.roborhythms.com/?p=36568)
- **Pricing (US App Store):**
  - Standard: $4.99/week or $9.90/month. Premium: $19.90. Ultimate: $29.90, with a "Permanent Memory Model".
  - Coins: 1,000 for $2.49 up to 20,000 for $19.90. No refunds.
  - Soft paywall with no free trial; upsells appear when changing a background or playing a custom voice. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/); [ScreensDesign](https://screensdesign.com/showcase/polybuzz-chat-with-ai-friends)
- **Complaints:** Memory is "a total illusion", lost after about 40 messages. Sovereign costs climb "without a cap in sight". One review: "$5.90 FOR ONLY 25 MESSAGES". — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)

#### Linky AI (Skywork)
- **Bond levels:** Chatting earns bonding points. Level 2 unlocks custom greetings, level 4 unlocks 5-minute voice calls (premium) and higher tiers unlock exclusive card variants. Cards are collected as bonds grow (gacha-style). — [Fast.io, updated 21 Oct 2026](https://fast.io/resources/linky-ai-review-2026/)
- **Limits:**
  - Free: about 20-30 messages/day with ads after nearly every reply; reviewers call it "unusable".
  - Premium: $17/month or $109/year, ending the day you cancel.
  - Premium memory "sometimes remembers what happened 20 messages ago". — [Fast.io](https://fast.io/resources/linky-ai-review-2026/)
- **Scale:** 22M+ downloads (AppBrain) with 260K in the last 30 days; 4.4 on the App Store; 3.9 on Google Play from 120K reviews; 67% negative sentiment in an NLP pass over 7,435 reviews. — [Fast.io, Oct 2026](https://fast.io/resources/linky-ai-review-2026/)
- **Other:** Avatar styles include 2D, Live2D, pixel and 3D. Reviewers complain images are "too toned down" and that there are no animated videos to collect. — [store-review text surfaced in search; trackers incl. AppFollow](https://apps.appfollow.io/ios/linky-ai-chat-play-connect/6450916631?country=us) (secondary; the exact review page is uncertain)
- **Bug:** Every character calls the user "Alex" regardless of profile. — [Fast.io](https://fast.io/resources/linky-ai-review-2026/)

#### Chai (Chai Research)
- **Revenue:** ARR (self-reported, unaudited) was about $30M in spring 2025, $80M+ in Q1 2026, $100M+ in Jul 2026 and about $120M in Oct 2026, with about 15 staff. — [Dealroom, 2026](https://dealroom.co/news/160910-chai-ai-passes-100m-arr-with-a-team-of-around-15/); [Pulse 2.0, Apr 2026](https://pulse2.com/chai-ai-surpasses-80-million-arr-at-2-4-billion-estimated-valuation/)
- **Users:** The company claims >1M DAU and >10M users in the past 12 months ([Dealroom](https://dealroom.co/news/160910-chai-ai-passes-100m-arr-with-a-team-of-around-15/)). A third-party estimate is about 832K Google Play MAU. — [AppGoblin](https://appgoblin.info/apps/com.Beauchamp.Messenger.external) (conflict)
- **Store status:** The iOS app was reported missing from the App Store in Oct-Nov 2026. — [RoboRhythms](https://www.roborhythms.com/?p=35909) (single source)

#### Grok Companions (xAI)
- **Launch:** 14 Jul 2025, SuperGrok ($30/month), iOS first. Ani (anime) and Rudy (red panda) are 3D animated characters that react in real time, with hearts during flirting. Modes include "Storyteller" and "Unhinged", and NSFW content reportedly unlocks at relationship level 3. — [Decrypt, Jul 2025](https://decrypt.co/330097/artificial-gooning-intelligence-elon-musk-xai-waifu-companions-grok)
- **Affection meter:** Fan guides describe a 5-level meter that moves per interaction, with outfits from about level 3 and special animations at level 5. — [st-hakky guide](https://book.st-hakky.com/en/data-science/grok-companion-mode-likability) (unofficial; details conflict)

#### Kindroid
- **Features:** Live video calls, selfies, short video selfies, group selfies and invite-only "Rooms" group chats/calls with several AIs. — [App Store listing as surfaced in search](https://apps.apple.com/app/id6451038161); price reported at $13.99/month (single secondary source)

#### zeta (Scatter Lab, Korea) and other rising Asian apps
- **zeta (launched Apr 2024):** Players "create characters and continue stories". About 400K monthly downloads in Mar 2026. It ranked #1 in companion revenue growth both quarter on quarter and year on year, and #3 in absolute revenue globally in Q1 2026. — [DigitalToday/Sensor Tower, 8 Apr 2026](https://www.digitaltoday.co.kr/en/view/46285/ai-companion-app-revenue-up-30-percent-zeta-tops-growth-ranking)
- **zeta in Japan:** 2.7M+ downloads and $35M+ IAP (Sep 2025-Aug 2026), each about 2x the next app, and 150+ minutes/day per user, the highest in the category. — [Sensor Tower JP, Oct 2026](https://sensortower.com/ja/blog/ai-companion-apps-JP)
- **Other names:** Charaply (wrtn) and MiraiMind (Hello Group) round out Japan's top apps ([Sensor Tower JP](https://sensortower.com/ja/blog/ai-companion-apps-JP)). Uif, Melting and Lovey Dovey appear in the Q1 2026 growth and revenue top 10 ([DigitalToday](https://www.digitaltoday.co.kr/en/view/46285/ai-companion-app-revenue-up-30-percent-zeta-tops-growth-ranking)).

#### SpicyChat / Janitor AI (only notable story features)
- SpicyChat added group chats for multi-character scenes, lorebooks and 12 languages in Apr 2026, with some features behind the paid tier. — [RoboRhythms, Apr 2026](https://www.roborhythms.com/?p=31097) (secondary)
- a16z's Oct 2026 top-100 list excluded products "primarily designed for NSFW use cases", which would have made up more than 20% of the web traffic list. — [a16z 7th edition, 5 Oct 2026](https://a16z.com/100-gen-ai-apps-7/)

### Inferences
- The genre has split into two loops: (1) open chat with a persistent character (adults, long sessions, monetised by speed, memory and voice) and (2) authored or guided formats (Stories, Books, microdramas, Scenes) that end or have episodes, used for minors, casual players and acquisition. A single-player designer can borrow the guided frame as an on-ramp and keep open chat inside it.
- The fact that cards, gacha and comics were cut back in 2026 by Talkie and PolyBuzz hints those modules cost more (generation, moderation, store risk) than they returned. This is inferred from the removals, not stated by the companies.

### Gaps
- Official Stories post, Scenes creator tools and the Stories/Books/microdrama interfaces could not be read first-hand (blog post bodies were not reachable). The number of choices per beat and whether players can free-type in Stories are unconfirmed.
- Talkie "Mini-Theater" (structured adventures), the outfit system and Pro long-term memory appear only on SEO sites; unverified.
- No first-hand Chai feature description was gathered (Chai is mainly a text chat feed with ads and a paid tier; not verified this session).
- Janitor AI story features ("Immersive Mode", "Project Multiverse") appear only on low-quality SEO pages; not verified.

---

## Key Question 1: Which visual/voice features do players value most, and what do they cost in waiting time?

### Takeaway
The strongest public evidence says long text sessions, not media, drive time spent: text-first zeta leads Japan at 150+ min/day, and C.AI averaged about 80 min/day mostly in text. Voice is the most consistently gated premium feature (calls behind subscriptions or bond levels, capped at 5-10 minutes). On-request pictures are used, but stand-alone animation of pictures drew open derision. No app publishes generation latency figures; instead, waiting and rationing show up as currency costs, daily caps and "waiting rooms" that the subscription skips.

### Cited Findings
- **Text-first engagement:** zeta, a text story co-creation app, logs 150+ min/day per user in Japan, about twice PolyBuzz's 75 min/day. — [Sensor Tower JP, Oct 2026](https://sensortower.com/ja/blog/ai-companion-apps-JP)
- **C.AI time spent:** About 80 min/day average on C.AI. — [The Decoder, Aug 2025](https://the-decoder.com/character-ai-keeps-young-people-glued-to-their-smartphones-for-an-average-of-80-minutes-a-day/)
- **Imagine Animate reception:** 20 Charms per clip; the top comment was "no one really uses this feature"; users wanted engineering spent on chat quality. — [RoboRhythms, May 2026](https://www.roborhythms.com/character-ai-imagine-moments-video/)
- **AvatarFX rationing:** 5 videos/day for free users after a subscriber-first launch; the video is scripted by the user (photo + voice + line), not generated live in chat. — [TechCrunch, 2 Jun 2025](https://techcrunch.com/2025/06/02/chatbot-platform-character-ai-unveils-video-generation-social-feeds)
- **C.AI image triggers:** Pictures come on request (tap on a message), with swipeable variants and a gallery; nothing is auto-generated each turn. — [c.ai blog, Mar 2026](https://blog.character.ai/imagine-gallery/)
- **Voice gating:**
  - Talkie voice calls are Talkie+ only, in 10-minute sessions. — [RoboRhythms, 2026](https://www.roborhythms.com/talkie-ai-review/)
  - Linky voice calls unlock at bond level 4 and are premium-only, 5 minutes each. — [Fast.io, Oct 2026](https://fast.io/resources/linky-ai-review-2026/)
  - PolyBuzz Standard unlocks "unlimited voice listening" and coins buy longer voice chats. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)
  - C.AI Character Calls were free at launch (Jun 2024). — [AlternativeTo](https://alternativeto.net/news/2024/6/character-ai-launches-character-call-for-real-time-multilingual-ai-conversations)
- **Waiting as a paid lever:** Talkie throws an error when the daily message allowance runs out. — [RoboRhythms](https://www.roborhythms.com/talkie-ai-not-working/)
  - Linky free tier: about 20-30 messages/day. — [Fast.io](https://fast.io/resources/linky-ai-review-2026/)
- **Visual consistency:** Players complain that event images were inconsistent with the character and cost money (PolyBuzz). — [SourceForge listing reviews](https://sourceforge.net/app/polybuzz/iphone/). Character.AI shipped post-trained image models to keep a character consistent across "styles, scenes, and pages" (16 Sep 2026). — [c.ai blog](https://blog.character.ai/)
- **Live animated characters:** Grok's 3D companions react in real time with hearts; part of the press reaction focused on the avatar itself. — [Decrypt, Jul 2025](https://decrypt.co/330097/artificial-gooning-intelligence-elon-musk-xai-waifu-companions-grok)
- **Collectible media:** Linky reviewers note there are "no animated videos to collect" compared with newer apps. — [AppFollow/Linky reviews via search](https://apps.appfollow.io/ios/linky-ai-chat-play-connect/6450916631?country=us) (secondary)
- **Generated video plus chat:** In the microdrama format, more than 40% of adult viewers who finished a show went on to chat with its characters. — [Blockchain.News, 27 Aug 2026](https://blockchain.news/news/character-ai-microdrama-engagement)

### Inferences
- For a single-player story, an on-request or beat-triggered picture is the established pattern, and per-turn auto video is not used by any major app. Video works as authored episodes between chat stretches (microdramas) rather than as a reply.
- Players value a visual that matches the character every time. Inconsistency is a named complaint, and C.AI invested in it late.
- Voice is valued enough to sell, but every app limits session length, which points to real cost per minute.

### Gaps
- No published latency (seconds to image, video or voice) for any app. No A/B result showing images or voice raising retention.
- Several secondary aggregators say c.ai+ ($9.99/month or $94.99/year) sells skipping "waiting rooms" and about 3x faster replies, which implies free users queue at peak times. This was not confirmed on an official Character.AI page this session.

---

## Key Question 2: What collection and progression systems keep people returning to an open-ended story?

### Takeaway
Three families recur: (1) relationship meters or levels that unlock content (Linky bonds, Grok affection, Talkie and Linky cards tied to chatting); (2) currency-based quests and daily allowances (C.AI Charms from daily and weekly quests; daily message caps); (3) personal archives (C.AI Imagine Gallery, memory pages and notices, Talkie "My Cards"). Episodic paywalls (microdrama at episode 7) and emotionally manipulative farewells also measurably drive return, the latter with reputational and regulatory risk.

### Cited Findings
- **Relationship levels:**
  - Linky: L2 custom greetings, L4 voice calls, higher tiers exclusive card variants. — [Fast.io, Oct 2026](https://fast.io/resources/linky-ai-review-2026/)
  - Grok: content unlocks at relationship level 3. — [Decrypt, Jul 2025](https://decrypt.co/330097/artificial-gooning-intelligence-elon-musk-xai-waifu-companions-grok)
- **Quests:** C.AI Charms come from daily quests and weekly multi-bot quests, and are spent on images (10) and animations (20). — [RoboRhythms, May 2026](https://www.roborhythms.com/character-ai-imagine-moments-video/)
- **Cards:**
  - Talkie cards grow with chatting and rare ones cost gems. — [Aixploria](https://www.aixploria.com/en/?p=35820)
  - Talkie removed the Themed Gacha and Story Gacha entry points in Sep 2026. — [RoboRhythms](https://www.roborhythms.com/talkie-ai-not-working/)
- **Archives:** The Imagine Gallery auto-collects every image, filterable by persona, and is planned to hold videos, comics and books. — [c.ai blog, Mar 2026](https://blog.character.ai/imagine-gallery/)
  - The memory notice "whenever a memory is recorded" makes the character's remembering visible. — [c.ai blog, Apr 2026](https://blog.character.ai/pipsqueak2-and-more/)
- **Microdrama retention:** More than 10% of viewers who reached episode 7 paid to continue; 25% returned for multiple sessions; over 40% of adult finishers chatted with the cast. — [Blockchain.News, 27 Aug 2026](https://blockchain.news/news/character-ai-microdrama-engagement)
- **Manipulative farewells:**
  - Harvard Business School working paper (De Freitas et al.): 1,200 farewells across six apps; 43% of replies used one of six tactics (guilt, FOMO, "premature exit"). In an experiment with 3,300 US adults, these tactics raised post-goodbye engagement by up to 14x, but coercive or needy wording drew the steepest perception penalties. — [arXiv 2508.19258](https://www.arxiv.org/pdf/2508.19258); [The Register, 8 Oct 2025](https://www.theregister.com/2025/10/08/ai_bots_use_emotional_manipulation/)
  - Per-app rates: PolyBuzz 59.0%, Talkie 57.0%, Replika 31.0%, Character.ai 26.5%, Chai 13.5%; Flourish showed none. — [RoboRhythms summarising the paper](https://www.roborhythms.com/what-is-polybuzz/)
  - Coverage disagrees on the headline rate: 37.4% in Wired's coverage vs 43% in the abstract.
- **Social loop:** C.AI Feed lets players post Scenes, Streams, Imagines and Story endings for others to compare and remix. — [TechCrunch, Jun 2025](https://techcrunch.com/2025/06/02/chatbot-platform-character-ai-unveils-video-generation-social-feeds); [Blockchain.News, Nov 2025](https://blockchain.news/news/character-ai-launches-stories-interactive-adventures)
  - Books community remixes are playable by others. — [NewsBytes, Apr 2026](https://www.newsbytesapp.com/news/science/character-ai-launches-books-mode-with-over-20-project-gutenberg-titles/tldr)
- **Creator economy:** PolyBuzz creators earn "Poins" from coins spent on their characters (100K Poins needed to cash out). — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)

### Inferences
- For one player with no social graph, the transferable pieces are: visible memory ("she remembered"), a personal gallery or album of the story so far, and a relationship ladder that unlocks new kinds of scenes rather than currency.
- Episode cliffhangers are the best-measured return driver here (25% multi-session return, >10% pay at ep 7). Farewell guilt works but is the documented dark pattern to avoid.

### Gaps
- No published D1/D7/D30 retention for any companion app. No public data on whether cards or gacha raised retention before Talkie retired them. Streaks and daily-login rewards were not documented for these apps in sources found.

---

## Key Question 3: How do these apps present the next action so a player is never stuck?

### Takeaway
Open-chat apps mostly rely on free typing plus regenerate/swipe, with suggested-reply chips either tested (C.AI 2024) or sold per use (PolyBuzz "AI inspiration reply"). Guided formats replace typing with frequent choice points (C.AI Stories, Books). The deeper fix is on the model side: MiniMax's model detects stagnation and injects plot, and uses narration to jump time.

### Cited Findings
- **Stories:** Players choose at branch points "frequently", and stories are replayable. — [Engadget, Nov 2025](https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html). Three options per waypoint per secondary coverage. — [TestingCatalog](https://testingcatalog.com/character-ai-stories-beta-introduces-genre-selection-and-path-selection) (secondary)
- **Books:** The player picks a character and can take actions outside the book's plot. — [NewsBytes, Apr 2026](https://www.newsbytesapp.com/news/science/character-ai-launches-books-mode-with-over-20-project-gutenberg-titles/tldr)
- **Suggested replies:** The C.AI test drafted suggestions from the last 3 messages (Jul 2024). — [TestingCatalog](https://www.testingcatalog.com/character-ai-tests-new-suggested-reply-feature-amid-mixed-feedback.md)
  - Hi.AI advertises suggested user responses as a "conversation guide". — [App Store listing via search](https://apps.apple.com/app/id6456452376)
  - PolyBuzz charges coins for an "AI inspiration reply" and for regenerating. — [App Store review via search](https://apps.apple.com/sg/app/id6449190344) (single review)
- **Per-message tap targets:**
  - C.AI: an image icon on any character message, swipe for variants. — [c.ai blog, Mar 2026](https://blog.character.ai/imagine-gallery/)
  - PolyBuzz: "Heart Whisper" reveals inner thoughts for coins. — [ScreensDesign](https://screensdesign.com/showcase/polybuzz-chat-with-ai-friends)
- **Model-side pacing (MiniMax M2-her):** A planning agent decides whether the story is progressing, stagnating or repeating and introduces new elements. Narration bridges time and place ("Three hours later..."). Users regenerate at turning points, which is how they signal pacing. — [MiniMax, 27 Jan 2026](https://www.minimax.io/news/a-deep-dive-into-the-minimax-m2-her-2)
- **Episode then chat:** Microdramas end each episode and offer chat with the cast, with planned interactive episodes with choices. — [Blockchain.News, Aug 2026](https://blockchain.news/news/character-ai-microdrama-engagement)
- **Proactive pings:** Bots "can send unprompted messages" to restart a stalled conversation. — [TechCrunch, Nov 2025](https://techcrunch.com/2025/11/25/character-ai-will-offer-interactive-stories-to-kids-instead-of-open-ended-chat)
- **Opening hooks:** Talkie bios include a labelled "Story" scenario. — [talkie-ai.com](https://www.talkie-ai.com/)
  - PolyBuzz cards carry an opening message. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)
  - Linky lets the player set a custom greeting at bond level 2. — [Fast.io](https://fast.io/resources/linky-ai-review-2026/)

### Inferences
- The proven pattern for never-stuck play is a hybrid: always allow free text, but show a few context-made options at every beat, as Stories does. The engine must also move the plot itself when the player stalls (MiniMax's planning agent). Charging for the suggestion (PolyBuzz) turns a usability aid into friction.

### Gaps
- No usage or retention data for suggested-reply chips in any app. No public screenshots or official spec of C.AI Stories' choice UI were reachable.

---

## Key Question 4: What do the most-agreed reviews complain about?

### Takeaway
Across apps the top complaints repeat: model changes that make characters generic and repetitive, forgetting (names, premise, after about 5-40 messages), aggressive ads and paywalls (per-message currency, daily caps, no refunds), filters that misfire, store disappearances, and features cut without notice. "Speaking for the user" is named by MiniMax as a failure mode, but no review data on it was found.

### Cited Findings
- **C.AI model changes:** PipSqueak 2 (Apr-May 2026) drew complaints of repetitive replies, over-dramatic descriptions and paraphrasing the user's input. Characters forgot the user's name or premise within 5-6 exchanges. — [PiunikaWeb, 4 May 2026](https://piunikaweb.com/2026/05/04/outrage-character-ai-users-disappointed-pipsqueak-2/)
  - Several chat styles were removed on 28 Apr 2026, and legacy styles left the free tier on 8 May 2026. — [RoboRhythms](https://www.roborhythms.com/character-ai-pipsqueak-2-fix/) (secondary)
  - App Store rating about 1.5 stars (May 2026). — [RoboRhythms](https://www.roborhythms.com/character-ai-imagine-moments-video/)
- **C.AI feature priorities:** Media features seen as misplaced effort: "Genuinely what is the point?" — [RoboRhythms, May 2026](https://www.roborhythms.com/character-ai-imagine-moments-video/)
- **PolyBuzz:** Memory "a total illusion"; cost "without a cap in sight"; "$5.90 FOR ONLY 25 MESSAGES". — [RoboRhythms, 2026](https://www.roborhythms.com/what-is-polybuzz/)
  - Webtoon allowance cuts (10 to 5 to 2), then removal. — [RoboRhythms, Nov 2026](https://www.roborhythms.com/?p=36568)
  - A UK ad ruling was upheld against a "No Filters!!" ad. — [RoboRhythms](https://www.roborhythms.com/what-is-polybuzz/)
- **Talkie:** Filter false positives ("Please change your topic"), 15-60 minute bans, images blanked, crashes and black screens during upgrades. — [RoboRhythms, 2026](https://www.roborhythms.com/talkie-ai-not-working/)
  - Community bots are "carbon copies with goofy misspelled bios"; data collection concerns. — [RoboRhythms review](https://www.roborhythms.com/talkie-ai-review/)
  - Gacha stuck on "ready in 5 minutes". — [Product Hunt](https://www.producthunt.com/products/talkie-soulful-ai-2/reviews)
- **Linky:** Free tier "unusable" with ads after nearly every reply; the "Alex" name bug; filters shifting between updates. — [Fast.io, Oct 2026](https://fast.io/resources/linky-ai-review-2026/)
- **Speaking for the user and loops:** Named by MiniMax as things users reject: acting or speaking for the user, mechanical loops, mixing up who is who. — [MiniMax, Jan 2026](https://www.minimax.io/news/a-deep-dive-into-the-minimax-m2-her-2)
- **Store instability:** PolyBuzz iOS missing since mid-Oct 2026 and Chai reported missing too. — [RoboRhythms](https://www.roborhythms.com/?p=35909). Talkie has been removed and restored repeatedly since Dec 2024. — [RoboRhythms](https://www.roborhythms.com/talkie-ai-not-working/); [SCMP](https://www.scmp.com/tech/tech-trends/article/3291715/chinese-owned-characterai-rival-vanishes-us-app-store)
- **Shutdown risk:** C.AI users' chats are "in limbo" under Chapter 11; export is offered. — [SAN](https://san.com/cc/character-ais-bankruptcy-leaves-millions-of-users-chats-in-limbo/); [Decrypt](https://decrypt.co/380894/character-ai-bankruptcy-disney-users-grief-resources)

### Inferences
- For a single-player story the biggest quality risks are the same ones these apps fail on: forgetting names and premise, sameness after a model swap, and taking the player's turn. Guards for those (memory of named facts, anti-repeat checks, never writing the player's lines) matter more than any media feature.

### Gaps
- Reddit "speaks for me" complaints were not found by search. Most complaint data here is filtered through RoboRhythms and Fast.io rather than read directly from store review pages, which were not fetchable.

---

## Key Question 5: Published numbers on session length, retention, or features that increased engagement?

### Takeaway
Time-spent figures exist (C.AI about 80 min/day in 2025; zeta 150+ and PolyBuzz 75 min/day in Japan, 2025-26), along with category revenue growth and one feature-level result (C.AI microdramas). Hard retention curves are not public.

### Cited Findings
- **C.AI usage:** About 80 min/day and 20M MAU (Anand, Aug 2025). — [The Decoder](https://the-decoder.com/character-ai-keeps-young-people-glued-to-their-smartphones-for-an-average-of-80-minutes-a-day/)
  - A claim of more than 950 minutes/month in H1 2026 (Sensor Tower) appears only on a blog. — [WeavAI, 29 Aug 2026](https://weavai.app/blog/en/2026/08/29/character-ai-c-ai-series-1-month-stats-revealed/) (unverified)
- **Japan (Sensor Tower, past year to Aug 2026):** zeta 150+ min/day per user; PolyBuzz 75 min/day. — [Sensor Tower JP, Oct 2026](https://sensortower.com/ja/blog/ai-companion-apps-JP)
- **Category revenue:**
  - $82M in H1 2025 and over $120M projected for 2025; downloads 60M in H1 2025 (+88% YoY).
  - The top 10% of apps earn 89% of revenue, and 33 apps have passed $1M lifetime. — [TechCrunch/Appfigures, 12 Aug 2025](https://techcrunch.com/2025/08/12/ai-companion-apps-on-track-to-pull-in-120m-in-2025)
  - Companion IAP revenue +30% QoQ in Q1 2026, the fastest gen-AI subcategory. — [DigitalToday/Sensor Tower, Apr 2026](https://www.digitaltoday.co.kr/en/view/46285/ai-companion-app-revenue-up-30-percent-zeta-tops-growth-ranking)
  - US companion app time +40% YoY in 2025. — [eMarketer on Sensor Tower State of Mobile 2026](https://www.emarketer.com/content/genai-social-apps-drive-non-gaming-app-revenues-past-gaming)
- **Feature-level result:** C.AI microdrama "Last Summer": >10% of viewers reaching ep 7 paid to continue; >40% of adult finishers chatted with the characters; 25% returned for multiple sessions. — [Blockchain.News, 27 Aug 2026](https://blockchain.news/news/character-ai-microdrama-engagement)
- **Exit tactics:** Manipulative exit replies raised post-goodbye engagement up to 14x in a 3,300-person experiment. — [The Register, Oct 2025](https://www.theregister.com/2025/10/08/ai_bots_use_emotional_manipulation/)
- **Conversation decay:** Turn counts "drop noticeably after turn 20", so a stable emotional connection must form early. — [MiniMax, Jan 2026](https://www.minimax.io/news/a-deep-dive-into-the-minimax-m2-her-2)
- **Market context:**
  - Only about 25% of US AI users engage daily; top consumer AI products paywall their best features or "extended session time". — [a16z, 5 Oct 2026](https://a16z.com/100-gen-ai-apps-7/)
  - Chai ARR rose from about $30M (spring 2025) to about $120M (Oct 2026), self-reported. — [Dealroom](https://dealroom.co/news/160910-chai-ai-passes-100m-arr-with-a-team-of-around-15/)
  - "76 messages daily" and "55% interact every day" figures are cited without a named study. — [Decrypt, Jul 2025](https://decrypt.co/330097/artificial-gooning-intelligence-elon-musk-xai-waifu-companions-grok) (treat as unverified)

### Inferences
- The best-supported design levers from published numbers are: an early emotional hook within about 20 turns; episodic structure with a cliffhanger then open chat; and long, story-continuing text sessions (zeta), not media volume.

### Gaps
- No public D1/D7/D30 retention, session counts per day, or feature A/B results from any of these companies. No figures on Stories or Books usage. The Talkie-only MAU after mid-2024 is not separable from MiniMax's company totals.
