# Research notes: sandman-a (2026-11-27)

Group: burgess, alex, alex-old, alex-child, alex-1947, alex-freer, unity, unity-old, lucienne, dream, johanna, nada,
paul, rose, madoc, calliope, hob, hob-1889, matthew, corinthian, daniel-dream (21 keys, all profiled in
`production/profiles/sandman-a.json`).

Read for each: the card (`app/src/content/characters/sandman.json`), `looks.json` (sandman), `voices.json`,
`character-prompts.md` sections 3.1-3.39, every scene that uses the key in `books/sandman/book.json` (canon,
possibilities, opening, narration), and the sheets. Published sheets exist for burgess, calliope, corinthian,
daniel-dream, hob, johanna, lucienne, madoc, matthew, paul, rose, unity. No published sheet for the five Alex keys,
unity-old, nada, hob-1889, dream; for those I looked at `characters/alex-young|alex-old|alex-child|aurie/sheet.png`
and the approved stills (still-alex-talks, still-alex-1947-glass, still-unity-shore, still-nada, still-nada-free,
still-hob-1889, still-hob-1989).

Web access note: the Sandman fandom wiki returns HTTP 402 to automated fetches and TV Tropes 403, so the sources are
Wikipedia, the Sandman annotations site, Reactor (Tor.com) rereads, interviews (Netflix Tudum, Popverse, Den of Geek,
Game Rant, ComicsBeat) and Wikiquote (used only for descriptions of speaking style; nothing copied).

---

## Decisions for the owner (most important first)

1. **Matthew's look words are Orphea's.** `looks.json` sandman `matthew` holds Orphea's full description (a half East
   Asian, half Greek woman in a sheer chiton with a lyre). The sheet is correctly a raven. Any picture built from the
   words would put Orphea where the raven should be. Suggested replacement is in the profile's `lookWords`.
2. **Unity: the key, the sheet and the age do not line up.** Card `unity` is the ten-year-old of 1916 (scene 1.3), but
   `sheets/unity.jpg` and `looks.json` `unity` both show her at eighty-five. `unity-old` (scene 5.2c) has no sheet and
   no look words. Suggest: move the old-woman sheet and words to `unity-old`, and give `unity` the child from
   still-unity-shore (words in the profile). Also **grandmother or great-grandmother?** The card (`unity-old`: "her
   daughter's child is Rose"), scene 5.2b and the comic say grandmother; scene 5.2c narration and 5.2e canon say
   great-grandmother (Netflix's change, made because the show is set in 2021). The game is set in 1990, so grandmother
   fits; one answer should be chosen and used everywhere.
3. **Alex at every age.**
   - No Alex key has look words anywhere a picture model reads, and nothing says he is East Asian; LIKENESS.md records
     a white stranger drawn from words on 2026-11-04. Look words from the sheets and stills are in the profile.
   - `alex-child` and `alex-1947` carry adult Alex's knows/secrets/redLines verbatim: the boy of 1924 "knows" his
     father's diaries and "the prisoner has never aged in sixty years", and his secret is the 1950 wet cloth; the 1947
     Alex also holds the 1950 secret, three years before it happens. A writer could have the eight-year-old mention
     1950. The profiles give each version wants that fit his year; the cards' knows/secrets should be trimmed.
   - `alex-freer` copied `alex-old`'s wants ("to survive this night") and red line ("never claims he tried to free
     her if he did not") although in this scene he has just freed her.
   - `voices.json` `alex` says "thirties", but the `alex` card is used for the 1970s scenes (1.4m, 1.4o) when he is in
     his late fifties and "grey now"; the approved 1970s still (still-alex-talks) also shows him jet-black-haired and
     about thirty. Either the narration or the picture should change.
   - Nowhere does the game say why Roderick Burgess's son is East Asian. The writer may improvise (a remark about his
     mother, or about not resembling his father). Decide: give one line of in-world fact (e.g. who his mother was), or
     a rule that nobody remarks on it.
4. **Paul's age and years.** His sheet and look words are "fifty-eight, 1970s", but he appears only in 1988 (scene 1.6,
   and watching in 1.5/1.5k), when his card says late seventies. He came in the second war, so about seventy in 1988 is
   most consistent. The card says fifty years with Alex; 1.5k says forty. A 1988 look for him does not exist.
