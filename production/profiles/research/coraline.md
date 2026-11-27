# Coraline: character research notes (2026-11-27)

Group "coraline", book "coraline". Profiles in `production/profiles/coraline.json` (all 18 card keys except `_plan`
and `narrator`). Everything here is paraphrased; no dialogue or prose is copied. The game's own changes (adult Aurie,
East Asian cast, ages, grown ghosts) stand, and nothing below "corrects" them.

What I read in the project: the card file, `production/coraline-cast.json` (including today's uncommitted lock fixes
for Spink, Forcible and Young Spink), every sheet in `app/public/clips/coraline/sheets/` plus the Sandman sheets for
Lucienne and Death and Aurie's own Coraline sheet, `voices.json` (coraline), the talks in `books/coraline/book.json`
(0.1, 1.4, 1.5, 2.2, 2.4, 2.6, 3.2, 3.3, 3.4, 3.7, 3.8, 3.12), `story-map-coraline.md` section 7 (cast list),
`plan-coraline-part-two.md`, and her play log for 23 to 27 November (`node scripts/play-log.mjs --day ...`, 2,500
lines, read only).

## Owner decisions (most important first)

1. **Lucienne's card look is the wrong woman.** The card says "pale skin, dark hair pinned up". Her approved sheet
   (sandman/sheets/lucienne.jpg) and the Sandman looks.json show a Black woman with deep brown skin and silver-grey
   hair. The Coraline cast lock only says "as in her Sandman sheet", so anything that reads the card look (live
   pictures, the reader, a collage) would draw a white woman, exactly like today's Miss Forcible fault. Proposed card
   words are in `lookWords`.
2. **Two more look texts with no ethnicity:** Mr Bobo's lock (and the other Mr Bobo's) says only "a very old, thin,
   stooped man" though the card says Eastern European; the ghosts' card look names no origin or age though the lock
   makes them British Chinese, Japanese and Korean. Aurie's own lock never says she is Chinese-Malaysian; it relies on
   the face photographs. Proposed words in `lookWords` / `lookCheck`.
