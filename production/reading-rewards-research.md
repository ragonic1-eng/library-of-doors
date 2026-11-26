# The end-of-book Reading: what would make it exciting (research, 2026-11-24)

The owner's complaint (2026-11-24): "the summary page after play finish the books, its boring, the information doesn't excite the player. its very wordy, i expected interesting information about myself what ai learn about me. research to find out what other thing can be rewarding to players".

This builds on `reading-and-secrets-plan.md` (2026-10-26). That plan already covers the Barnum effect, Wrapped-style slides, Detroit's flowchart, Silent Hill's profiling, Undertale's memory and secret endings, so they are not repeated here. Nothing has been built yet. Every app file was read but none was changed.

---

## 1. What the page does now, and why it feels wordy

The page is `app/src/components/Reading.tsx` and the report is written in `app/src/app/api/reading/route.ts`.

- **Everything arrives at once on one long scroll.** In order: the type ("The Penitent") and a tagline, a fact table of up to 9 rows, 5 slider bars each with a sentence, then the book's own block. For Sandman that block is a title, a 2–3 sentence realm, three dreams of 2–3 sentences each and a 2-sentence nightmare. Then come 3 strengths, shadow, fears and love, then 3 quoted choices, then a 60–90 word letter. That is about 500–800 words *(estimate)* with no order of reveal. Nothing is held back, so nothing lands as a surprise.
- **It is about the book, not about her.** The report is told to judge "based ONLY on the choices she made", meaning the buttons she pressed. Everything she typed is never sent to it: her talks, her open play, her jokes. Yet that is where she shows who she is. So it cannot tell her anything she didn't watch herself do.
- **The numbers are game numbers, not her.** "Mercy +3 of ±10", "Of the book you found 42%, 31 of 74 scenes", "Matthew's feathers 2 of 9". They are true but mean nothing to a player. The Neverwhere prompt even says "never mention scores", while the page shows one right above it.
- **The type comes from a fixed list of 8 and the bars are invented.** The model makes up the 0–100 scores for Courage, Loyalty, Curiosity and Pride. Only Mercy is real, and the game also keeps loyalty, courage and faith, which go unused. Results built from a short list of types read as generic. YouTube's own 2025 types ("Sunshiner", "Wonder Seeker") are an example (section 3).
- **Coraline gets another book's report.** There is no Coraline type list and no Coraline lens. The code falls back to the Sandman list, so a Coraline ending can call her "The Merciful Sovereign" or "The Iron Queen". Coraline is mostly open play, so its list of choices is also the thinnest. This is very likely the book where the page feels most empty.
- **She waits before getting anything.** "Lucienne is writing your page…" plus the thread, with up to three model tries of a minute each. Nothing is teased while she waits.
- **The "slides" idea from October (A4) was never built,** and neither were the ending map (A5), the "you and the book" meter (A2) or "how she played" (A3).

## 2. What the game already knows about her that the page never uses

| What it holds | Where | Used by the report? |
|---|---|---|
| **Her portrait**: how she plays (30 words), her humour, up to 5 things that draw her, 4 she pushes away, up to 3 favourite people, **up to 4 of her own typed lines that show who she is**, six leanings 0–10 (bold, gentle, curious, playful, romantic, dark) | `profile.playerModel` (built in `lib/server/understand.ts`) | **No** |
| **Everything she said or did in talks and open play**, with who was there and what came of it (up to 80 per book) | `profile.recall` | **No** |
| **Lasting things she did in open play** ("what" and "later") | `profile.marks` | **No** |
| **Story facts her choices created**, carried into later books | `profile.echoes` | **No** |
| **Every character's trust and fear of her** (−5 to 5) | `profile.relations` | Only the single most-trusted and most-feared name on the page. The full list goes to the writer as raw numbers |
| **Her loyalty, courage and faith** (game-measured) | `profile.traits` | **No** (only mercy) |
| **Her Readings from the books before** | `profile.readings` | **No** (each report stands alone) |
| **What she did, as flags** | `profile.flags` | Neverwhere only |
| **Which stills she found Matthew in** | `profile.feathers` | Only as a count |
| **The order she reached scenes in, and her dead ends and roll-backs** | `visited` / `visitedBy`, `checkpoints` | Only as a % |
| **Freeze-frame hesitations** (she let the 10-second line run out) | the journal's choice text | Not called out |
| **The 60 running memory notes** | `profile.memory` | **No** |
| **Time-stamped play log**: every line shown or typed, with the time | server `playlog/` (since 2026-11-23) | **No**. This could give total time, late nights, time spent on a choice, words typed, longest talk |
| **When she last played** | `profile.lastPlayed` | **No** |

