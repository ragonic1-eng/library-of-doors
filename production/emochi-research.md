# FlowGPT / Kaon AI: every product, the shared concept, and what Coraline takes from it

Version 2, 2026-11-11. Replaces the first Emochi-only note. Written for the owner before Coraline (Book 3) is built,
after Charmaine's comment on Emochi: "then they generate the next thing that happens... it's totally imagination".

**How this was studied.** Read directly: the company's own site and research essays (kaon.io, kaonlabs.com),
Emochi's live home page, a live character card and the plans page, the Google Play and App Store listings of all six
apps, GamesBeat, and seven hands-on reviews. **Not done:** I did not play any of them, because every one needs a
sign-in and I do not create accounts or sign in. Emochi's Playground, and the insides of Tickle, Yatoon, Branches
and Loopcat, are described from their makers' listings and from reviewers, not from play. Section 9 says how to
close that gap.

---

## 1. The company in one paragraph

FlowGPT began in January 2023 as a place to share ChatGPT prompts ("like GitHub, but for AI experiences"). It
renamed itself Kaon AI and raised about $60M in July 2026. Its line: entertainment moves "from recommendation to
generation", where the story is made for the one person inside it. Emochi is the hit: by the company's own count 3M+
daily users spending 165 minutes a day (kaon.io, November 2026; 2M and 150 minutes in the July press). Median user is
23 to 25. Every other app is the same idea in a different medium.

## 2. The six products: one idea, six media

| App | Medium | What the player does | What is authored | Status |
|---|---|---|---|---|
| **FlowGPT** | Text bots | Chats with community-made bots, including text adventure games with stats and quests written into the prompt; can copy and change anyone's bot | The bot's prompt | Web, since 2023 |
| **Emochi** | Chat with a character | Picks a character card, types what she says or does; the character answers; pictures and voice on request | A card: one-line hook, opening scene, personality | 10M+ downloads, 4.5 stars from 1.19M reviews |
| **Tickle: Infinite Tales** | A novel, chapter by chapter | Reads a ready-made first chapter, then tells the story where to go: plot, tone, pace, "more tension, more sweetness" | Only the first chapter | 100K+ downloads, 3.3 stars |
| **Yatoon** | Comic panels | Taps an on-screen action or writes her own; the next panels are drawn in answer | Characters, setting, opening scene | 5K+ downloads, launched Aug 2026 |
| **Branches: Stories Never End** | Video episodes | Watches a short AI-made video episode, chooses at forks; several endings; new chapters added by the makers | The whole branching story | 10K+ downloads |
| **Loopcat** | Video, made live | Says or types what she does; "your reply becomes the next 30 seconds" of video. Can also tap things inside the scene | A character and an opening | 1K+ downloads, launched Oct 2026, adults only |

Read left to right it is a ladder: text, then pictures, then panels, then filmed episodes, then film made on the
spot. **Branches is the nearest to our game** (authored, filmed, forked, with endings). **Emochi is the one she
loves** (nothing authored after the first line). Loopcat is where the company is heading: both at once.

## 3. The shared grammar

Every one of the six runs the same four-step loop:

> **Hook → her move → a short generated beat that ends open → her move**

The rules that recur across all six:

1. **Start with a hook, never with setup.** An Emochi card is one sentence in the second person that puts *you* in a
   situation with *them* ("She's your enemy, but she asked to crash with you for the night"). Tags name the
   relationship, not the genre: Possessive, Protective, Loyal, Enemy. Tickle: "every story begins with a hook... no
   setup needed". The opening message sets who they are to you, where you are, and stops on a moment that needs
   your answer.
2. **Three ways to move, always.** Tap a suggested line (Emochi shows three under the opening; "Smart replies"),
   type or speak your own, or tap something in the scene (Loopcat's "interactive moments", Yatoon's on-screen
   actions). She is never stuck for what to say and never limited to what is offered.