5. **Nada has no sheet and no look words**, and her approved stills (braids threaded with gold, gold collar, ice
   column) are very close to Netflix's design for Nada. Worth a look to be sure the face does not resemble the
   Netflix actress. Words describing the stills are in the profile.
6. **Rose's age**: card, look and voice say twenty; scenes 5.2a and 5.2e say twenty-one (Netflix's Rose is
   twenty-one). Pick one.
7. **Daniel shares the TTS voice Enceladus with all five Alexes.** In the last scene Daniel would sound like Alex.
8. **Names of old love (option, not a fix).** In canon Nada knew Dream as Kai'ckul and Calliope calls him Oneiros. Letting
   Nada say Kai'ckul and Calliope say Oneiros at intimate or furious moments would deepen both talks; the cards now
   use Dream / my love.
9. Small sheet-versus-words gaps (no action needed unless pictures drift): Lucienne's sheet shows two or three keys,
   not dozens, and a cold blue-white lantern; Johanna's coat is olive-khaki, not beige; Calliope has script written
   on her forearms, cap sleeves, and the scar on the other eyebrow; Daniel's robe is a wrap robe, not high-collared;
   Hob's beard is fuller and greyer than the words say, and he has a missing (not chipped) tooth; Lucienne's words
   never say she is Black, only "deep warm brown skin".
10. **Deliberate changes kept**: Randall and Gallipoli are Netflix's (the comic's Roderick wanted immortality and power,
   not a son back); the young guard asleep against the glass and Alex freeing her himself are the game's own; Ethel's
   theft in 1926 follows Netflix (comic: she ran off with Sykes in 1930); Rose is white with pink hair (comic rainbow
   hair, Netflix's Rose is Black); Paul is white (Netflix's Paul is Black); Lucienne is a woman (comic Lucien).

---

## Per character