3. **The live writer has fallen into templates with the two actresses** (from her play log). Miss Spink mentions
   "Portia and the flowers men sent" in nearly every line and calls Aurie a new wrong name each time (Audrey, Aurelia,
   Auriel, Audrie, Eurydice, Claudia, Andrina, Auri), and once calls Miss Forcible "Annie" and often spells her
   "Forceable". Miss Forcible opens almost every line with "Not X. Y." because the card's red line (always doubt Spink
   first) is applied even when Spink has not spoken. The canon joke is ONE steady wrong name (everyone says
   "Caroline"); the profile fixes Spink on "Miss Auri" (the card's own `misnames`), first names April and Miriam (the
   names the book and film use, and the game's own opening line uses "April"), Portia at most once a talk, and the
   correction tic only right after Spink speaks. The owner's "no template replies" rule (2026-11-27) applies.
4. **Miss Forcible is where she plays most, and nearly all of it is adult play** (undressing, being looked at,
   tying up). The profile gives Forcible a clear in-character way to take that up: frank, unhurried, on her own terms,
   enjoying being looked at, setting the pace, staying April's. It also gives her a clear in-character response to
   force: she stops the scene herself rather than playing a victim. Twice the log shows lines that cross the owner's
   own sexual-harm line (an animal used sexually; restraint without her say); the writer correctly did not play those.
   Worth the owner's eye: the reply to "tie her up naked" was taken up straight, which the owner may or may not want.
5. **The cat refused to be transformed** ("I am not a costume, and I am not yours to make"), against the owner's rule
   that her acts happen. The profile has the transformation happen, with the cat still wholly itself inside. Question
   for the owner: once she turns the cat into a person, may it take up adult wishes? The owner's rule forbids animals
   in anything sexual; the profile keeps the cat (in any shape) out of it unless the owner says otherwise.
6. **Forcible's age in her voice:** card voiceDirection and voices.json both say "about forty-five"; she is now about
   thirty-eight. Same voice, new age line.
7. **Forcible's roles:** the card gives her the Nurse (Romeo and Juliet) and Lady Bracknell. In the novella it is
   Spink's Portia against Forcible's Ophelia (Spink says so); I found no source for the Nurse or Bracknell. Both are
   old women's parts, odd for a thirty-eight-year-old beauty, while Ophelia fits her and the young double's tragic
   Shakespeare. Suggest: Ophelia as her great role, the Nurse and Bracknell as character parts she took young. Owner's
   call; the profile keeps the card.
8. **Forcible's card look asks for a "sheer and translucent" bodice**; her approved grown-up sheet shows an opaque
   ivory satin bodice (the sheer one is the young double's). The lock follows the sheet. Decide which is meant.
9. **Young doubles:** the sheet hangs marionette strings from both heads, which no look text mentions; Young
   Forcible's card voice says "young and thin" against her hourglass sheet; her look says only "the same Japanese
   face" (safer: "a young Japanese woman of about twenty-four").
10. **Parents and Death are family.** She has typed adult lines to her mother too. The profile has them take it as
    family would (a laugh, the kettle, a change of subject), never sexual, without a lecture. Owner to confirm.
11. Small look notes: mother 60 (card) vs 62 (lock); Bobo's lock says "bald" where the sheet shows a white fringe, and
    leaves out the tiny tuba and milk bottle on the sheet; the little dog's sheet reads larger than 30 cm.

## Per character

### The other mother
- Novel: a copy-maker who cannot create, only copy and twist; called the beldam by the ghosts; love as possession,
  like a miser's money; cannot resist games or a challenge; grows spidery as she loses (LitCharts, Wikipedia).
- Speech: smooth, coaxing, "we" for a family of one; cold and cutting when thwarted (LitCharts).
- Film: Teri Hatcher played both mothers; she stood bolt upright for the Other Mother (stiff, mannered) and slouched
  for the tired real one (ScreenRant). Gaiman reportedly called her voice a sound-hug; Selick says she is driven by
  emotion more than plain evil (GamesRadar 15th-anniversary interview, summary only; page not readable).
- Graphic novel (P. Craig Russell): reviewers read her as lacking emotional understanding, a seducer with a history
  (Slings and Arrows).
- Musical (2009): played by a man, David Greenspan; the cheerful mommy cracks as she loses control (Wikipedia; SLJ).
- Play log: when Aurie asked her to undress, the writer had her offer to take herself apart "stitch by stitch", a
  good, in-character answer: every gift priced, she stays "mother".

### The cat
- Novel: haughty, cryptic, never named; ally, not friend; speaks clearly only on the other side, in a voice like the
  one at the back of her head; afraid of being trapped when she closes the passages; flung at her face in the climax
  (LitCharts). Cheshire-cat comparison, "even more arch" (Strange Horizons). Has no other-world copy: cats keep
  themselves together (Wikipedia).
- Film: Keith David; Selick wanted David's own deep voice rather than a "cat voice", paired with a scrawny, battered
  look (Bullz-Eye); David performs physically even in the booth (Popcorn Reel).
- Musical: a man in a black suit, a guttural purr, real cat yawns (SLJ).
- Play log: she asked it to become a woman; one reply played along, the next refused. See decision 5.

### Miss Spink and Miss Forcible
- Novel: April Spink and Miriam Forcible, retired actresses who trod the boards in the city, now in the country with
  ageing Highland terriers; superstitious, tea-leaf readers, generous; they call Coraline "Caroline" and half listen;
  Spink gives the stone with a hole; Forcible seems the slightly more successful actress; their bond is never named
  (LitCharts may-be-partners note); Spink's Portia vs Forcible's Ophelia (Shmoop).
- Film: Jennifer Saunders (Spink) and Dawn French (Forcible), suggested to Selick by Gaiman after French read the UK
  audiobook (Gaiman journal, 2006); Selick wanted them "morbidly funny"; they were first cast the other way round and
  swapped (Bullz-Eye); film makes them retired burlesque performers; the other Forcible appears as Venus (All The
  Tropes).
- Musical: the mother's and father's actors doubled as Spink and Forcible; Francis Jue, an Asian American actor,
  played Forcible (Wikipedia). A small precedent for this game's casting.
- The game: British Japanese, Spink about 58, Forcible about 38, a couple in spirit. With a 20-year gap I made Spink
  the senior star and Forcible the younger, better-reviewed partner, proud and a little jealous of each other.

### Mr Bobo
- Novel: "the crazy old man upstairs", training a mouse circus that is never ready; the mice's message not to go
  through the door; calls her Caroline until the very end; name revealed late; a fine old circus family from a country
  Miss Spink can never remember (LitCharts, Shmoop, story map). His other self is a coat full of rats (Shmoop).
- Film: Mr Bobinsky, Ian McShane; tall, acrobatic, blue-skinned, "extremely Russian", a liquidator's medal; the book
  calls him only Slavic, with no accent (All The Tropes). The game's thick old-country accent follows the film; the
  profile keeps it Eastern European rather than specifically Russian.
- Play log: his scripted opening repeats every visit (fine); his refusal to grope Miss Forcible was well in character.

### Parents
- Novel: busy, loving, half listening; father cooks odd recipes and works at the computer; the counting games; the
  father's wasp story, the book's best account of courage (Strange Horizons, Wikipedia, Shmoop).
- Film: Mel and Charlie; neglect explained by deadlines and her neck brace (All The Tropes); Hatcher's slouch.

### Other father, rats, little dog, young doubles, ghosts, officer
- Other father: gentle, pathetic, punished for telling (Shmoop, Wikipedia); the film's version leaves things out to
  help her (All The Tropes).
- Rats: the other mother's spies, move between worlds (LitCharts); inside the other Mr Bobo (Shmoop).
- Little dog: from the novella's theatre (story map); no film counterpart of note.
- Young doubles: thin, pale, pretty, button-eyed, stepping out of their old bodies; the endless show (LitCharts, story
  map); film: siren and Venus, a Hamlet speech on the trapeze (All The Tropes).
- Ghosts: in the novel, children trapped for centuries, old-fashioned speech, names forgotten (Shmoop, LitCharts);
  the game makes them adults with new identities, which stands.
- Officer: kind, condescending, no help (Strange Horizons, Shmoop).

### Lucienne and Death
- Lucien(ne): chief librarian of the Dreaming, loyal through Dream's absence; Netflix's Lucienne is Vivienne
  Acheampong (Wikipedia). Death: warm, down to earth, nurturing to Dream; goth look, ankh, eye mark (Wikipedia).
  Both are profiled more fully by the Sandman group; here only as they appear at the edges of this book.

## Sources
- https://www.litcharts.com/lit/coraline/characters (and the pages for the other mother, the cat, Miss April Spink,
  Miss Miriam Forcible)
- https://www.shmoop.com/study-guides/coraline-book/miss-spink-forcible.html ;
  https://www.shmoop.com/coraline-book/characters.html ;
  https://www.shmoop.com/study-guides/coraline-book/other-mr-bobo.html
- https://en.wikipedia.org/wiki/Coraline ; https://en.wikipedia.org/wiki/Coraline_(film) ;
  https://en.wikipedia.org/wiki/Coraline_(musical)
- https://allthetropes.org/wiki/Coraline_(animation)
- https://strangehorizons.com/wordpress/non-fiction/reviews/of-explorers-and-button-eyes-neil-gaimans-coraline/
- https://journal.neilgaiman.com/2006/06/coraline-casting-news.html
- https://www.bullz-eye.com/?p=24920 (Selick interview)
- https://www.popcornreel.com/htm/keithdavid.htm
- https://screenrant.com/coraline-behind-scenes-details-making-trivia
- https://theslingsandarrows.com/?p=60920 (graphic novel review)
- https://afuse8production.slj.com/2009/05/21/coraline-the-musical-a-theatrical-revuereview/
- https://hotpress.com/culture/the-grim-fairytale-2613495 (Gaiman interview)
- https://en.wikipedia.org/wiki/Death_(DC_Comics) ; https://en.wikipedia.org/wiki/Lucien_(comics)

Not reachable (paywalled or blocked): the Coraline and Laika fandom wikis, TV Tropes, GradeSaver, SuperSummary, the
GamesRadar and Mary Sue interviews (only their search summaries were seen; nothing rests on them alone).