3. **The beat is short and hands the turn back.** The reply never decides what her character does or feels.
4. **Three depths of steering.** In character (say or do). As the director (Tickle: change the plot, tone, pace;
   Emochi: reply length, a creativity setting, a 600-character rulebook). As the editor (regenerate, rewind,
   restart, and on the top tier branch the chat into a second timeline).
5. **Three seats.** Loopcat names them: **Crush** (first person, close to one character), **Story** (in the scene,
   guiding it by choices), **Movie** (behind the camera, directing the cast).
6. **The world keeps things.** A persona (who she is in the story), a memory note, a collection of saved
   characters, a history of stories to return to, pictures of key moments, and **Moments: "personal diary entries,
   written by your bot"**.
7. **It never ends.** "Stories never end", "endless chapters", "no fixed endpoint". The only ending is her
   stopping.

## 4. What makes a reply good: their own measure

Kaon trains its models on what real players do next (did she continue, how long was her next message, did she ask
for a rewrite). They turned that into rules and found the rules fall into nine groups. The share is how often each
kind of rule came up across 1,000 real conversations (Kaon Labs, 22 Oct 2026):

| | A good reply... | Share |
|---|---|---|
| C | answers her emotional state | 17% |
| D | shows inner psychology: a gap between what the character shows and what they mean | 16% |
| A | stays in character and in the setting | 13% |
| G | **leaves the turn open: room for her to act; never speaks for her; never treats silence as agreement** | 12% |
| I | uses physical action and the senses | 12% |
| H | holds a narrative style and tone | 9% |
| B | is grounded in what was already said | 7% |
| E | tracks relationship and power between them | 7% |
| F | moves the scene forward dramatically | 7% |

Models that scored higher on these nine kept players longer, in seven of eight live tests. Two more findings from
their essays:

- **Exciting is not the same as good.** Side-by-side votes favoured "more exciting and attention-grabbing" replies,
  but those did not make people stay. What they now measure is the whole session: does the story sustain.
- **A rewrite request is a complaint.** They subtract regenerations from the turn count ("net depth").

Their example of a rule written for one moment: when a player sends only a full stop, the reply must read it as
silence, not speak for her and not take it as agreement.

## 5. What goes wrong, in players' own words

From the most-agreed Google Play reviews and the hands-on tests:

| Complaint | Cause | Our position |
|---|---|---|
| "Repeating themselves, talking for the character, inconsistent details, ignoring things you say" (654 people agreed) | No author; a model drifting | We have an authored spine, character cards with red lines, and can check replies |
| Forgets after 10 to 12 exchanges; paid memory is a 600-character note | Short context | We keep the whole journal and every book |
| "Mix up characters and pronouns"; "scenery descriptions get repetitive" (Tickle) | Endless generation with no plan | Generated stretches stay short and return to authored beats |
| Every voice sounds the same; Tickle has no voice at all | Preset voices | Ours are directed per character and mood |
| Pictures rationed: 2 a day free | Cost | A cap per chapter, no meter shown to her |
| Ads every 5 to 10 messages; energy that runs out | Business model | None |
| Slow first load; lost chats after updates | Scale | Saved on her phone |

Everything they are weak at, an authored game already has. The one thing they have and we lack is rule 7 and
rule 4: **she cannot yet make the next thing happen, and she cannot yet reshape it.**

## 6. Why Coraline is the right book for this

The other mother *is* a personalisation engine. She builds a world out of what the child wants, watches what
Coraline does next, and adjusts. Kaon's slogan, "generated for the individual", is the beldam's method.

That gives Coraline a structure no other book has:

- **The real house is authored.** Filmed, fixed, the same every time. Dull on purpose (the book opens on boredom).
- **The other house is generated.** It answers her. Whatever she reaches for is there. It is more fun than the
  real house, and that is the trap.
- **And it decays.** The map already has the copy degrade in four states. What she imagined in Episode 2 comes back
  slightly wrong in Episode 3, a photograph in Episode 4, a scribble at the end.

