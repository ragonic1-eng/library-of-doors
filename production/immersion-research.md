# What makes a story game addictive, and what ours was missing (2026-11-05)

Owner's brief: "many scenes give only limited choice, some one choice; when the character replies I don't know how the
reply can be more interesting or open a new branch; research the genre, the critics and the players, and improve the game."

## What players and critics say (sources at the end)

1. **Hollow choices destroy trust.** The commonest complaint about Telltale, Episode, Chapters and Choices is that the
   options look big and change nothing ("every path ends up in the same place"; "if my choices don't affect anything, why
   care about making them"). The academic work agrees: perceived autonomy is what drives immersion, and a choice that is
   really a paywall or a dead button reads as an insult.
2. **Consequence must be seen, not just stored.** Detroit: Become Human's flowchart, shown at the end of every chapter with
   the roads not taken, is the single thing its players credit for replaying; Quantic Dream says it is why people play
   again. Life is Strange and Telltale's "X will remember that" is loved when the memory later pays off and mocked when it
   does not. Delayed consequences are the strongest kind ("a cut-scene three minutes later, or two episodes on").
3. **Dialogue is the game when every line is a fork.** Disco Elysium's players call its dialogue "the gameplay": every
   reply opens three or four stances, some of them the player's own inner voices, and a brusque line can "shut someone down
   forever". Reviewers single out the moment-to-moment feeling that the next line is theirs to choose.
4. **Free text works when the character remembers and the world answers.** AI Dungeon and Character.AI are praised for
   letting the player say anything and for personality-driven replies; they are damned for "storyteller dementia" (forgotten
   threads), personality drift, repetition, moderation interruptions and ads. Live-generated romance novels advertise exactly
   two things: free input, and memories that carry into later conversations.
5. **Shallow branches, merged quickly, with a few that reshape the arc.** Designers' consensus: branch for the handful of
   choices that change the story; handle the rest with tone, state and callbacks; make the consequence of each option
   readable before and after; fail forward rather than dead-end.

## Where our game stood

The engine already did the hard part: 96 scenes, 150 places where an earlier choice changes a later beat, echoes that
later characters repeat, trust and fear per character, a conversation on 49 scenes where anything she types is answered
in character and can fire an authored consequence. The gaps were in what the player *feels*:

- **12 scenes ended on one button and 30 on two.** In the talk scenes the real variety was in what she said (the
  consequences), but the scene always closed on the same single line, so it read as no choice at all.
- **After a character spoke, the player saw a blank box.** The static Ideas list repeated the same questions whatever
  had just been said. Nothing suggested how the moment could turn, which is the owner's "I don't know how the reply can
  be more interesting or open a new branch".
- **Consequences were invisible at the time they paid off.** The 150 callbacks fire silently; only the end-of-part card
  listed "what the world remembers", and never what she chose, or what she could have chosen instead.
- **Some flags were set and never read** (ORPHEUS_PROMISE, PITIED_DEE, READ_HER_PAGE, LUCIFER_AMUSED, JOHANNA_CONFIDED,
  SORRY_ORPHEUS, KNOWS_DESIRE_PLOT): choices that truly changed nothing.

## What was built (2026-11-05)

1. **Live offers.** Every character reply now carries three short things Aurie might say or do next, written by the
   model from that exact line, each a different stance (tender or honest; proud or cold; cunning, curious, or an action in
   *asterisks*). They appear under the reply as tappable lines, beside the free-text box; the static Ideas stay behind the
   button. Offers never repeat an authored exit or question, are at most 12 words, and vanish once the scene has decided.
   (Disco Elysium's forked lines, with free text kept: finding 3 and 4.)
2. **Roads you took.** Each end-of-part card now shows, before "what the world remembers", every decision of that part in
   her own words, with the other roads she did not take beneath it, and how the people she met now stand toward her
   (trusts you, fears you, does not trust you). Pure client code from the journal and the scene graph; nothing to author.
   (Detroit's flowchart: finding 2.)
3. **One-button scenes became decisions.** Nine talk scenes that closed on one line now close on two or three, each wired
   to a flag the later story already reads, or to a new payoff beat:
   Unity's dream (promise / gift / leave), the Three (thank / cold / go), Johanna (your word to be gentle, read back if
   the sand is taken coldly), Lucifer (challenge / threaten), Dee in the ruby (pity / break it), Destiny (read my page
   first / go in), Unity's gift (accept / refuse, and she takes it anyway: no ally earned), Orphea's price (promise /
   refuse, read back at the shrine), Delirium (apologise / order her, and her colours stay grey). Three pure transitions
   (the prayer, the stream, the list) no longer stop on a lone button.
4. **Dead flags given a reading**: ORPHEUS_PROMISE is read at the shrine; JOHANNA's word at the curse.

## Not built, and why

- Visible trust meters or a flowchart during play: the research is split (numbers break the fiction); we show standing in
  words at part ends only.
- Dead-end endings for refusals (Unity, Orphea): the owner's rule is fail forward and video endings cost; refusals change
  the ally count and later lines instead.

## Sources

- [The Illusion of Choice: How Hollow Agency is Harming Video Game Stories (Wayline)](https://www.wayline.io/blog/illusion-of-choice-hollow-agency-video-games)
- [How Should I Respond to "Good Morning?": Understanding Choice in Narrative-Rich Games (ACM)](https://dl.acm.org/doi/fullHtml/10.1145/3532106.3533459)
- [The Illusion of Choice (Turning Page)](https://www.turningpagemag.com/2018/04/the-illusion-of-choice.html)
- [Episode: Choose Your Story reviews (App Store)](https://apps.apple.com/us/app/episode-choose-your-story/id656971078?see-all=reviews)
- [Games Like Episode but Without Gems (review tally of Chapters complaints)](https://www.cinelyai.com/blog/games-like-episode-without-gems)
- [Detroit: Become Human review (PowerPyx, on the flowchart)](https://www.powerpyx.com/detroit-become-human-review/)
- [Detroit: Become Human flowchart feature (PlayStation LifeStyle)](https://www.playstationlifestyle.net/2019/07/15/detroit-become-human-flowchart/amp/)
- [Life is Strange review (GamesRadar, on consequence cues)](https://gamesradar.com/life-strange-review)
- [Life Is Strange: interview with Jean-Maxime Moris (God is a Geek)](https://www.godisageek.com/2015/01/life-is-strange-interview-with-creative-director-jean-maxime-moris)
- [Disco Elysium review (RPG Site)](https://rpgsite.net/review/9157-disco-elysium-review)
- [Disco Elysium: The Kotaku review](https://kotaku.com/disco-elysium-the-kotaku-review-1839723176)
- [Disco Elysium user reviews (Metacritic)](https://legacy.prod.metacritic.com/game/pc/disco-elysium/user-reviews)
- [AI Dungeon in 2026 (Tom's Gaming)](https://tomsgaming.com/2026/10/24/ai-dungeon-in-2026-the-longing-shall-continue-review/)
- [AI Dungeon vs Character AI: 2026 comparison (WeavAI)](https://weavai.app/blog/en/2026/06/26/ai-dungeon-vs-character-ai-2026-comparison/)
- [Best AI RPG apps 2026 (StoryRoll)](https://storyroll.app/blog/best-ai-rpg-apps-2026)
- [Branching Narrative Design: Systems, States, Consequence (PulseGeek)](https://pulsegeek.com/articles/branching-narrative-design-systems-states-consequence/)
- [Narrative Branching (Crafting Play)](https://crafting-play.vercel.app/game-design/frameworks-and-models/dork-model/narrative-branching/)
- [Design patterns in choose your own adventures (Troy Press, after Emily Short)](https://troypress.com/design-patterns-in-choose-your-own-adventures)
- [Immortality reviews (OpenCritic)](https://opencritic.com/game/13590/immortality/reviews)
