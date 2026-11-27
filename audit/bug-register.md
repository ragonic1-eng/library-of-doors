# Bug register: every bug so far, grouped by cause, and what now guards each family (2026-11-27)

Owner: "This game is so buggy. Can you reorganise whatever bug and problem we have identified so far. Log them and go
through again. I need you to look into it and prevent it from happening."

**200 bugs** found from 21 October to 27 November (every fix in CHANGELOG.md, plus the 15 November playthrough).
**95 came back** at least once after a first fix. The full list, one line per bug with its symptom, cause, fix and
guard, is in `audit/bug-register.json`.

## The families, biggest first, and their guard now

| Family | Bugs | Came back | Guard now | Gap left |
|---|---|---|---|---|
| Faces drift, or the face fix lands on the wrong person | 19 | 12 | Made pictures: the likeness and look audits in the story check (no deploy with a failing face). Live pictures: the check compares every person with their sheet; since today Venice gets each face up close from its own sheet | Live pictures are judged by AI, not measured |
| An AI model left the service, hung or timed out | 15 | 6 | Model check in the deploy script; voice check and the backup voice at Venice in the live check; talk writers get 15 s to start and 20 s to finish | Nothing watches between deploys (see offer below) |
| Story turns not shown or explained on screen | 15 | 9 | Sense reads; the story check refuses a changed chapter until it is read again | |
| State not carried to the next step | 14 | 6 | A refused memory is never kept; who is undressed is kept as a mark until dressed (tests: continuity) | |
| Our own rules too strict: the world refuses or deflects her | 12 | 7 | The reply check and her lines replayed before prompt changes | |
| Screen layers overlap or cover the picture | 12 | 6 | The stacking order pinned by test (picture 1, loop 2, effects 3, vignette 4, cards 14); thought and ripple in one column; a talk's ripple now joins the talk | No screenshot test at phone size |
| Look words missing heritage or age, or copied wrong | 11 | 6 | Tests: every card's heritage in its picture words and back; every sheet has words; Matthew a raven, Lyta not pregnant; the sheet publisher never overwrites them | |
| Wrong or unstable voice | 11 | 3 | One voice sheet per character, checked in the story check | |
| Saves, navigation and offline across books | 10 | 3 | Save check before every deploy; books tests | |
| Pictures not matching the moment | 9 | 4 | The picture check, told the whole group and the conjured figures | |
| **A model's refusal kept as content** | 8 | 4 | **New today:** a refusal is never kept as the memory or a web finding; replies and beats that are not in their form go to the next writer (test: families) | |
| Timing and reveal order | 8 | 2 | Reading time per line pinned by test | |
| **Word rules misreading her lines** | 6 | 4 | **New today:** the rules moved to one file and tested on her own real lines from all three books. It found one more bug at once: "the other mother" counted as her real mother. Fixed | |
| **A fix in free play but not in talks** | 6 | 2 | **New today:** one shared word-rule file; her words taken out of the moment in talks too | |
| Video: scale, limbs and seams drift | 6 | 3 | The shot audit and the limb guard in the clip tools | |
| A writer breaks a character's rule or acts for her | 6 | 4 | Rules enforced in code after writing (orders, misnames) | |
| **Thinking models use up the budget** | 5 | **5** | **New today:** a test scans every short AI call and fails if one does not switch thinking off. It found two more: the letters and the ending reader (fixed) | |
| Limits confusing or blocking her | 5 | 3 | One rule now: 125 pictures she sees a day (test: picture-cap) | |
| Checks stale or blind (tests pinned to old wording) | 5 | 2 | A deploy stops on any failing test | |
| Shipped before the fix or media were ready | 4 | 2 | The ready check and the live check after every deploy | |
| Replies repeating | 4 | 1 | The repetition measure in the reply check | |
| Her ending choice misread | 2 | 1 | The ending reader no longer thinks first (fix waiting for your yes) | |

## Fifteen old fixes nothing guarded: all still in place, now each held by a test
B004 (words in asterisks spoken), B005 (hint box over the talk), B006 (her line sent twice), B009 (Aurie shown
unclothed), B012 and B029 (layers in the wrong order), B036 (thought and ripple overlapping), B057 (talks silently on
the backup writer), B072 (lines gone before she could read them), B076 (slow voice, dead model not benched), B081 (dead
plane wifi), B088 (116 failed requests on Coraline's loading screen), B100 (a reply of only "…"), B109 (library labels
overlapping), B131 (no beat when two writers failed). Test: `app/tests/regressions.test.mjs`.

## Still open from the 15 November playthrough
B13, B17, C19 to C24, C26: they wait for your picks in `audit/playthrough-2026-11-15.md`.
