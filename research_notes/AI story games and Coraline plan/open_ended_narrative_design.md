# Open-ended, player-driven interactive stories with no fixed ending (LLM-written scenes, one player, phone)

Research notes compiled 2026-11-20. Scope: drama managers / story directors, storylets and quality-based narrative, emergent narrative and story sifting, the "what do I do now" problem, pacing without a script, closure without an ending, memory and callbacks, world consistency, mobile input UX, and 2023-2026 player studies of LLM story games. Every cited line carries its source; "Inferences" are my reasoning from those sources, not sourced facts.

Source-quality legend used below: [peer] = peer-reviewed paper; [pre] = arXiv preprint (not peer reviewed); [talk] = developer talk/slides; [dev] = developer interview/blog; [2nd] = secondary/fan/press source; [anec] = anecdotal review or forum.

---

## 1. Without a fixed ending, what gives a session and a whole playthrough shape and meaning?

### Takeaway
Shape comes from (a) an explicit arc model the system steers toward even when content is generated (tension curves, beats, modelled narrative arcs), (b) bounded, completable units nested inside the endless whole (storylets that close, stories grouped into "seasons", scenes with end conditions), and (c) accumulated history that the world visibly carries forward. Player studies show people still seek narrative closure in open LLM games and complain when scenes end opaquely, so "no ending" must not mean "no endings".

### Cited Findings

