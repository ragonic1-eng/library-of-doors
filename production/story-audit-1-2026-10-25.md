# Story audit 1 · 2026-10-25

**Why:** the owner worried that writing the script batch by batch (A to F so far, at different times) had made the plot inconsistent. The whole script was exported in play order (`node app/scripts/dump-script.mjs neverwhere` → `audit/neverwhere-script-full.txt`). Two fresh readers checked it, one against the design pillars and master switches in `story-map-neverwhere.md` §0–1, one for continuity. Every finding was then checked against the text before anything changed.

## Fixed (batches A to F, plus quick fixes in G and H)

| # | Problem | Where | Fix |
|---|---|---|---|
| 1 | **Pillar 6 broken:** the angel's call to Croup ("they have the key… do as you like with the marquis… their employer is the angel") and its Atlantis dream were told at 15.2, spoiling the twist that is held back for the 20.3 flashback | 15.2 (F) | The dream, the rock pool and "their employer is the angel" are cut. The call stays, but the caller is only "a soft voice", as at 5.1. Three unneeded pictures were removed before they were drawn. Novel event 13-01 is marked as held back for the 20.3 flashback |
| 2 | Old Bailey hands the bead back, but the choice cleared BEAD_KEPT, so the bead never helped in the Ordeal | 7.1.B (C → E) | The flag is kept |
| 3 | Door's sister is said to be killed, then is "alive" at 20.5 and 21.3 | 5.4 (B → G) | "Her whole family killed, but for a little sister who was never found." |
| 4 | "Since Saturday", but Door left on Sunday night | 4.2 (B vs A) | "Since Sunday" |
| 5 | People named before anyone tells Aurie their names: Iliaster, Anaesthesia, Lear, Tooley, Miss Whiskers, Fuliginous | 4.4, 6.1, 9.1, 9.4, 10.1, 13.1 | Each is named where Aurie meets them |
| 6 | Lamia introduced twice, as if new at 15.1 | 15.1 (F vs C) | "The palest of the velvet sisters from the market" |
| 7 | Aurie told "an angel named Islington" at 8.4, then thinks it's a district at 9.1 | 8.4 (C) | Door says only "Islington" |
| 8 | The angel is "it" in C to F but "she" in G | 11.1 canon, 20.3, 20.6 | "It" throughout the narration (the voice stays a young woman's) |
| 9 | Croup thanks Aurie in front of Door, and Door never reacts | 10.4 (A → D) | [IF TOLD_CV] "Door looks at Aurie a long moment before she answers." |
| 10 | "Hunter saved your life. Twice." is false on some branches | 10.4.B | "Hunter has kept us alive." |
| 11 | Hunter can't go Above, yet she waits at the museum's street steps | 11.2 (D) | "Back down through the iron door, Hunter is exactly where they left her." |
| 12 | No link to Serpentine's stable | 12.1 (D → E) | "Before dawn, Hunter carries them both somewhere safer." |
| 13 | On the key-kept branch Aurie warns herself about her own string; Croup searches her pockets for a key she wears round her neck | 15.1, 17.1 (F) | Door says the warning on that branch; Croup "tugs the string from her collar" |
| 14 | Hammersmith's copy of the key (the 20.5 twist) had no set-up when Aurie hands the key back | 15.3.A | The "chain, and his discretion" line, plus Hammersmith studying the key, on every branch where Door holds it |
| 15 | Door hugs Aurie and pats her bottom (planting the real key) right after Aurie refused her the key | 15.4 on NO_COPY | A cold line on that branch |
| 16 | "Why did people think you were dead?", but nobody told Aurie he had died | 16.3, 17.1 (F) | "You look like death, says Aurie. They killed me, he says." |
| 17 | The warning "I told you about her" can be false | 17.1.D | "Hunter. I knew it, Door. I'm sorry." |
| 18 | The marquis has the obsidian beast and a crossbow after the Sewer Folk stripped him | 15.5 → 17.3, 18.1 | Old Bailey hands back what he kept for him |
| 19 | 20.3 reads as if Door's finger snaps | 20.3 | "Aurie's little finger" |
| 20 | "Meat hooks" line told twice across a scene break | 20.4 → 20.5 | Cut from 20.4 |
| 21 | Ending C plays "Nothing opens" after the taxi branch too; one 22.4.A line could never play | 22.4, 23.4 | New flag CUT_DOOR; the dead line removed |

**Checked and rejected:** "20.2 can never be reached." It is reached: 20.1 has a scene-level branch (LATE → 20.2; LATE with NO_COPY → 20.7), which the first export didn't print. The export now does.

**Held up across every batch:** pillar 3 (grimy, dry humour, homeless shown with dignity); Aurie in every non-cutaway scene and never two cutaways in a row; the knife switch (set at 19.3, read at 21.2, 22.1 and 22.4); the murder → Islington → token → Beast chain; present tense, no quotation marks and "says X" in every batch; no leftover "Richard" or "he" for Aurie.

## New guard (rule 19)

`book.reveals` lists each held-back twist and each named person or thing, with the scene where it is first revealed. `check-story` fails if it is missing there, or appears anywhere earlier in play order: narration, choices, talk openings, or a talk's canon (the live dialogue can repeat canon). It now covers the angel's call (20.3), the angel's name as an angel (8.5), Hammersmith's copy (20.5), and the first naming of Iliaster, Anaesthesia, the Velvets, Lear, Tooley, Miss Whiskers, Fuliginous, Hammersmith and Lamia. Every new batch adds its own reveals.

## Carried into the batch G and H rewrite (chapters 18 to 23, older draft)

1. **20.3 flashback:** today it's one crowded line. It needs its own beats and a picture: Atlantis drowning, the angel waking, the rock pool, the call to Croup. That is the payoff the 15.2 cut now saves for.
2. **LATE path wording:** 19.5.A "runs straight through the labyrinth alone" and 20.1 "Alone" don't fit when 19.1.C set LATE, or when the marquis walks with her (19.5.B).
3. **Spear handover:** Aurie carries Hunter's spear from 17.3. 19.1 needs "Hunter takes the spear from Aurie" before it falls from Hunter's hands.
4. **Injuries in London Above:** the splint and stitched ear should be seen in 22.1 to 23.4 (pillar 7). Jessica's change of heart in 22.1 needs a set-up beat; the current line is garbled.
5. **BEAST_LIVES** is set at 19.1.C and never read after 19.5. Give it one line in 21.x or 23.x, or drop it.
6. **22.3:** "A Friday night out" and "A Friday in the pub" read as two Fridays in a row.
7. **23.5** after 21.1.C (key given back): the silver key in her hand is still right, because she keeps the relic on every branch. Say so in a line.
8. ~~The Hunter warning at 17.1 comes after the kick.~~ **Done (owner: "warning come before the betrayer"):** 17.1 is now The trap, where Aurie warns Door or shouts for Hunter; 17.2 is Hunter's choice; the dead end moved to 17.4.
9. G and H pack four or five events into a beat. Rewrite them in the one-thought style, and run this audit again before sign-off.