So the free "what happens next" play is not a mode bolted onto the book. It is the other mother's bait, and the
player feels the book's argument: the world that gives you everything you ask for is the one to leave.

## 7. What Coraline takes, feature by feature

Ordered by what it takes from. Costs are rough: prose about ¥0.001 a beat, a still about ¥0.46.

### From the shared grammar

1. **A hook card for every chapter.** One sentence, second person, a situation with someone: "The woman at the
   stove has your mother's voice and buttons for eyes. She has made your favourite." Replaces chapter title cards.
   Follows the immersive-opening rule (no pages of words).
2. **Three ways to move in every other-house scene.** Tap an offer (built), type or say it (built), **tap a thing in
   the picture** (new use of the find gesture: tap the door, the snow globe, the mantelpiece, and that is her move).
3. **Replies that hand the turn back.** Section 8.

### From Emochi

4. **Imagine windows.** In the other house only: "What do you do?" She types anything; a short beat answers over a
   first-person still; two or three rounds; then the spine calls her back (dinner, the cat, a rat). Moves FOG,
   CAT_TRUST and COURAGE by the book's rules.
5. **Diary pages ("Moments").** After each chapter, a page written by someone in the story about what she did:
   the cat ("She apologised. Few do."), and later the other mother ("She did not eat today. She will."). Built from
   her real choices. Shown on the reading table. The cheapest feature here and likely the most affecting.
6. **Memory she can feel.** One line of recall per chapter drawn from the journal. The cat quotes her.

### From Tickle

7. **The director's note.** In an imagine window, a small "Not like that" opens three taps: *gentler*, *stranger*,
   *faster*, or her own words. One rewrite. This is Tickle's "more tension, more sweetness" and Emochi's regenerate,
   kept inside the story.
8. **Endless chapters, after the ending.** "The flat is yours": free play with the cat, the neighbours and the mice,
   no spine, until she closes the door.

### From Yatoon

9. **Imagined beats arrive as comic panels.** One to three panels per beat in the book's ink-and-wash look, not a
   single still. Cheaper than video, faster to make, and it marks what she imagined as different from what was
   filmed. **Her panels are kept as her own comic of the chapter** on the reading table.

### From Branches

10. **Go back to a fork.** The end-of-part card already shows roads taken and not taken. Add: tap a road not taken
    to replay from that fork, keeping the first road's ending on the shelf. This is their "replay button" and
    Ultra-tier branching.

### From Loopcat

11. **Three seats, used where the book offers them.**
    - *Story* (the default): she is Coraline in the scene.
    - *Close* (their "Crush"): one-to-one scenes in first person with a single character: the cat on the wall, the
      other mother at the kitchen table, the other father in the cellar.
    - *Director* (their "Movie"): **the other Miss Spink and Miss Forcible's theatre.** The book's show never ends
      and pulls Coraline onto the stage. Here she directs it: tell the cast what to perform, and they do, while the
      audience of dogs reacts. The soul hidden in the theatre (4.3) is found by directing the show to reveal it.
12. **"Your reply becomes the next scene" on video**, once, at the one moment it is worth it. A single live-made
    clip from her words is slow and costly on our gateway (about 3 minutes, about ¥3), so not during play. Offer
    instead: the picture she liked most in a chapter is filmed overnight and waits in the library next time.

### Not taken

Ads, energy and credits. Model flavours. A persona form (she is herself). Community characters. Stories with no
ending: ours end, on video, and free play comes after.

## 8. Rules into tools

Per the standing rule that every rule lives in a tool with a failing check:

- **Dialogue prompt:** add the nine dimensions as instructions, with G first: end on an open moment; never write
  what Aurie says, does or feels; a short or empty line from her is silence, not consent.
- **`check-replies` (new):** run a fixed set of test turns per character through the live prompt and score each
  reply against the nine groups, the way Kaon does. Fails if a reply speaks for Aurie, repeats a line from the last
  four turns, contradicts the card's red lines, or closes the scene without an exit.
