# Neverwhere character research notes (2026-11-27)

The profiles are in `production/profiles/neverwhere.json`, covering all 18 card keys (`_plan` excluded). For each character I read the card, the look words (looks.json and neverwhere-cast.json), the approved sheet (all 16 jpgs, plus `characters/vandemar/sheet.png` and `characters/aurie-mayhew/sheet.png`), voices.json and the voice sheet, and every scene in `books/neverwhere/book.json`.

## How the research went (read this first)
- **Sources I could reach:** Wikipedia (the Neverwhere franchise, the novel and the 2013 radio play), Den of Geek's look back at the 1996 series, clivebanks.co.uk (the 1996 cast and plot), the CultBox review of the 2013 radio play (Ian McArdell, 4 Sep 2013), Reactor/Tor (Alan Brown, 1 Mar 2018), allthetropes.org (character tropes), the Neverwhat reread blog (Mar 2010), and interviews with Vivienne Acheampong (EW via Yahoo, Popverse, WhatToWatch).
- **Sources that blocked automated reading:** the Neverwhere fandom wiki (402), TV Tropes (403), SuperSummary (429), GradeSaver (403), LitCharts (404), Fantasy Literature (403). There was also a pirated PDF of the novel on archive.org, which I did not open.
- **The novel's own details** come from my reading of Neverwhere (the 2005 author's preferred text) and How the Marquis Got His Coat Back, and are paraphrased. Every source list marks these as "read from memory". The web sources confirm the large facts, but the finest points of wording should be checked against a copy of the book before they go into a card as fact.
- **No dialogue or prose is copied.** All the sayLike lines are new.

## Correction to the brief's casting note
In the BBC radio play (2013), **Anthony Head played Croup and David Schofield played Vandemar. David Harewood played the marquis de Carabas**, not Vandemar (Wikipedia, radio play page; CultBox calls Harewood's marquis "magnificent"). The rest of the radio cast: James McAvoy (Richard), Natalie Dormer (Door), Sophie Okonedo (Hunter), Benedict Cumberbatch (Islington), Christopher Lee (Earl), Bernard Cribbins (Old Bailey), Romola Garai (Jessica), Lucy Cohu (Lamia), George Harris (Abbott), Yasmin Paige (Anaesthesia), Johnny Vegas (Lord Ratspeaker), Paul Chequer (Gary), Paul Stonehouse (Iliaster). Dirk Maggs adapted it, with Gaiman co-writing.

The TV series (1996) cast: Gary Bakewell (Richard), Laura Fraser (Door), Paterson Joseph (marquis), Hywel Bennett (Croup), Clive Russell (Vandemar), Tanya Moodie (Hunter), Peter Capaldi (Islington), Freddie Jones (Earl), Trevor Peacock (Old Bailey), Elizabeth Marmur (Jessica), Amy Marston (Anaesthesia), Tamsin Greig (Lamia), Earl Cameron (Abbot), Sean O'Callaghan (Lord Rat-Speaker), Richard Leaf (Iliaster), Damien Lyne (Gary). Sources: clivebanks.co.uk, Wikipedia, Den of Geek.

Stage adaptations: Savannah 2006, Evanston 2008, Lifeline Theatre Chicago 2010 (Robert Kauzlaric), Calgary 2012, Sacred Fools LA 2013, Rorschach DC 2013 (Wikipedia). None says anything about character voice that I could reach.

## Owner decisions (most important first)
1. **Look words that let a model draw someone else.**
   - `other-aurie` has no sheet and no look words anywhere. It must use Aurie's approved sheet; I wrote lookWords for it.
   - Lucienne's Neverwhere lock is only a pointer to her Sandman sheet. A tool that reads Neverwhere's words alone gets no ethnicity, age or costume, so copy the Sandman words across.
   - Croup, Vandemar, the Rat-speaker, the earl, the old woman, Iliaster and Old Bailey have no ethnicity or age in their locks (all are white on their sheets). I wrote lookWords for each.
   - Vandemar's lock says "the same wrong black suit", but his sheet has a black jacket over a black T-shirt with no shirt or tie, and rings on both hands.
   - Lamia's top is pinned on her **right** shoulder on the sheet, but the lock says left (mirrored).
   - Gary's sheet reads late thirties to forty, not "about thirty".
   - Door's age disagrees: about 22 in the look, "Nineteen" in voices.json and the voice sheet.
   - Jessica's sheet notebook carries the stray word "Arthur", which a picture model could copy.
2. **Address and pronoun contradictions.**
   - The earl's card address is "mooncalf", but scene 9.4's canon says *Tooley* calls Aurie a mooncalf and the earl does not. Suggested address for the earl: "young woman" or "my dear"; keep mooncalf for Tooley.
   - Jessica's address "er, sorry" only fits after the erasure (4.1, 10.5). In 1.2 she is her fiancée and calls her Aurie.
   - Islington is "she"/"young woman" on the card and sheet but "it" in every book.json scene (and in the novel, where the angel is sexless). Pick one so the writer stays consistent. I wrote the profile as "it, in a woman's shape".
3. **The Ordeal (other-aurie, 14.1).** The source and the scene include the END IT ALL posters and a step towards the rails. Because the player is a real person, I framed the other Aurie's pull as giving up, resting, letting go and accepting she is unwell (which is how the novel's Ordeal works: kindness, not violence) and never as urging self-harm. If you want it harsher, say so; it is your call, not mine.
4. **Small canon slips** (keep or fix, your choice):
   - 0.2 calls Matthew "Lucienne's raven". In the Sandman he is Dream's raven, and in this game Aurie is Lady Dream.
   - The earl's grudge (the White City retreat, his eye) and Gary's surname (Perunu) are the game's own details; I could not confirm either in reachable sources. Fine as deliberate changes.
   - Hunter's "never lies" is right in spirit: she betrays by silence, not by lying.