### Roderick Burgess (burgess)
- Comic: born Morris Burgess Brocklesby (1863-1947), Lord Magus of the Order of Ancient Mysteries at Fawney Rig, a
  thinly veiled Aleister Crowley; meant to catch Death, caught Dream in 1916; dies in 1947 lamenting his age
  (Wikipedia list; annotations #1; Reactor reread of #1). A magician of limited real power, proud and malicious.
- Netflix (Charles Dance): no real magic; motive is his eldest son killed in the Great War; dies when Alex pushes him
  (Screen Rant changes; Wikipedia list).
- Use: Edwardian ceremony, Latin, scripture; menace by lowering the voice; grief for Randall as the only crack; pity
  is the unforgivable thing (matches the game's PITIED_HIM echo).

### Alex Burgess (alex, alex-old, alex-child, alex-1947, alex-freer)
- Comic: Roderick's son (Wikipedia list suggests possibly by Ethel Cripps); inherits the prisoner in 1947; Order
  revives in the 1960s, fades in the 1970s; Paul McGuire his partner and second in command; in 1988 his wheelchair
  scuffs the circle and Dream curses him with eternal waking, lifted only after Dream's death (Reactor #1; Wikipedia
  list; WhatCulture summary in search).
- Netflix: Benjamin Evan Ainsworth (boy), Laurie Kynaston (adult), Benedick Blythe and Geoffrey Beevers (old); more
  culpable (breaks a promise, kills the raven Jessamy, causes his father's death); Paul played by Christopher
  Colquhoun and others (Screen Rant; Wikipedia list).
- Game: born 1916, kind dreams as a boy, opened the door for Ethel at ten, gay and closeted under 1940s law, threw out
  the Order in the 1970s, freed her or was cursed in 1988. Played by the owner's face (East Asian, heavyset,
  rectangular black glasses). Each version profiled at its own year; the softness, mid-sentence apologies and his
  father's phrases surfacing are the thread through all of them.

### Unity Kincaid (unity, unity-old)
- Comic: struck by the sleepy sickness after Dream's capture, asleep almost seventy years; bore Miranda (father:
  Desire) in her sleep; was the intended vortex, which passed to Rose; takes it back and dies in Rose's place
  (Wikipedia list; annotations #10; AV Club). Annotations note her sleeping lips echo Desire's sigil in #1.
- Netflix: Sandra James-Young; great-grandmother of Rose (show set in 2021).
- Game: ten in 1916, a seaside dream (if given), a promise; at eighty-five, wry, serene, "someone golden". The child
  is profiled as young.

### Lucienne (lucienne)
- Comic Lucien: chief librarian, effectively ran the Dreaming in Dream's absence, began as Dream's first raven
  (Wikipedia list). Netflix Lucienne (Vivienne Acheampong): loyal to a fault, almost Dream's moral compass, knows every
  book written and unwritten (Popverse interview); formal, deferential, apologetic before bad news (Wikiquote).
- Game card already strong; profile adds her inventory habit and how she shows love (by reporting).

### Dream, as Aurie's inner voice (dream)
- Wikipedia (Dream): proud, slow to forgive, meticulous about duty, hides behind it, a long record of failed loves,
  fills his realm with people because he is alone, honour shown in risking himself to make amends once Death shames
  him; dies yielding to the Kindly Ones; Daniel gentler. His speech balloons are lettered differently, marking his
  otherness and formality.
- Audible: Dream voiced by James McAvoy in a classical British style, almost like Shakespearean verse (ComicsBeat
  interview with Gaiman and Dirk Maggs). Netflix (Tom Sturridge): formal, florid speech made to sound natural; icy
  surface with churning feeling (Den of Geek, Looper via search).
- Use: short, grave, no contractions; cold at low mercy, self-questioning at high; never names the game.

### Johanna Constantine (johanna)
- Comic: present-day story is John Constantine and his ex Rachel; Lady Johanna is his 18th-century ancestor.
  Netflix merges them: Jenna Coleman plays both; the modern Johanna is a hard-to-impress exorcist and con artist,
  humour as a probe and armour, a lone warrior who cannot forgive herself (Netflix Tudum interview); Rachel is her
  ex. Speech: sardonic, blunt, mocking politeness (Wikiquote).

### Nada (nada)
- Comic: queen of the first city in Africa, loved Kai'ckul (Dream), refused because a mortal who loves an Endless
  brings ruin; condemned to Hell; freed in Season of Mists after Death shames Dream; he begs her forgiveness and lets
  her choose; she is reborn as a baby in Hong Kong (Wikipedia list; annotations #9; Reactor Season of Mists).
  Netflix: Deborah Oyelade (S1), Umulisa Gahiga (S2); formal, reverent, pleading in Hell, uses Kai'ckul (Wikiquote).
- Game: will not grovel twice; a true apology undoes her; demanding her back earns a slap.

### Paul McGuire (paul)
- Comic: Alex's partner, the Order's second in command, does not believe in magic; his care for Alex leads to the
  dome being opened; later runs a retirement home (Reactor #1; Wikipedia list). Netflix: former estate gardener,
  played at several ages.
- Game: wartime guard who stayed; profile keeps him plain, devoted, never cursing her.

### Rose Walker (rose)
- Comic: daughter of Miranda Walker, sister of Jed, granddaughter of Unity and Desire; rainbow hair; the vortex,
  spared (Wikipedia list; Reactor Doll's House). Netflix: Vanesu Samunyai, a twenty-one-year-old alone in the world
  looking for Jed (Popverse). Audio: Shey Greyson.

### Richard Madoc (madoc)
- Comic: blocked writer who got Calliope from Erasmus Fry for a bezoar, imprisoned and raped her; calls himself a
  feminist writer, a cruel irony; partly modelled on a bestselling horror author's success; punished with a flood of
  ideas (annotations #17; Wikipedia list). Netflix: Arthur Darvill. Audio: Daniel Weyman.
- Profile keeps him oily and contemptible; flirting makes him more so.

### Calliope (calliope)
- Comic: Muse of epic poetry, name means beautiful voice; captured by Erasmus Fry in 1927, passed to Madoc; prays to
  the Three; former lover of Dream (Oneiros) and mother of Orpheus (annotations #17; Wikipedia list). Netflix:
  Melissanthi Mahut (S1 episode 11, S2 Orpheus episodes). Audio: Samantha Béart.
- Game: Aurie's former wife; daughter Orphea.

### Hob Gadling (hob, hob-1889)
- Comic: immortal from 1389; soldier, printer, knighted, ruined, slaver, rebuked in 1789 and quits; 1889 says Dream
  comes for friendship and Dream walks out; 1989 Dream returns as a friend; in The Wake refuses Death's offer.
  Gaiman based his speech on Bob Hoskins (Wikipedia Hob Gadling). Netflix: Ferdinand Kingsley (soaks everything up,
  tomorrow is always different, lives with his worst choice: Game Rant); audio Matthew Horne. Speech: earthy,
  cheeky, bawdy, drops his g's (Wikiquote).

### Matthew (matthew)
- Comic: Matt Cable from Swamp Thing, an alcoholic who died after a car crash and coma, chose to stay as Dream's
  raven, later serves Daniel (annotations #11; Wikipedia list). Netflix: Patton Oswalt in his own voice; chatty,
  jokey, nervous banter (Wikiquote); Lucienne recruits him (Screen Rant). Audio: Andy Serkis.

### The Corinthian (corinthian)
- Comic: nightmare with mouths for eyes who eats eyes; Wilde/Dorian Gray echo (annotations #10); unmade at the Cereal
  Convention; later remade obedient. Netflix: Boyd Holbrook, a refined connoisseur whose charm gets him invited in
  (Den of Geek; Inverse via search). Audio: Riz Ahmed.

### Daniel, the new Dream (daniel-dream)
- Comic: Lyta's son, becomes Dream on Morpheus's death; gentler and more merciful, relies on Matthew, refuses the
  name Morpheus, wears white (Wikipedia Dream; The Wake). Netflix: Jacob Anderson in white, the contrast to Morpheus
  (TV Insider).

---

## Sources
- https://en.wikipedia.org/wiki/List_of_The_Sandman_characters
- https://en.wikipedia.org/wiki/Dream_(character)
- https://en.wikipedia.org/wiki/Hob_Gadling
- https://en.wikipedia.org/wiki/The_Sandman:_Preludes_%26_Nocturnes
- https://en.wikipedia.org/wiki/The_Sandman:_The_Wake
- https://en.wikipedia.org/wiki/The_Sandman:_The_Kindly_Ones
- https://sandman-annotations.netlify.app/sandman.01 , .09 , .10 , .11 , .13 , .16 , .17
- https://reactormag.com/re-reading-lemgsandmanlemg-issue-1-qthe-sleep-of-the-justq/
- https://reactormag.com/the-sandman-reread-the-dolls-house/
- https://reactormag.com/the-sandman-reread-season-of-mists/
- https://reactormag.com/the-sandmans-standout-episode-is-a-great-work-of-adaptation/
- https://screenrant.com/sandman-show-comic-changes-differences-explained/
- https://www.netflix.com/tudum/articles/the-sandman-jenna-coleman-interview-johanna-john-constantine
- https://www.thepopverse.com/netflix-sandman-gaiman-vivienne-acheampong-lucienne-interview-san-diego-comic-con/
- https://www.thepopverse.com/netflix-sandman-vanesu-samunyai-kyo-ra-rose-walker-interview-san-diego-comic-con-sdcc/
- https://www.denofgeek.com/tv/the-sandman-boyd-holbrook-the-corinthian/
- https://gamerant.com/interview-ferdinand-kingsley-hob-gadling-in-netflix-the-sandman/
- https://www.comicsbeat.com/interview-neil-gaiman-and-dirk-maggs-talk-casting-the-sandman/
- https://en.wikiquote.org/wiki/The_Sandman_(TV_series) (speaking styles only; nothing copied)
- https://www.tvinsider.com/1204323/the-sandman-season-2-ending-dream-dead-daniel-hall-jacob-anderson
- https://netflixlife.com/2022/08/05/how-is-rose-related-to-spoiler-in-the-sandman/ (Netflix great-grandmother)
- https://www.avclub.com/the-second-sandman-collection-exposes-the-cruelty-and-w-1798234751 (comic grandmother)