- **Player signals, read quietly:** her line length, typed versus tapped, and each "Not like that". Long typed lines
  mean offer more imagine windows; mostly taps mean offer fewer and shorter. No setting for her to manage.
- **`check-story`:** every other-house scene offers all three ways to move; every imagine window names the beat that
  calls her back; no imagine window sits in the real house.
- **Faces:** imagined panels are first-person or show others; Aurie's face only through the likeness audit.
- **Offline:** imagine windows, diary pages and director scenes need the internet; offline they are skipped and the
  authored beat plays, as talks already do.

## 9. Before building: three things worth doing

1. **Ask Charmaine for ten minutes of screen recording** of her playing Emochi, or five screenshots of moments she
   liked. That is the best evidence available and I cannot get it myself.
2. **Pilot in one scene, not a chapter.** Build 2.3 (exploring the other flat) with items 2, 4, 7 and 9, plus the
   reply rules in section 8. Play it. Decide the rest from how it feels.
3. **Then the chapter**, adding 1, 5, 6 and 10; the theatre (11) arrives with Episode 4; free play (8) with the
   ending.

## Sources

Company, read directly on 2026-11-11:
- https://www.kaon.io/ and https://www.kaon.io/products
- https://www.kaon.io/writing/mission (19 May 2026)
- https://www.kaon.io/writing/toward-understanding-people (19 May 2026)
- https://www.kaonlabs.com/ (research directions)
- https://www.kaonlabs.com/writing/autorubric (22 Oct 2026; the nine dimensions)
- https://www.kaonlabs.com/writing/session-ab (24 Sep 2026)
- https://www.kaonlabs.com/writing/offline-evaluation-is-dead (1 Mar 2025)
- https://emochi.com/ , a live character card, and https://emochi.com/subscribe

Store listings, read directly on 2026-11-11:
- Emochi: https://play.google.com/store/apps/details?id=com.flow.mobile
- Tickle: https://play.google.com/store/apps/details?id=com.ticklestory.mobile and https://apps.apple.com/us/app/tickle-infinite-tales/id6760343135
- Yatoon: https://play.google.com/store/apps/details?id=ai.yatoon.app and https://yatoon.ai/
- Branches: https://play.google.com/store/apps/details?id=com.branchees.mobile
- Loopcat: https://play.google.com/store/apps/details?id=ai.loopcat.app and https://loopcat.ai/

Press:
- https://gamesbeat.com/kaon-ai-raises-60m-for-genai-entertainment/ (8 Jul 2026)
- https://www.pymnts.com/news/artificial-intelligence/2026/kaon-uses-ai-to-build-a-different-video-story-for-every-viewer/ (30 Jul 2026)
- https://siliconangle.com/2026/07/08/kaon-ai-raises-60m-build-next-generation-ai-driven-interactive-entertainment/
- https://finance.yahoo.com/technology/ai/articles/ai-start-kaon-ai-raises-130000766.html (Variety, syndicated)
- https://www.gmac.com/resources/learners/business-programs/student-experience-roi/mba-sparked-journey-ai-entrepreneurship (29 Oct 2025)

Hands-on reviews:
- https://aicompanionguides.com/blog/emochi-review-2026/ (14 Sep 2026)
- https://dreamgen.com/blog/articles/emochi-ai-review (5 Mar 2026)
- https://www.ainycity.com/2026/07/emochi-ai-character-creation-guide.html (8 Jul 2026)
- https://pocketanimus.com/reviews/emochi-review/ (24 Jul 2026)
- https://botandbae.com/emochi-review/ (19 Oct 2026)
- https://online.hitpaw.com/learn/how-to-use-emochi.html
- https://www.roborhythms.com/what-is-flowgpt/ (28 Oct 2026)
- https://ai.miraheze.org/wiki/Emochi (community wiki, largely unsourced)