**Players still want closure inside open systems**
- In a qualitative study of 10 people playing and replaying AI Dungeon (GPT-3/GPT-J), players' mental models moved from "a linear or branching story" toward "nearly endless possibilities"; the three motivations for replay were narrative closure, narrative incoherence, and expectations of variation. Uncertainty about how the system works and about what the player is trying to achieve shaped their choices. (Yong & Mitchell, ICIDS 2023, Kobe, Nov 2023) [peer] — [Springer](https://link.springer.com/chapter/10.1007/978-3-031-47655-6_24); [researchr record](https://researchr.org/publication/YongM23). Note: only the abstract was readable; full text paywalled.
- In a 12-person within-subject study of a hybrid authored+LLM RPG ("Escape from Fort Joy", nine scenes), "Opaque Endings" (scenes ending without the player understanding why or how) were reported by 7/12 players with flat generation vs 3/12 with an authored backbone; residual opaque endings came from the system being unable to tell a refusal from a postponement in player input. (Sun et al., Duke Kunshan/Duke, arXiv 2611.01954, Nov 2026) [pre] — [arXiv](https://arxiv.org/html/2611.01954)
- In the LIGS emergent-narrative study, a participant complained that the story did not branch out from predefined choices to a conclusion (i.e., wanted a reachable conclusion). (ACM CHI EA 2025) [peer, snippet only] — [ACM](https://dl.acm.org/doi/10.1145/3706599.3720212)

**Arc models that give shape without a script**
- Façade's drama manager sequences small, interruptible, player-influenceable "beats" to shape tension toward an Aristotelian arc; beats are selected by preconditions plus how well their effects fit the target tension curve, and low-tension beats tend to precede high-tension ones (a partial order, not a fixed sequence). (Mateas & Stern, TIDSE 2003) [peer] — [paper PDF](https://users.soe.ucsc.edu/~michaelm/tenurereview/publications/mateas-tidse2003.pdf); [IDSwiki](https://tecfalabs.unige.ch/mediawiki-narrative/index.php/Facade)
- Façade's beat sequencer managed a library of 27 beats, choosing the next when the current one ends or is interrupted; a separate beat-goal sequencer varied goals inside the active beat based on player input. (Mateas talk summary, 2008) [2nd] — [Zarf's blog](https://blog.zarfhome.com/2008/11/michael-mateas-talk-on-facade)
- Story managers replace a hand-unwound story graph with a policy for choosing the next story event, sampled from a distribution computed from beat knowledge and the desired tension curve. (Beyond Story Graphs abstract) [peer abstract] — [DH abstracts](https://dh-abstracts.library.virginia.edu/works/7908)
- Hidden Door (commercial LLM story game) says it models narrative arcs explicitly, in several ways, and pre-generates or hand-writes trope fragments in its engine; a game-state layer (Postgres) is updated every turn and a separate layer writes the prose. (Founder interviews 2022-2025) [dev] — [AI Gamechangers](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative); [GamesBeat](https://venturebeat.com/games/hidden-door-reveals-its-ai-powered-narrative-game-building-platform/)
- Emily Short warns that sequencing purely by salience can produce a bad ending a human author would have placed deliberately; she suggests some state variables should explicitly track dramatic arc. Left 4 Dead and Firewatch avoid drift by keeping a gameplay arc outside the salience matching that supplies shape. (emshort.blog, Apr 2016) [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)

**Bounded units inside an endless whole (Failbetter model)**
- Fallen London is built from storylets unlocked by "qualities" (numerical state); short arcs slot together and players invent their own connections between them; repeatable, re-enterable content is the norm, and later stories can add callbacks to earlier content via special branches gated on inventory. (Short, 2016) [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)
- Fallen London's Exceptional Stories were released episodically, and some early ones were grouped into seasons of three, with extra content granted on completing a season. [2nd fan wiki] — [Fallen London Wiki](https://fallenlondon.wiki/wiki/Exceptional_Stories_(Guide)); [Wikipedia](https://en.wikipedia.org/wiki/Fallen_London)
- Fallen London players describe two kinds of "ending" in a game with no end: distant "destinies" that hint at far-future outcomes, and very long ambitions that remain unresolved for years; one player reported feeling closure after finishing a storyline and then drifting until new content gave direction. [anec forum] — [Failbetter forum "Ambitions and Endings"](https://community.failbettergames.com/t/ambitions-and-endings/15880)

**History as meaning**
- Kaon Labs (research arm of Kaon AI, formerly FlowGPT; $60M raise July 2026) argues generated entertainment should behave less like a feed and more like a world that keeps its history: each session should leave a lasting mark on what follows rather than vanishing when the window closes. The essay offers no metrics or user study. (19 May 2026) [dev essay] — [Kaon "Let the world grow because of you"](https://www.kaon.io/writing/mission); [SiliconANGLE](https://siliconangle.com/2026/07/08/kaon-ai-raises-60m-build-next-generation-ai-driven-interactive-entertainment/)
- Shadow of Mordor's Nemesis system: enemies remember past encounters and change what they say and do; designer Michael de Plater said that watching an enemy remember past fights and react by personality makes the world feel more alive, and players build unique stories through a series of encounters with personal villains. [dev interview via press] — [Gameranx](https://gameranx.com/updates/id/20914/article/middle-earth-shadow-of-mordor-s-enemies-remember-players/); [GamesRadar](https://gamesradar.com/shadow-of-mordor-excellent-nemesis-system)

### Inferences
- Three nested time scales give an endless story shape: the **beat** (one reply/exchange with a micro-turn), the **episode/chapter** (a storylet cluster with an explicit end condition and a payoff), and the **season/arc** (a long ambition that may never fully close but visibly advances). Closure is delivered at the episode level; open-endedness lives at the season level. This mirrors Fallen London's seasons and Façade's beat/arc split.
- Because players replay AI Dungeon partly to reach closure, an open-ended game that never offers a "this part is done" moment is likely to cause either abandonment or reroll-style gaming of the system.
- "Opaque endings" suggest the end of each unit must be legible: the player should see why the chapter closed (a goal reached, a door shut, a rest taken) and what is now open.
- Meaning comes from the world carrying the player's past forward (Nemesis, Kaon) more than from any final scene; callbacks are the cheapest source of meaning available to an LLM writer because they only require retrieval of stored events.

### Gaps
- No controlled study found that compares session satisfaction with vs without explicit chapter/season framing in an LLM story game.
- Alexis Kennedy's essay on the difficulty of endings in Fallen London is referenced on the forum but I did not locate the original text.
- Full text of Yong & Mitchell (2023) not accessible; only abstract-level findings are reported.

---

## 2. What techniques keep tension and a sense of danger when the player can do anything?

### Takeaway
Tension in unscripted play is managed as a measured quantity with a cycle (build-up, peak held briefly, enforced relax), driven by a director that watches the player's state, plus an antagonist or world that remembers and reacts. Over-permissive LLM game masters kill tension (everything succeeds, the game "stalemates"); constraining outcomes and nudging toward goals restored engagement in a controlled comparison.

### Cited Findings

**Left 4 Dead AI Director (pacing model)**
- Mike Booth's 2009 slides list "Generate Dramatic Game Pacing" among the AI's core goals, alongside robust behaviour, competent player proxies and replayability. (Valve, 2009) [talk] — [Booth slides PDF](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
- The Director cycles through Build Up, Peak and Relax modes based on survivor "intensity"; when intensity crosses a threshold the game sustains the peak briefly then relaxes; the official script example sets SustainPeakMinTime = 5 and SustainPeakMaxTime = 10 (seconds); mobs can only spawn in the BUILD_UP state, and after a horde spawning stops so the game rolls into Relax. [official wiki] — [Valve Developer Wiki: L4D2 Director Scripts](https://developer.valvesoftware.com/wiki/L4D2_Director_Scripts)
- A course lecture describes the Director as creating peaks and valleys of intensity modelled on Counter-Strike's proven pacing. [2nd academic lecture] — [U. Denver lecture](https://www.cs.du.edu/~sturtevant/s13-ai/lecture2.pdf)
- Evolve's developers (L4D veterans) explicitly carried the "action peaks and valleys" idea forward. [press] — [Shacknews](https://shacknews.com/article/82787/how-evolve-assures-action-peaks-and-valleys)
- Caveat: exact weighting of intensity inputs is not confirmed by primary sources found.

**Façade (dramatic tension curve)**
- Beats are triggered by the current tension level, updated during play; the manager picks beats whose effects best fit the desired Aristotelian tension arc. [peer + 2nd] — [Mateas & Stern 2003](https://users.soe.ucsc.edu/~michaelm/tenurereview/publications/mateas-tidse2003.pdf); [Electronic Book Review](https://electronicbookreview.com/?p=1401)

**LLM game masters: permissiveness destroys stakes**
- In a solo-RPG GM comparison (single-prompt GPT-4 "static" GM vs two-agent ReAct "agentic" GM: a Narrator with WoundCharacter/HealCharacter/Battle tools and an Archivist that logs world changes), N=12 counterbalanced, Player Experience Inventory: the agentic version scored higher on Mastery (0.68→2.33, p=.004), Goals and rules (1.35→2.39, p=.018), Story interesting (1.17→2.33, p=.019), Immersion (1.64→2.42, p=.034), Coherent story (1.00→2.25, p=.040), Curiosity (1.83→2.57, p=.047), Satisfaction (1.08→2.17, p=.047). Autonomy did not differ significantly (p=.194). (Jørgensen et al., ACM CUI 2025, July 2025) [peer] — [arXiv 2502.19519](https://arxiv.org/html/2502.19519v2)
- Same study: players said the static GM was too permissive (e.g., unintended outcomes simply happened) and was "stalemating" the game; the agentic GM kept the story moving by nudging players toward goals. Authors conclude that constrained flexibility can enhance engagement. One participant contrasted being guided by a game master (agentic) with guiding the game master (static). [peer] — [arXiv 2502.19519](https://arxiv.org/html/2502.19519v2)

**A reactive, remembering antagonist**
- Nemesis system: defeated or victorious orc captains remember, gain levels, get promoted, or die; critics argue it works because it turns player failure into emergent narrative and opens new opportunities for failure. [press/reviews] — [GamesRadar](https://gamesradar.com/shadow-of-mordor-excellent-nemesis-system); [Gameranx](https://gameranx.com/updates/id/20914/article/middle-earth-shadow-of-mordor-s-enemies-remember-players/)
- For Shadow of War, Monolith's GDC talk framed the goal as enemies players love to hate and hate to love. [talk] — [GDC Vault](https://www.gdcvault.com/play/1025150/contactUs); [Game Developer](https://gamedeveloper.com/design/upgrading-the-nemesis-system-for-i-middle-earth-shadow-of-war-i-)
- Hidden Door's engine carries past events into later scenes; the founder's example was an offended character returning later as an enemy. [dev] — [PC Gamer interview, 2023](https://www.pcgamer.com/hidden-door-pc-gaming-show-2023-interview/)

**Stakes through goals and collectibles in an LLM game**
- 1001 Nights (AIIDE 2023): the player, as Shahrzad, steers an AI King to tell tales containing target keywords; each keyword realized in the story becomes a weapon; after four weapons the game shifts to a battle phase against the King. The free-text conversation is thereby attached to a concrete, dangerous goal. [peer] — [AIIDE 2023](https://ojs.aaai.org/index.php/AIIDE/article/view/27539); [ar5iv](https://ar5iv.labs.arxiv.org/html/2308.12915)

### Inferences
- A cheap LLM "director" can track a single intensity number per session (raised by threats, discoveries, antagonist moves; lowered by safe places and rests) and pass the current phase (build / peak / relax) into the writer prompt, with hard rules: no new threats during relax; a peak lasts one or two beats then must resolve; relax is followed by a hook. This is the L4D cycle translated to scene beats.
- Danger needs consequences the system will actually apply. The CUI 2025 result suggests an LLM left alone will let the player succeed at everything; outcomes should be decided by state/tools (or a separate judge call) before prose is written, and the prose should not be allowed to overrule them.
- Make failure productive rather than terminal (Nemesis): a lost encounter changes the antagonist and the world, rolls the player to a safe place, and seeds a revenge hook. This keeps danger real without punishing with lost hours.
- An antagonist with its own off-screen clock (it advances whether or not the player engages) supplies tension even when the player wanders; a remembered grudge supplies personal stakes.

### Gaps
- No LLM-specific study found that measures perceived danger or tension directly; evidence is from classic games and adjacent GM studies.
- Primary data on how the L4D intensity value is computed were not confirmed.

---

## 3. How should a system decide when to introduce authored moments versus follow the player?

### Takeaway
The converging pattern (Façade, storylets, Dramamancer, hybrid LLM systems) is: always respond to what the player just did; keep a pool of authored moments each with an eligibility condition; check conditions after every player turn; insert an eligible moment woven into the reply rather than as a cut-away; if nothing fires for N turns, fire a timed/fallback moment; if the player drifts far, abort the current beat and pick another rather than refuse. Redirect through the fiction, never by flat refusal.

### Cited Findings

**Condition-gated authored events (storylets)**
- Dramamancer (Jan 2026): authors write a story schema of Style, Characters, Scenes (setting, verbatim opening line) and Events modelled as storylets with a condition and an outcome. An interpretation LLM call runs after every player input and returns which conditions are satisfied; an instantiation call writes the next line, weaving satisfied outcomes in "organically", possibly across several lines, and must respond closely to the latest player input whether or not an event fired. A condition can be null, firing after a set number of lines (a timeout trigger). A "pause" flag decides when meaningful progress has happened and the player should be asked for input. No player study reported. (Wang, Sun, Wang, Roemmele, Chung, Kreminski, arXiv 2601.18785) [pre] — [arXiv](https://arxiv.org/html/2601.18785)
- Storylets are commonly decomposed into prerequisites, content, and effects on world state (Kreminski's 2018 design-space survey, summarized by Short). [dev] — [emshort.blog, Jan 2019](https://emshort.blog/2019/01/06/kreminski-on-storylets/)
- Salience-based selection: from a large pool, pick the most specific content whose conditions match the current world state; break ties randomly; start with broad defaults and add specific variants over time (Left 4 Dead dialogue, Firewatch). Weight tuning is trial and error; Short suggests a few constants ("a little / a medium amount / a lot"). [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)
- Waypoint narrative (Glass): NPCs path-find through conversation topics toward authored trigger topics; the player can redirect; the system recovers from unexpected input and returns to authored beats; used routes are down-weighted, so fallback text is needed when no route remains. [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)

**Similarity thresholds for authored vs generated**
- The self-evolving hybrid system embeds player input (MiniLM-L6-v2) and compares it to authored node embeddings: cosine ≥0.70 selects the best authored node; 0.40-0.70 triggers real-time LLM generation; below that the player stays in freeform exploration. Authored structure improved coherence and NPC consistency (+0.5 each on 5-point scales) and memory failures fell from 9/12 to 2/12 players, at a small agency cost (−0.2). An offline LLM optimizer that patched prompts between rounds raised coherence 3.9→4.2 and NPC consistency 4.3→4.6 (p<0.05) and cut "choice stagnation" from 8/12 to 2/12. Limitation: similarity captures topic, not intent. (Sun et al., arXiv 2611.01954, Nov 2026; N=12) [pre] — [arXiv](https://arxiv.org/html/2611.01954)

**Abort-and-reselect; redirect in-fiction**
- Façade aborts a beat and selects another if the player's behaviour drifts too far from the beat's assumed context. [peer abstract] — [Beyond Story Graphs](https://dh-abstracts.library.virginia.edu/works/7908)
- SENNA ("Guiding, Not Railroading", ACM): a multi-agent system for narrative redirection in LLM role-playing games; in its user study, redirection methods preserved coherence without hurting perceived autonomy, while flat refusals were poorly received; most participants felt it balanced agency and coherence, with occasional moments where constraints felt arbitrary. [peer; abstract-level only, full text returned HTTP 403] — [ACM DL](https://dl.acm.org/doi/full/10.1145/3742413.3789218)
- Quest of Aivengarde compared fixed choices, a hybrid of choices plus free text, and fully open dialogue; systems allowing free input while keeping hidden structural constraints (gated knowledge release, quest validation modules) mitigated the freedom/structure tension. [peer, snippet only] — [ACM DOI](https://doi.org/10.1145/3815598.3815622)
- A 2026 benchmark of long-horizon consistency reports that narrator agents sometimes redirect player actions without a coherent causal chain (i.e., redirection itself can break coherence if not motivated in-world). (Ma et al., arXiv 2608.08160, Aug 2026) [pre; search-snippet level, PDF text not extractable] — [arXiv](https://arxiv.org/pdf/2608.08160)

**Emergence comes from player exploration**
- In a GPT-4 NPC mystery text adventure played by 28 gamers, logs were converted to node graphs; players discovered emergent narrative nodes not in the original narrative, and those who produced the most emergent nodes tended to enjoy games of discovery, exploration and experimentation. (Peng et al., Microsoft Research, IEEE CoG 2024) [peer] — [arXiv 2404.17027](https://arxiv.org/abs/2404.17027)

### Inferences
- Decision rule, in order, per player turn: (1) classify intent (act / ask / move / refuse-or-postpone) and update state; (2) resolve consequences from state; (3) check authored-moment conditions; (4) if one is eligible and the director phase allows it, weave it into the reply; (5) if none has fired for N turns, fire the next timed moment (Dramamancer's null condition); (6) always end with live hooks.
- "Follow the player" should be the default and "authored moment" the interruption, but authored moments should be numerous and small (storylet-sized), so the system can almost always find one that fits where the player is, rather than pulling the player back to one big set piece.
- Distinguish refusal from postponement explicitly (a common cause of opaque endings in the Sun et al. study): if the player declines an authored hook, keep it pending and re-offer later in a different form, rather than closing it.
- Redirections must be motivated in-world (a sound, an NPC need, weather, a locked door with a reason) to avoid both "railroading" and causal breaks.

### Gaps
- Optimal N for timeout triggers and the right frequency of authored interruptions are not established by any study found.
- SENNA's quantitative results could not be read (403); only abstract-level claims are reported.

---

## 4. What does research say about player agency vs coherence trade-offs and about fatigue in endless generation?

### Takeaway
Across 2024-2026 studies (all small-n, mostly prototypes), adding structure improves coherence, consistency and satisfaction at only a small measurable cost to perceived agency, and often none; free-text input raises felt autonomy but also cognitive load, uncertainty and lowers trust without improving overall experience. Fatigue evidence is mostly anecdotal (loops, repetition, persona drift) plus the classic procedural-generation warning that unlimited variety reads as sameness unless differences matter mechanically. Engagement can also tip into compulsive use.

### Cited Findings

**Agency vs coherence**
- Structured vs flat generation: coherence +0.5, NPC consistency +0.5, agency −0.2 (5-point), immersion 4.0→4.3, handling of unexpected inputs 3.6→4.1, replay willingness 3.4→3.8; but authored structure can cause repetitive endings. (Sun et al., N=12, arXiv 2611.01954) [pre] — [arXiv](https://arxiv.org/html/2611.01954)
- Agentic GM with constrained flexibility: large gains in coherence, mastery, goals/rules and satisfaction; autonomy not significantly different. (Jørgensen et al., CUI 2025, N=12) [peer] — [arXiv](https://arxiv.org/html/2502.19519v2)
- SENNA: in-fiction redirection preserved coherence without reducing perceived autonomy; flat refusals were disliked. [peer, abstract] — [ACM](https://dl.acm.org/doi/full/10.1145/3742413.3789218)
- Killer on Board: mixed-methods (GUESS survey n=44 plus 10 interviews) on LLM-driven NPCs; they help emergent narrative but do not fully resolve the narrative paradox (agency vs authored plot). (Dec 2025) [peer, abstract] — [ACM/Springer](https://dl.acm.org/doi/10.1007/978-3-032-12408-1_9)
- DiriGent (ETH Zurich, 2025) frames a related tension between character believability and storyline adherence. [peer, snippet] — [PDF](https://cgl.ethz.ch/Downloads/Publications/Papers/2025/Che25b/Che25b.pdf)
- Orchid authoring study: participants stressed coherence between narrative stages. (ACM C&C 2025) [peer, snippet] — [ACM](https://dl.acm.org/doi/10.1145/3698061.3726906)
- Elsewise authoring study: players were cautious about how much agency LLM narratives really give; a participant noted that a chatbot's freedom is not the same as freedom in the game. (arXiv 2601.15295, 2026) [pre, snippet] — [arXiv](https://arxiv.org/pdf/2601.15295)
- AI Dungeon players shift toward "gaming the system" on replay, and narrative incoherence is itself a reason they replay (reroll). (Yong & Mitchell 2023) [peer] — [Springer](https://link.springer.com/chapter/10.1007/978-3-031-47655-6_24). AI Dungeon's "retry" button lets players re-generate outcomes. [2nd] — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- A study of genre and bias in AI Dungeon examined narrative drift and the moments players intervene to correct it. [peer journal] — [Hipertext.net](https://raco.cat/index.php/Hipertext/article/download/433301/527574/646184)

**Free text vs choices (cognitive load)**
- Randomized between-subjects study, N=130 ("Campus Culture Week"): LLM-driven NPCs with free-form input vs preset-option NPCs. LLM NPCs raised cognitive load (p<.001), mediated by expressive effort and response uncertainty; overall gaming experience did not improve (p=.195); perceived autonomy rose; usability and trust fell; load rose most in open-ended modules (content creation, relationship building); scenario effects significant (p<.001). (Hsu et al., arXiv 2604.10107, Apr 2026, v3 Oct 2026, under review at IEEE ToG) [pre] — [arXiv](https://arxiv.org/abs/2604.10107)
- A press summary of the same study reports the autonomy gain as 0.620 standard deviations and notes a confound: typing vs selecting was bundled with LLM vs scripted, so the cost of composing text cannot be separated from the cost of a generative character. [2nd] — [Gaming Intelligence](https://gamingintelligence.ai/news/llm-npc-cognitive-load-player-study)
- In the CUI 2025 GM study, participants said the agentic GM offered clearer options showing "what do you want to do?", whereas the static GM left them inferring what to do from long descriptions; "Goals and rules" rose significantly. [peer] — [arXiv](https://arxiv.org/html/2502.19519v2)

**Fatigue, repetition, sameness**
- Kate Compton's "10,000 bowls of oatmeal": a generator can make endless mathematically unique outputs that people perceive as the same; perceptual uniqueness, not mathematical uniqueness, matters. [dev] — [Game Developer: Practical procedural generation for everyone](https://gamedeveloper.com/design/practical-procedural-generation-for-everyone-); applied to text generation by Short — [emshort.blog, Sept 2016](https://emshort.blog/2016/09/21/bowls-of-oatmeal-and-text-generation/); formalized in [Rabii & Cook, "Why Oatmeal is Cheap", FDG 2023](https://pyrofoux.github.io/why-oatmeal-is-cheap/why_oatmeal_is_cheap_fdg2023.pdf) [peer]
- A 2026 commentary argues the key oatmeal-avoidance question is whether generated variation is connected to anything mechanical. [dev blog] — [Boris the Brave, July 2026](https://www.boristhebrave.com/2026/07/05/oatmeal-spice/)
- Bruno Dias (Voyageur) argues generative prose is built from many hand-written chunks (Voyageur contains thousands of words of hand-written prose) and should not be treated as a lesser substitute for authored text; his Improv tool generated planet descriptions that had to reflect each planet's independent factors (ecology, ideology, economy) so variety tracks real differences. [dev] — [Sub-Q, 2018](https://sub-q.com/making-interactive-fiction-using-generative-prose/); [ProcJam Improv tutorial](https://www.procjam.com/tutorials/en/improv); [Short on Voyageur, 2017](https://emshort.blog/2017/02/09/voyageur-impressions/)
- Anecdotal reports: AI Dungeon can get caught in loops restating earlier text almost verbatim, and long sessions without user intervention devolve into repetition or surreal tangents (2025 review of negative feedback) [anec] — [Bex blog, Apr 2025](https://bex.co/blog/2025/04/17/negative-feedback-on-llm-powered-storytelling-and-roleplay-apps); a reviewer testing 10 roleplay bots over several days found most failed to keep a persona consistent by day three and several fell apart at a plot twist [anec] — [Straight.com, 2026](https://www.straight.com/advisor/best-ai-chatbot-for-roleplay/)
- Kaon Labs (operator of a large consumer AI roleplay/story app) argues offline evaluation does not predict production outcomes at scale and that models topping public creative-writing benchmarks often underperform with real users; they evaluate 100+ model variants weekly via "Session AB" tied to sustained-interaction metrics. (Mar 2025; Sept 2026) [dev] — [Kaon Labs blog](https://www.kaonlabs.com/blog)

**Over-engagement**
- Thematic analysis of Reddit posts from 14 subreddits identifies "Escapist Roleplay" as one type of AI chatbot addiction; limitless conversation topics and multi-chat support draw users into prolonged sessions. (ACM, 2026) [peer] — [ACM DL](https://dl.acm.org/doi/10.1145/3772318.3790896)

### Inferences
- The agency/coherence trade-off is smaller than designers fear when structure is hidden and redirection is in-fiction; what players punish is visible railroading and flat refusal, not the presence of structure.
- Free text on its own is a cost on a phone: it raises effort and uncertainty. Pairing free input with a few offered actions (and a clear "what do you want to do?" framing) is likely to keep the autonomy benefit while cutting the load.
- Fatigue in endless generation is an oatmeal problem: prose variety without state change reads as sameness. Each beat should change at least one tracked thing (a relationship, an item, a clue, a place's condition, the antagonist's clock), and that change should be visible later.
- Long single sessions degrade LLM output (loops, drift). Deliberate rests and chapter breaks are therefore also a technical mitigation: they are natural points to summarize, compact context and reset the writer.
- Built-in rests also act as an ethical brake against the escapist over-use pattern.

### Gaps
- No peer-reviewed study found that measures boredom or fatigue over many sessions of an LLM story game; repetition evidence is anecdotal.
- No study isolates input modality (typed vs tapped vs spoken) while holding the LLM constant; the N=130 study bundles them.
- Most LLM player studies are N≈8-30, single-genre, self-report; effect sizes should be treated as indicative.

---

## 5. Concrete patterns that are cheap to implement with an LLM writer, a set of places with pictures, and pre-filmed clips (including "what do I do now", memory, consistency, and mobile UX)

### Takeaway
The cheapest robust architecture separates state from prose: a small structured world state updated every turn (by a separate call or tools), a pool of short authored storylets with conditions (many of which can be the pre-filmed clips and fixed places), a pacing director with a build/peak/relax phase, and a writer that must answer the player and end every beat with a few concrete hooks. "What do I do now" is solved by always-visible goals, rumours/hooks, a reactive antagonist and collections, not by long descriptions.

### Cited Findings

**State separate from prose (consistency)**
- Two-agent split: a Narrator writes the reply and calls outcome tools; an Archivist in the background updates character and environment records (JSON for all characters/environments) so it can decide whether to create or update an entity; this beat a single all-in-one prompt whose context loss grew with campaign length. Authors recommend few-shot examples in tool descriptions and splitting narration from state tracking. (CUI 2025) [peer] — [arXiv 2502.19519](https://arxiv.org/html/2502.19519v2)
- Hidden Door: database-backed game state updated each turn (characters, statuses, stats), with a separate generation layer; a database of tropes and world rules; many small AI tasks rather than one big prompt. [dev] — [AI Gamechangers](https://aigamechangers.substack.com/p/the-machine-is-not-itself-creative); [GamesBeat](https://venturebeat.com/games/hidden-door-reveals-its-ai-powered-narrative-game-building-platform/)
- Dramamancer uses two single LLM calls per turn: interpretation (which conditions are now true) and instantiation (write the next line, weave in satisfied outcomes, decide whether to pause for input). [pre] — [arXiv 2601.18785](https://arxiv.org/html/2601.18785)
- Improving prompts offline between play rounds (an optimizer reading ratings and logs) improved coherence and persona consistency without intra-session inconsistency; real-time self-modification was avoided. [pre] — [arXiv 2611.01954](https://arxiv.org/html/2611.01954)

**Story sifting for recaps and callbacks**
- Story sifting = finding narratively potent event sequences in a large log of simulated events (named by James Ryan as a major challenge of emergent narrative). Felt (ICIDS 2019) matches hand-written sifting patterns; Winnow (AIIDE 2021) is a declarative query language that sifts incrementally, detecting storyful sequences while they are still unfolding. [peer] — [Felt](https://mkremins.github.io/publications/Felt_SimpleStorySifter); [Winnow, AIIDE 2021](https://ojs.aaai.org/index.php/AIIDE/article/view/18903)
- "Select the Unexpected" (ICIDS 2022) proposes a heuristic that picks microstories by generic qualities of a good story (unexpectedness) rather than relying only on many hand-written patterns. [peer] — [PDF](https://mkremins.github.io/publications/StU_ICIDS2022.pdf)

**Managing a large content pool for the player**
- When Fallen London's storylet library grew large enough to overwhelm players, Failbetter added ranking and colour-coding to surface options; long multi-storylet arcs need explicit bookkeeping via a progress quality per stage. [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)

**"What do I do now" in sandboxes**
- The sandbox metaphor itself warns that a child in a sandbox needs a lot of direction to have much fun. [dev article] — [Game Developer: history and theory of sandbox gameplay](https://gamedeveloper.com/design/the-history-and-theory-of-sandbox-gameplay)
- Exploration-focused open worlds tend to withhold information to feed a sense of adventure, while activity-focused ones signpost; designers balance not "showing their whole hand" against players' wish for some direction toward discoveries (Red Faction: Guerrilla case). [dev article] — [Game Developer: A Tale of Two Open-Worlds](https://gamedeveloper.com/design/a-tale-of-two-open-worlds-comparing-quot-exploration-quot-and-quot-activity-quot-sandboxes)
- In the LLM GM study, offering explicit options ("what do you want to do?") instead of long descriptions improved perceived goals and rules. [peer] — [arXiv 2502.19519](https://arxiv.org/html/2502.19519v2)
- 1001 Nights converts free conversation into a collection goal (gather four keyword-weapons, then confront the antagonist). [peer] — [AIIDE 2023](https://ojs.aaai.org/index.php/AIIDE/article/view/27539)
- Players who generate the most emergent content are those who enjoy discovery and experimentation (Peng et al. 2024), so explorers need open space while others need hooks. [peer] — [arXiv 2404.17027](https://arxiv.org/abs/2404.17027)

**Memory and callbacks**
- Remembered grudges and promotions of enemies (Nemesis) and offended characters returning as enemies (Hidden Door) are the documented callback mechanisms; both rely on stored per-character history rather than prose memory. [press/dev] — [Gameranx](https://gameranx.com/updates/id/20914/article/middle-earth-shadow-of-mordor-s-enemies-remember-players/); [PC Gamer](https://www.pcgamer.com/hidden-door-pc-gaming-show-2023-interview/)
- QBN storylets add callbacks by gating special branches on items or qualities earned earlier. [dev] — [Beyond Branching](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)

**Mobile input UX**
- Free-form input raised autonomy but increased load, uncertainty, lowered trust and usability, and gave no net experience gain; load spiked in open-ended tasks. (N=130) [pre] — [arXiv 2604.10107](https://arxiv.org/abs/2604.10107)
- Hybrid choice-plus-free-text with hidden structural constraints was the reported compromise. [peer, snippet] — [Quest of Aivengarde](https://doi.org/10.1145/3815598.3815622)
- Dramamancer's "pause" flag times requests for input to moments after meaningful progress, rather than after every line. [pre] — [arXiv 2601.18785](https://arxiv.org/html/2601.18785)

### Inferences (pattern catalogue; cost notes for an LLM writer + fixed places with pictures + pre-filmed clips)
1. **State ledger + writer split (low cost).** One small JSON per save: place, inventory/collection, relationships (per character: trust, grudge, last met, one remembered line), open hooks, antagonist clock, intensity/phase, chapter. A cheap call (or tool calls) updates it after each player turn; the writer reads it and may not contradict it. Supported by CUI 2025, Hidden Door, Dramamancer.
2. **Canon sheet + judge (low-medium cost).** A short fixed list of world rules and character facts goes in every writer prompt; a cheap second call checks the draft against the ledger and canon (wrong place, dead character speaking, item the player does not have) and requests one rewrite on failure. Inferred from the consistency failures above; no study found that measures judge accuracy in this setting.
3. **Places as storylet hubs (low cost).** Each pictured place carries a list of storylets with conditions (time, items, relationships, antagonist clock). On arrival, salience-pick the most specific eligible one; fall back to a generic "atmosphere + hook" beat. Pre-filmed clips are the high-value authored storylets with strict conditions; generated beats fill between them. Supported by QBN/salience (Short 2016) and Dramamancer.
4. **Director phase in the prompt (low cost).** Track intensity; tell the writer "BUILD / PEAK / RELAX"; peak lasts 1-2 beats; relax happens in a safe place; new threats only in build. Mirrors L4D's rules (mobs only in build; peak sustained briefly).
5. **Timeout trigger (trivial cost).** If no authored storylet has fired in N player turns, fire the next one in the current chapter (Dramamancer null condition) so wandering never goes flat.
6. **Three live hooks per beat (trivial cost).** End every reply with 2-3 concrete, tappable next actions drawn from open hooks (one move, one talk, one risk) plus free input. Addresses "what do I do now" and the cognitive-load result.
7. **Rumours and a journal (low cost).** NPC gossip seeds hooks to other places; a journal page lists active goals, known secrets, and the antagonist's last known move. Gives direction without long text.
8. **Reactive antagonist with memory (low-medium cost).** The antagonist acts on its own clock and reacts to the player's last few deeds; losses roll the player back to a safe place and change the antagonist (Nemesis pattern), turning failure into story.
9. **Collections tied to a payoff (low cost).** Clues, keepsakes or "words" gathered from free play unlock a confrontation or a filmed scene (1001 Nights pattern). Gives each session measurable progress.
10. **Chapters, rests, recaps (low cost).** A chapter closes when its storylet goal completes or a rest is taken at a home base; a recap card is built by sifting the ledger/event log for the 2-3 most notable events (Felt/Winnow-style patterns: "betrayed then forgave", "nearly died then escaped", "first meeting"). The rest point is also where context is compacted, which mitigates long-session drift.
11. **Refusal vs postponement (trivial cost).** When the player declines a hook, mark it "postponed", not "closed", and re-offer it later through a different character or place.
12. **In-fiction redirection only (trivial cost).** When input is impossible or off-world, the world answers (a locked door with a reason, an NPC objection, a consequence) instead of the system refusing; SENNA and the CUI study both point this way.
13. **Make variation mechanical (design rule).** Every generated beat must change at least one ledger field; prose that changes nothing is oatmeal (Compton; Dias).
14. **Offline prompt tuning from logs (medium cost, off the play path).** Review sessions in batches and patch prompts between versions rather than letting the system rewrite itself live (Sun et al. 2026).

### Gaps
- No research found on tap targets (hotspots) inside a picture as an input method for LLM stories, or on spoken input for LLM story games on phones; recommendations there are inference only.
- No study found that measures accuracy or latency trade-offs of an LLM consistency judge in a live story game.
- No public, rigorous evidence found on the ideal chapter length or number of offered replies for phone play.
- Kaon Labs did not publish narrative-specific findings; their posts concern evaluation methods and personalization, not story structure.