Deliberate changes I left alone:
- Hunter recast as Kazakh-Han (in the novel she is a dark-skinned redhead, played by Black British actresses on TV and radio).
- Door as British Chinese, about 22 and alluring.
- Islington as a woman in gauze.
- Lamia in white linen (the novel's Velvets wear dark velvet).
- Anaesthesia as a British Filipina of 19.
- Jessica as British Korean; Gary as British Chinese.
- The abbot as Black British (as in both adaptations: Earl Cameron, George Harris).
- Lucienne as a Black woman (as on Netflix).

## Notes per character

### Door
- **Family:** Lord Portico of the House of the Arch is her father. The family's names are all portal words (Portico, Portia, Arch, Ingress) (Neverwhat blog). She is the eldest daughter. The angel later reveals that one sister was kept alive, so her little sister may still live.
- **Talent and mind:** Openers can open anything, not only doors (Wikipedia), and each opening drains her; she goes grey in the museum. She trusts whoever her father trusted, and the faked journal exploits that. Her guilt over dragging Richard down, her strength, and her refusal to need rescue are noted in the Neverwhat reread.
- **Look:** she wears mismatched layered clothes (allthetropes; the comic dressed her more nobly). The novel stresses her strange, shifting eye colour. On the sheet the eyes read amber-brown, so I suggest "amber-brown eyes that catch the light like opal" rather than "fire-opal" alone.
- **Adaptations:** Laura Fraser (TV), Natalie Dormer (radio). In the Neverwhat comments, the actress agreed Door also wants to go home.
- **Game layer:** in 15.4 she hugs and pats Aurie, so the profile lets her flirt back on her own terms as the bond grows.

### The marquis de Carabas
- **Origins:** inspired by the cat in Puss in Boots, with a name borrowed from that fairy-tale lie (Wikipedia, allthetropes). Gaiman based him partly on the Doctor (allthetropes).
- **Mind:** catlike, hates owing debts, always has something useful in his pockets. He hides his life in a box with Old Bailey and lets the gentlemen kill him to learn their plan (allthetropes, Wikipedia).
- **Adaptations:** Den of Geek: Paterson Joseph stole the show. CultBox calls David Harewood's radio marquis "magnificent".
- **How the Marquis Got His Coat Back** (Rogues, 2014; now a coda to the novel, per Wikipedia): his vanity about the coat, and a brother, Peregrine, from his hidden past (the reviews confirm Peregrine and Shepherd's Bush). The profile uses this to give him a past he hides behind style.
- The card's "never answers a question directly" and "never admits fear" fit both the novel and the adaptations.

### Mr Croup and Mr Vandemar (croup-vandemar, croup)
- Croup is talkative, pompous, fox-like and fond of fine china; Vandemar is tall, brutish, wolf- or hound-like, and eats live animals (Wikipedia).
- Croup is verbose, lectures, throws knives and destroys beautiful things. Vandemar is literal, misses rhetorical questions, eats anything, and his nature is never explained (allthetropes).
- They are a menacing double act that is also comic (Den of Geek).
- In the novel, Croup's faded china-blue eyes are part of how they are told apart (search summary of the novel's description).
- The card's synonym-and-literal pattern is right. I added: Croup grovels only on the telephone; Vandemar repeats a word he liked; the pairing is CROUP first, VANDEMAR last.
- Croup's solo profile covers 4.2: he is fishing, because he doesn't know where Door is (the card's secret).

### The Lord Rat-speaker
- He serves the rats and directs his people by their will. At the end he returns the bag, and the rats bear Aurie no grudge over Anaesthesia (search summary of the novel; book.json 21.5).
- TV: Sean O'Callaghan threatens Richard in the chamber. Radio: Johnny Vegas, whose own voice is northern; the card's "London-adjacent" is fine.

### Anaesthesia
- Born in London Above, ran from a bad home, joined the rat-speakers, wears a quartz bead from an earlier market, and is lost on the bridge; Richard keeps the bead (search summaries; allthetropes; Reactor).
- Adaptations: Amy Marston (TV), Yasmin Paige (radio).
- In the novel she is very young. The game makes her 19, so she is marked `young: false`, but the I AM 11 badge plus "small and thin" could push a picture model towards a child, so "a woman of nineteen" must lead every prompt.
- I could not verify the I AM 11 badge in reachable sources. It reads as a keepsake from the birthday she ran away on, which fits her card.

### The earl
- Lord of Earl's Court, a Tube train in London Below, with an old grudge against the marquis (Wikipedia, dswilliams.co.uk).
- Adaptations: Freddie Jones on TV (the BBC required a northern accent, per Den of Geek); Christopher Lee on radio, "doolally" (CultBox).
- In the novel he is forgetful and gallant, with a lecherous streak towards Door. He sent Portico to Islington and later knights the hero (book.json 9.5, 21.5).
- His card has empty knows, secrets and redLines, so the profile's mind and bonds fill those gaps for the writer.

### Jessica
- She controls Richard's life and ends the engagement when he helps Door (Wikipedia, novel). Elizabeth Marmur's Jessica is upwardly mobile (Den of Geek). Romola Garai's is "difficult" (CultBox). Reactor calls her vain and self-absorbed; allthetropes notes the book also has her giving to charity.
- I kept her human: she loves in her own way, is ashamed of stepping over the girl, and later wants Aurie back, perhaps for the new title.

### The Angel Islington
- Sexless, called "it", serene, affably evil, drowned Atlantis, wants to storm Heaven (allthetropes). Guards London Below partly as penance for Atlantis (Wikipedia).
- Peter Capaldi played it androgynous and distant on TV (Den of Geek); Benedict Cumberbatch played it "delirious" on radio (CultBox).
- The card's rule (no hint before 20.3, one scream only) is kept.
- See owner decision 2 on the pronoun.

### Hunter
- A legendary hunter of the great beasts under cities (an alligator under New York, a bear under Berlin, and others), lioness imagery, once served Serpentine, sells Door for the spear, dies so the hero can kill the Beast (Wikipedia; allthetropes; search summaries; book.json 12.1 and 12.2).
- In the book she is a dark-skinned redhead with subtext with Serpentine (allthetropes), so the profile has her flirting cool and direct with a woman.
- Tanya Moodie (TV; Den of Geek reports a BBC casting requirement) and Sophie Okonedo, "intimidating" (radio). The game's recast is deliberate.

### The abbot
- He commands the armed Black Friars who guard the key at Blackfriars (Wikipedia). Earl Cameron (TV) and George Harris (radio), both Black actors, so the game's Black British abbot matches.
- In the novel he is blind and gentle. The Ordeal begins with tea, and he keeps a wall of those who failed (book.json 13.1 to 13.2).

### The other Aurie (the Ordeal)
- In the novel Richard's Ordeal is a mind-screw on the Blackfriars platform (allthetropes calls it a Room 101 that may be a delusion). "Gary" says he is Richard; Jessica says he had a breakdown; the small toy falls by the rail; remembered voices save him.
- The game keeps all of this (14.1). See owner decision 3.

### Lamia
- A velvet-clad, vampire-like seductress who drains warmth; Tamsin Greig on TV (Wikipedia), Lucy Cohu on radio. Named after the Greek demon (allthetropes).
- The marquis forces her to return Richard's warmth (novel).
- Flirting is her feeding, so the profile lets her take up desire fully, at a real price.

### Gary
- Richard's colleague and friend. The Ordeal wears his face. After the return he believes Richard was ill (novel).
- Damien Lyne (TV), Paul Chequer (radio). I found no performance notes. The card's knows and secrets are empty, so the profile's mind fills them.

### Lucienne
- From the Sandman. Netflix's Lucienne (Vivienne Acheampong) is a Black woman; the comics' Lucien was a white man (WhatToWatch). Acheampong calls her fiercely loyal, perhaps to a fault, and loves the library of every book written or dreamed (EW via Yahoo, Popverse).
- The game's Sandman card governs her voice. Her Neverwhere scenes are 0.1, 0.2, 23.4 and 23.5.

### The old woman
- The prologue in Scotland: she reads Richard's palm, sees a London she doesn't know, and tells him he has a good heart (novel; Wikipedia confirms Richard is a young Scot moving to London).
- The game brings her back in 22.6 with the umbrella and makes her one of the saving voices in 14.1.

### Iliaster
- Richard Leaf (TV) and Paul Stonehouse (radio) are the only confirmations I found. His role is small in the sources, and most of his card is the game's own expansion.

### Old Bailey
- The marquis's old friend; lives among pigeons on the rooftops; wears feathered clothes; guards part of the marquis's life (Wikipedia). He holds the soul box and is trusted because he owes the marquis (allthetropes).
- Trevor Peacock (TV), Bernard Cribbins (radio).
- The voice sheet's "cheep cheep" is the game's own; use it sparingly or it becomes a tic.

## Sources
- https://en.wikipedia.org/wiki/Neverwhere
- https://en.wikipedia.org/wiki/Neverwhere_(novel)
- https://en.wikipedia.org/wiki/Neverwhere_(radio_play)
- https://www.denofgeek.com/tv/looking-back-at-bbc-twos-neverwhere
- https://www.clivebanks.co.uk/Neverwhere/Neverwhere.htm
- https://cultbox.co.uk/reviews/books-a-cds/neil-gaimans-neverwhere-radio-adaptation-audiobook-review
- https://reactormag.com/adventures-in-london-below-neverwhere-by-neil-gaiman/
- https://allthetropes.org/wiki/Neverwhere
- https://neverwhat.blogspot.com/2010/03/no-its-just-door-d-o-o-r-like-something.html
- https://ca.news.yahoo.com/sandman-breakout-star-vivienne-acheampong-140000315.html
- https://www.thepopverse.com/netflix-sandman-gaiman-vivienne-acheampong-lucienne-interview-san-diego-comic-con/
- https://whattowatch.com/features/who-is-vivienne-acheampong-all-about-lucienne-in-the-sandman
- https://en.wikipedia.org/wiki/Marquis_de_Carabas
- Neil Gaiman, *Neverwhere* (author's preferred text, 2005) and *How the Marquis Got His Coat Back* (2014), read from memory and paraphrased
