# Logic and code audit, 2026-11-25

Owner: "Run a full logic and code audit on this game ... Make sure there is no bug in game progress, sound, visual.
No bug in the narration and sound effect." Three read-through audits of the code (progress and saves; sound and
narration; visuals and screens), then each finding checked against the code before it was changed. A code audit finds
what can be seen by reading: it cannot promise that no bug is left. Tests: 178 pass.

## The story's own map: clean

Every `next`, branch, choice, dead-end return, game failure, `renamed` and `start` in the three books points at a
scene that exists; every scene can be reached; no scene but an ending lacks a way on. The five scenes where every
choice has a condition have conditions that cover each other, so she can never be left with nothing to press.

## Fixed (live once deployed)

| # | Area | What she met | Cause | Fix |
|---|---|---|---|---|
| 1 | Sound | After skipping many scenes, crackle (voices fixed earlier the same day) | Every sound effect kept its mixer nodes for good | Released when the effect ends or fades |
| 2 | Narration | A line cut off mid-sentence, then about 30 s of nothing (slow connection) | The saved copy arriving late replaced the source of a line already playing | The late copy is let go |
| 3 | Narration | The narrator speaking under the menu or behind another app | A line could start while the game was paused | It waits for the pause to end |
| 4 | Voices | A voice she had skipped while paused spoke again on resume | Resume restarted everything that had been playing | Only what is still alive is restarted |
| 5 | Voices | The voice slider did nothing to the line being spoken (or halved it twice) | Levelled and streamed voices had their level set once | Both follow the slider at once |
| 6 | Music | The library theme and the ending music played on behind other apps | Neither watched for the page being hidden | Both wait and come back |
| 7 | Voices | "Hear again" at full volume on an iPhone | It bypassed the mixer | It goes through the mixer |
| 8 | Games | A phone call or the menu lost her the duel and the Oldest Game | Their clocks ignored pause | They wait while paused or hidden; so do the time bars |
| 9 | Pictures | In free play, a picture thrown away and the next never made | A new act cancelled the first picture and was blocked by it | The old request is dropped; the new moment gets its picture |
| 10 | Free play | Stuck on "the house is deciding" after a dropped connection | An empty answer was not treated as a failure | It is; her words go back in the box |
| 11 | Notes | 7 to 9 second notes vanished at 5; a repeated note stayed invisible | A fixed 5 s fade; the same text never restarted it | Shown for the time asked, every time |
| 12 | Visuals | Sparks, mist, camera sway and the still's zoom carried on while paused | They had no pause | All hold still with the picture |
| 13 | Visuals | A still drifted under the buttons for 16 s; moved even with reduced motion | The steady-camera rule covered only held frames | Stills hold under buttons; none push in under reduced motion |
| 14 | Offline | The library dark when offline after an update | The new offline shell skipped the picture because the old shell still had it, then the old one was deleted | The new shell keeps its own copy |
| 15 | Saves | "Start from the beginning" on a book's first page wiped EVERY book | It replaced the whole save | Only that book restarts |
| 16 | Saves | Another book's choices appearing in a book's ending page; a later book deleting an earlier book's journal | Scene ids repeat across books (19 shared by Sandman and Neverwhere) and the journal was kept by id alone | Each entry names its book |
| 17 | Saves | Every reply request carried tens of kilobytes of checkpoints | The whole save was sent | The writers get the save without checkpoints |
| 18 | Eye button | The "next page is on its way" wait stayed when words were hidden | It sat outside the hidden layer | Hidden with the rest |

## Found, not changed: the owner's decision or a larger piece of work

1. **Replaying an earlier book resets what later books earned.** "Play again" on the Sandman puts mercy, relics,
   relations and memory back to how they stood when the Sandman began, although the dialog says "Your other books are
   kept." Decision needed: should replaying an old book ever touch what she is in the newer ones?
   **Fixed 2026-11-26** (owner: no, it should not): with a newer book begun, what she is stays; only the old book's own pages go.
2. **A reload between a choice and the next scene applies the choice twice.** Its effects are saved at the tap, her
   place only when the next scene begins; "Update now" or a discarded tab in between replays the scene. Fix: keep her
   state as it was on arriving at a scene and restore it on resume. Medium-sized change to the save.
3. **The save may outgrow the cloud copy.** Each chapter opening keeps a full copy of her journal and memories; the
   200,000-character limit of "Play on another phone" could be passed late in a book, silently. To measure on a real
   save before changing the limit.
4. **Small:** a chapter restart leaves Coraline's "marks" from the undone stretch; Undo after a talk that the writer
   ended drops one exchange too many; live pictures are never freed from memory in a long session (up to 40 a book);
   the plate fetched when the picture service fails has no version tag; the title page's "turn your phone" card cannot
   be dismissed in a narrow desktop window; the heartbeat sound may run on over the first line after a choice.

## Not covered by a code read

How each screen fits at 740x360 and other small phones; anything only a real phone shows (the static fix, the locked
screen); the reply writers' behaviour (that is the reply check's job).