In short, the game has a rich picture of her. It is fed to the storytellers, which are told "never tell her what she is like". The report never sees it.

## 3. What the research says

**A. "What the AI learned about you" is a proven hit, but only when it rests on real memory.**
- In mid-October 2024 the prompt "From all of our interactions, what is one thing that you can tell me about myself that I may not know about myself?" went viral. Sam Altman shared it. ([Business Insider, 2024-10-16](https://businessinsider.in/tech/news/the-latest-ai-trend-is-asking-chatgpt-to-tell-you-something-about-yourself-that-you-might-not-know/articleshow/114262397.cms); [TechRadar](https://www.techradar.com/computing/artificial-intelligence/new-chatgpt-prompt-goes-viral-with-sam-altmans-approval))
- Simon Willison noted the answers only feel true when memory has been on long enough to hold revealing material. Otherwise they read like horoscopes. ([Willison, 2024-10-15](https://simonwillison.net/2024/Oct/15/chatgpt-horoscopes/))
- OpenAI turned this into **"Your Year with ChatGPT"** (2025-12-22): a short poem, **playful awards** ("Most Likely to Google 'Is this Flight Worth It?'"), an **archetype with how rare it is** ("the tinkerer", given to 8.5% of users) and pixel art of your themes. ([MacRumors, 2025-12-22](https://www.macrumors.com/2025/12/22/chatgpt-year-end-summary-2025/); [TechCrunch, 2025-12-22](https://techcrunch.com/2025/12/22/chatgpt-launches-a-year-end-review-like-spotify-wrapped/))
- TechRadar's review was headlined that it was "more embarrassing than any song list". The embarrassment, being caught out, is part of the fun. ([TechRadar, 2025-12-24](https://www.techradar.com/ai-platforms-assistants/chatgpt/chatgpts-attempt-at-spotify-wrapped-is-more-embarrassing-than-any-song-list))

**B. A specific roast beats a vague compliment.**
- The "roast me" trend started in August 2024. Writers found a plain "roast me" came out generic. Asked "based on what you know about me", it used their own details and "knew exactly where to aim". ([Tom's Guide](https://www.tomsguide.com/ai/everyones-asking-chatgpt-to-roast-them-heres-how-to-try-it); [TechRadar](https://techradar.com/ai-platforms-assistants/i-tried-letting-chatgpt-roast-me-and-it-knew-exactly-where-to-aim))
- Co-Star's blunt, slightly rude daily notes became memes and free advertising, because they are not "vague and positive" like normal horoscopes. ([Jezebel](https://jezebel.com/why-are-co-stars-daily-notifications-so-rude-1833747335); [Daily Dot](https://dailydot.com/unclick/co-star-astrology-app-push-notifications-memes))
- Psychology backs this. People want to be seen *as they see themselves*. Flattery that doesn't match can feel like being misread. ([Self-verification theory, Swann; Kwang & Swann 2010](https://labs.la.utexas.edu/swann/files/2016/10/kwangSwann2010.pdf))

**C. Wrapped: what worked and what flopped.**
- **The flop, 2024:** fans called it "bland". An AI podcast pushed out the clever data slides, and the made-up micro-genres ("Pink Pilates Princess Strut Pop") read like stacked buzzwords. ([TechCrunch, 2024-12-04](https://techcrunch.com/2024/12/04/spotify-users-are-disappointed-by-an-underwhelming-wrapped-this-year); [HuffPost UK, 2024-12](https://huffingtonpost.co.uk/entry/spotify-wrapped-leaves-music-fans-confused-categories_uk_67507fb1e4b0c2347138733a))
- **The hit, 2025:** Spotify used less AI and added a **"guess your top song" quiz**, a **single surprising number ("Listening Age")**, **Clubs with a role inside them** and a friends' party. ([Fortune, 2025-12-04](https://fortune.com/2025/12/04/spotify-wrapped-2025-less-about-ai/); [Axios, 2025-12-03](https://www.axios.com/2025/12/03/spotify-wrapped-2025-new-features))
- It was the biggest Wrapped yet: 200 million users in 24 hours (+19%) and 500 million shares on day one (+41%). Company figures. ([TechCrunch, 2025-12-04](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day))
- **The lesson for us:** real facts, one per screen, a guess before the answer and one striking number. An AI filling the page with words is what flopped.

**D. Other recaps use personas, rarity and cards.**
- **YouTube Recap** (first one, 2025-12-02): up to 12 cards and a **personality type**, and YouTube published which types were common and which were rare. ([YouTube blog, 2025-12](https://blog.youtube/culture-and-trends/unpacking-youtube-recap-2025-personality/); [TechCrunch, 2025-12-02](https://techcrunch.com/2025/12/02/youtube-releases-its-first-ever-recap-of-videos-youve-watched))
- **Reddit Recap 2022** made users into **trading cards** marked Rare, Epic or Legendary. ([TechCrunch, 2022-12-08](https://techcrunch.com/2022/12/08/reddits-end-of-year-recap-experience-rolls-out-with-personalized-shareable-cards))
- **Duolingo** gives each learner a "learner style" drawn from their habits (night owl, early bird), plus a badge for sharing. ([Duolingo blog](https://blog.duolingo.com/year-in-review-behind-the-scenes))
- **Strava's** Year in Sport is built from "stand-out moments". ([Strava support, 2025](https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport))

**E. The reveal itself is a reward.**
- Opening card packs works through anticipation: the brain responds to *expecting* a reward and to the chance of something rare. Hearthstone's art director called the goal "that moment of excitement that anything's possible". ([PC Gamer](https://pcgamer.com/behind-the-addictive-psychology-and-seductive-art-of-loot-boxes); [DiGRA paper](https://dl.digra.org/index.php/dl/article/download/3119/3103/3162))
- This is why one reveal per tap beats one long scroll.

**F. Characters who remember you, and letters from them.**
- Hades' characters react to each run. Players look forward to dying just to hear what someone says next. ([Inlander, Kasavin interview](https://inlander.com/culture/hades-writer-greg-kasavin-on-how-he-made-video-game-deaths-drive-a-feel-good-story-22725237); [GameSpot](https://gamespot.com/articles/hades-writer-explains-script-philosophy-after-player-discovers-incredible-detail/1100-6482650/))
- Animal Crossing's letters from Mom move players deeply because they are personal and arrive unasked. ([Modern Loss](https://modernloss.com/letters-from-my-dead-mom-in-animal-crossing/))
- Replika users single out its **diary**, where the companion writes what it "thinks" of you, as what makes it feel alive. ([Trustpilot reviews](https://www.trustpilot.com/review/replika.com?page=4))
- The Pattern's **"Bonds"** reads you *alongside* a particular person, which users find uncanny. ([Bustle](https://www.bustle.com/life/pattern-app-review-features-price))

**G. Choices compared with others.**
- Life is Strange shows end-of-episode splits with friends and the world. Players say the splits make their choices feel weighty, and the finale split was about 53/47. ([Life is Strange wiki](https://life-is-strange.fandom.com/wiki/Choices_and_Consequences))
- **For us:** there is only one player, so "X% of players" doesn't work. The one other person who has played is her husband, which makes "you and him" the version worth having (idea 14).

**H. What makes such pages boring:**
- walls of text;
- type names stacked from adjectives;
- praise that could fit anyone (16Personalities is criticised for pages "filled to the brim" with positive, vague lines: [Harker Aquila](https://harkeraquila.com/74164/opinion/little-labels-large-consequences/));
- numbers with no meaning;
- AI filler that pushed out the real facts (Wrapped 2024).

The current page has a little of all five.

---

## 4. Reward ideas (18)

The cost column says what each idea needs: none, picture, voice or video. Effort is S (a day or so), M (a few days) or L (a week or more), all estimates. "Exists" means the data is already in her save.

| # | What she sees (one line) | Why it excites (evidence) | Data | Cost | Effort |
|---|---|---|---|---|---|
| 1 | **"Three things I noticed about you"**, one per tap, each with a *receipt*: the exact line she typed and where ("You told the Corinthian to sit down. Twice. In the diner.") | The viral "one thing you can tell me about myself" prompt (B.I. 2024-10); it only works when grounded in memory (Willison 2024-10); self-verification | exists: `recall`, `playerModel`, `marks` | none | S–M |
| 2 | **"The line only you would say"**: one of her own typed lines, huge, alone on the screen | Being quoted back is proof the game was listening (Replika diary; ChatGPT Year poem used real topics) | exists: `playerModel.memorableLines` | none | S |
| 3 | **Her awards**: 3 funny titles from what she did ("Most likely to flirt with a god", "Hardest bargainer in the Floating Market") | ChatGPT Year awards (2025-12-22); Reddit 2022 | exists: `recall`, flags, relations | none | S |
| 4 | **"Guess first"**: "Who do you think trusts you most?" She taps one of four faces, then the answer turns over | The Wrapped 2025 "guess your top song" quiz, part of its record year (Fortune 2025-12-04) | exists: `relations` + character portraits | none (existing pictures) | S |
| 5 | **Her circle**: every person she met as a face, closer to her the more they trust her, glowing red if they fear her. Tap a face for one line on how they see her | Seeing your relationships drawn out; The Pattern "Bonds" | exists: `relations`, `recallOf(who)` | none | M |
| 6 | **A letter from the person who loves her most** (not only Lucienne), short and in their own voice, read aloud | Animal Crossing letters; Hades characters who remember | exists: top-trusted person + what they witnessed | voice (1 short TTS) | M |
| 7 | **Her card**: a collectible card with Aurie drawn as her type, a rarity mark ("1 of 4 doors leads here") and 3 stats, turning over like a pack opening | Reddit trading cards (2022); YouTube type cards (2025-12); pack-reveal anticipation (PC Gamer, DiGRA) | exists + one new still per book | picture (1 still, which must pass the likeness check) | M |
| 8 | **"How you played"** in 3 big numbers with a playful label: "Night owl: 4 chapters after midnight", "You typed 2,340 words", "Longest you ever hesitated: 9 s, before Death" | Duolingo night owl/early bird; Strava stand-out moments; one striking number (Listening Age) | new: counts from the play log's timestamps, or small counters kept on the phone | none | M |
| 9 | **One surprising number**, Listening-Age style: "Your heart is 300 years old" or "You read like a 1940s heroine" | Listening Age was the 2025 talking point (Fast Company 2025-12) | exists: leanings + choices (model picks a playful number with a reason) | none | S |
| 10 | **A gentle roast**: one affectionate, teasing slide, *her* choice to open ("Want the honest one?") | Roast trend: specific beats generic (Tom's Guide, TechRadar); Co-Star bluntness | exists: `recall` | none | S |
| 11 | **Doors you left closed**: every ending as a door, hers open, the others locked with a one-line teaser | Detroit/Life is Strange (old plan A5, not built); drives replay | exists: `visited`, endings | none | S–M |
| 12 | **"You keep doing this"**: a pattern across books ("In every book you went back for someone") | Undertale-style memory across runs; makes the series feel like one portrait of her | exists: `readings`, `echoes`, older `recall` | none | S |
| 13 | **"The moment you froze"**: the freeze-frame she let run out, with the still from that scene and what hesitating cost | Silent Hill noticing behaviour (old plan); shown with a real picture it hits harder | exists: journal hesitations + scene stills | none (existing still) | S |
| 14 | **"You and Alex"**: where she and her husband chose differently on the same moments, plus a playful "how alike you are" | The Life is Strange friends split; The Pattern Bonds. Her husband is the only other player, and a couple comparison is personal and sparks talk | new: the owner's own run, read from the play log by phone id, or a saved copy of his choices | none | M |
| 15 | **A sealed prediction**: "Lucienne's guess for what you'll do in the next book", locked until that book ends, then "She was right / wrong" | Anticipation (pack psychology); gives a reason to start the next book | new: one saved field per book | none | S–M |
| 16 | **A reward she keeps**: her type unlocks something in the library (an object on the shelf, a hidden line a character says next book, a door) | Duolingo's sharing badge; Hades' unlocks; makes the report *worth* something, not just a read | new: a small reward table per type | picture (1 object per type, reusable) | M |
| 17 | **Her story trailer**: a 20–30 s reel of her own key moments (her clips and stills) with one narrator line over the top | YouTube Recap reels; Wrapped "Listening Archive" days; endings must play on video (house rule) | exists: cached clips/stills of the scenes she reached | voice (1 line); no new video if stitched from clips already made | L |
| 18 | **A short dream Lucienne gives her** (Sandman) or a gift from the market (Neverwhere): kept from today's report but cut to *one*, shown as a picture | The best of what exists, trimmed; one picture beats three paragraphs | exists | picture (1 still) or none | S |

Notes:
- **Ideas 1, 2, 3, 10 and 12** need the report to be sent her own words: `recall`, `playerModel`, `marks` and `echoes`. That single change does most of the work. The receipts (1) must be real lines, checked in code the way `moments` already are.
- **Idea 14 involves the husband's data.** Use it only with his yes.
- **Coraline needs its own type list and lens whatever else is chosen.**

---

## 5. Recommended redesign: a sequence of reveals

One idea per screen, a tap to go on and at most two short lines each. The full current page stays one tap away at the end ("Read every word") for anyone who wants it.

1. **The door closes.** "The book is shut. Lucienne kept notes on you." She taps the book. *(Start writing the report when the last chapter begins, so it is ready here.)*
2. **Three big numbers** (idea 8): nights played, words she typed, people she met. One playful label.
3. **Guess first** (idea 4): "Who trusts you most?" Four faces, she taps one, and the answer turns over: "You were right" or "No: it was Death."
4. **Her circle** (idea 5): all the faces, near or far, red if afraid. Tap any face for one line on how they see her.
5. **Your own words** (idea 2): the line only she would say, huge and alone.
6. **Three things I noticed** (idea 1): one per tap, each with its receipt.
7. **Your awards** (idea 3), then a small button: "Want the honest one?" (idea 10).
8. **The moment that made you** (idea 13 or a defining choice): its still, one line, and what it cost.
9. **Doors left closed** (idea 11): her ending open, the others locked with teasers.
10. **Your card** (idea 7): the card flips over with her type, a rarity mark and her picture. Save / send.
11. **A letter** (idea 6): from the person who trusts her most, read aloud in their voice.
12. **Sealed for next time** (idea 15): "Lucienne has written down what you'll do next. Opens at the end of the next book." Then the reward she keeps (idea 16) appears in the library.

### Top 5, ranked

1. **Three things I noticed, with receipts (idea 1).** This is exactly what the owner asked for ("what AI learned about me"). The data already exists, and it costs nothing.
2. **Your own words plus awards (ideas 2 and 3).** These are the quickest, funniest and most shareable, built on the same data at no cost.
3. **Guess who trusts you, then her circle (ideas 4 and 5).** Turns reading into playing, which is the 2025 Wrapped lesson. Uses data the page throws away today.
4. **Her card (idea 7).** The keepsake and the "pack-opening" peak. One picture per book, which must pass the likeness check.
5. **A letter from the one who loves her most, read aloud (idea 6).** The emotional close. One short voice line per book.

Whichever are picked, also do these two (no media cost):
- send the report her words, portrait and marks;
- give Coraline its own type list and lens.
