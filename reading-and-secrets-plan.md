# The Reading and the secrets: plan (v0.1, 2026-10-26)

The owner asked (2026-10-26) that every book end with a personality test and evaluation report, as The Sandman does. They also asked for research into what makes people want to play to the end to get their report, and whether easter eggs could build up to the final chapter. This is the plan. Nothing is built until the owner says which parts to make.

## What exists today

- **Her Reading** (`app/src/app/api/reading/route.ts`, `components/Reading.tsx`): at a book's end, Lucienne writes a report from the choices Aurie actually made. It has an archetype, a tagline, scored dimensions each tied to a real choice, strengths, shadow, fears and love, three defining moments word for word, and a letter. It also counts "endings found" across playthroughs.
- Only The Sandman has a story-specific lens (`LENS.sandman`: "what kind of Dream she is", her realm, the dreams she gives, her nightmare). Neverwhere would get the generic report.
- Talks already support hidden **triggers** (say the right words, an exit opens), Death meets her at every dead end, and Neverwhere carries six echoes of her Sandman save.

## What the research says makes people want their result

1. **It is about me, and it is flattering but specific.** People rate favourable descriptions of themselves as accurate (the Barnum effect). A result works best when it sounds personal and quotes real evidence, which ours does by naming her own choices. ([Slate on BuzzFeed quizzes](https://www.slate.com/articles/life/culturebox/2014/01/buzzfeed_quizzes_taking_over_facebook_feeds_what_makes_them_so_shareable.html); [Southampton, self-knowledge and online quizzes](https://generic.wordpress.soton.ac.uk/aura/self%e2%80%90knowledge-of-personality-and-online-quizzes))
2. **A story told one reveal at a time, not a chart.** Spotify Wrapped works as slides, one punchline each ("Listening Age"), with bold, simple visuals built to be screenshotted. ([nogood.io on Wrapped](https://nogood.io/2025/01/20/spotify-wrapped-marketing-strategy/); [ADMA](https://adma.com.au/resources/personal-shareable-no-strings-attached-the-winning-formula-behind-spotify-wrapped))
3. **Seeing the paths not taken.** Detroit: Become Human's flowchart shows every branch, with the unfound ones locked. It drives replays and discussion (one estimate: four playthroughs to fill it). ([Lagrange on Detroit's players](https://discourse.igelsociety.org/t/individualized-communal-experience-players-of-detroit-become-human/389); [Kotaku](https://www.kotaku.com.au/?p=868437))
4. **The game watches how you play, not only what you pick.** Silent Hill: Shattered Memories builds a psychological profile from behaviour (pace, what you look at, how long you take) and changes the game and its closing profile to match. ([Nintendo Life interview](https://nintendolife.com/news/2010/01/interview_climax_silent_hill_shattered_memories); [Siliconera](https://www.siliconera.com/silent-hill-shattered-memories-initially-sets-scares-based-on-these-questions/))
5. **The game remembers.** Undertale's characters remember earlier runs and reloads ("I know what you did"), which gives choices weight and makes secrets feel earned. ([GiantBomb, Flowey](https://giantbomb.com/wiki/Characters/Flowey); [RIT Reporter](https://reporter.rit.edu/?p=5437))
6. **Collect them all, unlock the true ending.** Hidden tokens across the game unlock a secret ending (Tattletail's 22 eggs; Chrono Trigger's developer room). ([CheatCC, secret endings](https://cheatcc.com/articles/the-10-most-epic-secret-endings-of-all-time/))

## The proposal

### A. A better Reading, at the end of every book (no media cost)

1. **A Neverwhere lens:**
   - **Her name in London Below** (a title earned from her choices, as the earl knights her: "Lady Aurie of …").
   - **Her Talent** (Door opens, Hunter hunts, the marquis trades: what is hers?).
   - **What she would trade at the Floating Market.**
   - **Who came back for her** (allies, from the flags).
   - **Her place in the Underside** (a station or district that matches her).
2. **"You and the book":** where she chose as Richard did in the novel, and where she didn't, with a "canon meter". She knows these stories, so this tells her something no quiz can.
3. **How she played, not only what she picked:**
   - how long she lingered over choices;
   - how often she talked versus tapped an Idea;
   - how often she went back after a dead end;
   - what she asked characters.

   The talks already log her words, so the Reading can quote something she typed herself.
4. **Told as slides, Wrapped-style:** one reveal per tap, then the full report.
   - **The fun numbers:** "Strangers trusted: 7", "Rats befriended: 1", "Times Death met you: 3".
   - **The archetype last**, as the big reveal.
   - **A saveable card:** one image she can keep or send.
5. **An ending map:** every ending and dead end as a door, the found ones open and the rest locked, with a one-line hint for each. It carries over between playthroughs.

### B. Secrets that build to the final chapter

1. **Matthew's feathers (across every book).** Lucienne's raven, Matthew, hides in one picture per chapter. Tap him to keep a feather. The count shows in the library. All feathers open a secret room behind the library's last shelf. Cost: one image edit per chapter, about ¥0.5 each (about ¥15 a book).
2. **Hidden words in the talks (no media cost):**
   - Say the right thing to the right character and something extra opens.
   - **Examples:** "Mind the gap" to Old Bailey; asking the marquis about his coat; telling Death she's tired.
   - **What she gets:** a hidden line and a feather.
   - **Built on what exists:** the talk triggers are already there.
3. **Death remembers.** Each time Aurie dies, her sister's lines change ("Twice in one week, little sister"). Meeting Death at every dead end in a book opens a short scene: coffee with Death, as in the comic. That's one clip and two stills, about ¥5 a book.
4. **Cross-book echoes:** more of what the Sandman save already does. A choice in one book pays off in the next, and each Reading notes it ("You were kind to Hob; in London Below you were kind to Anaesthesia. You keep doing that.").
5. **The true ending, in the final chapter of the series.** With every feather found, the last door in the library opens on something only the owner can make: a letter, voice note or video from them to her. The game is a gift, and this makes the deepest secret personal. About ¥8 for the room's pictures and clip; the letter is the owner's.
6. **Personal easter eggs:** small details from their own life hidden in the books.
   - **Examples:** a date on a door, a pet's name on a shop sign, a song on a busker's lips, their first meeting place on a Tube map.
   - **Cost:** nothing, if the owner gives me five to ten details.

### Suggested order

1. A1, A2, A4 and A5 for Neverwhere first. They are text and code only, and are ready by the time Neverwhere ends.
2. Then B2 (hidden words) and B3 (Death remembers), written into each batch as it is scripted.
3. Then B1 (the feathers) and the true ending (B5), once the owner approves the budget and decides on the letter.

Total extra media for both books, if everything is built: about ¥45 to ¥55 *est.*
