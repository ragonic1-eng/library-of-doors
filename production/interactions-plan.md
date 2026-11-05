# Timed actions with real stakes (owner's brief, 2026-11-05)

"The monster is already coming at Aurie; the screen suddenly asks her to tap and hold until Aurie closes her hand and
turns it to sand. Fail, and she dies and goes back to the scene before. Swipe to kill, keep tapping to get through a
fight. Every failure ends on a picture or a video that explains it. The action must make sense for the scene, and the
flow must stay correct."

## What the engine has today

- Gestures on a beat: `hold` (with whispers, and the eyes-open reveal) and `swipe` (door, or the wing cut as a blade).
  Skip always passes them; nothing can be failed. `holdChoice` (the siege) turns a hold into one of two choices.
- Dead ends: a scene of `type: "end"` with `retryFrom` sends her back to an earlier scene and restores her state from
  the checkpoint taken on arriving there. The Sandman book has no dead end yet; the rule is that every one plays on
  video (feedback-endings-on-video).

## What the engine needs (one build, used by every scene below)

1. `within` on a gesture: milliseconds she has to finish it, shown as a thinning ring round the pad, with a jolt and a
   red vignette when it appears (the "sudden" part). A hold's `ms` must fit inside `within`.
2. A new kind `tap`: tap `count` times within `within` (a fight she must keep pressing through); the pad fills as she taps.
3. `fail` on a gesture: the scene to go to when the time runs out (a dead end with `retryFrom`, so she sees the
   consequence on video and goes back). Skip still passes a gesture (it never traps her), but a timed gesture's Skip is
   the fail, not the pass, so the stakes are real; the Developer menu can jump past it.
4. The failure clip is the consequence, never a black card: one short clip per failure, made like every other clip
   (first frame from the scene's own still, LIKENESS rules).

## Scenes where a timed action makes sense (the Sandman)

| # | Scene | What is already on screen | The action | Success (existing picture) | Failure (new clip), and where she goes back to | New media |
|---|---|---|---|---|---|---|
| 1 | **0.0 The Queen of Dreams** (the owner's example) | Lucienne's report: a nightmare is slipping out. New: the nightmare turning and coming for her across the library floor. | **Hold** "Close your hand." within 4 s, hold 2.5 s | 0.0b, Aurie closes her hand, the nightmare is unmade | It reaches her: the library goes black, and the voice: "Dream does not die. But for a moment she forgets who she is." Back to 0.0. | 2 clips: the nightmare coming (~¥3), the failure (~¥3) |
| 2 | **1.5 Escape** | The young guard asleep against the glass (1.5a). New: he stirs. | **Swipe** "Step through the glass." within 5 s, before he wakes | 1.5b, she steps through his dream | He wakes; the door closes; the circle holds. "Another year in the glass." Back to 1.5. | 1 clip: the guard waking (~¥3) |
| 3 | **2.7 The Oldest Game** | Choronzon names a form; she must answer (typed). | **Answer within 25 s** (a countdown on the input; no new gesture) | her answer, as now | Already written: 2.7.LOSE, "Choronzon's form swallows hers", Lucifer allows one more game | none |
| 4 | **2.9.A Walk into the diner** | Dee turns the ruby on her (2.9c). | **Tap** 12 times within 4 s: she holds on through the blast | still-ruby-inside, she crawls into the stone | The ruby burns her out: everything she poured into it is gone. Back to 2.9. | 1 clip: the failure (~¥3) |
| 5 | **5.2a The Corinthian** | He is their hero; Aurie is at the back of the hall. New: he sees her and comes for her eyes, mouths open. | **Swipe** "Catch him." within 3 s (a blade-swipe: her hand across his path) | the three choices (unmake / remake / free) follow, as now | He takes her eyes. "A nightmare that kills its maker." Back to 5.2a. | 2 clips: the lunge (~¥3), the failure (~¥3) |
| 6 | **2.4 Rachel** | Rachel breathing the sand. | **Hold** steadily 4 s: draw the sand out of her gently (whispers: "faster", "she is screaming") | 2.4.A's gentle ending | Not a death: too fast, Rachel screams, and the story takes the cold road (2.4b, Johanna's curse) with the pouch in hand. No new media, and the flow stays the book's. | none |
| 7 | **7.1a The Search** (with Matthew) | Matthew dives at Loki's eyes (7.1d). | **Tap** 10 times within 4 s: drive Loki back | still-daniel-safe | Loki finishes the fire; the boy is a god's and no longer Lyta's. Back to 7.1a. | 1 clip: the failure (~¥3) |
| 8 | **7.3 The Siege** (already a hold) | Hold the gates, 8 s, with whispers | keep as it is: letting go is a choice (send them away), not a death | | | none |

Kept as they are, on purpose: **6.2o "Don't look back"** (the story says Orphea looks back; a hold she can win would
break the myth), **4.1 the wing cut** (already a blade swipe), **fin-walk "Take her hand"** (an ending, not a test).

## Neverwhere, when its pictures are made

The Great Beast's charge (the spear thrust: swipe), the ordeal of the key (hold through the voices), Night's Bridge (hold
her breath), Croup and Vandemar at the door (tap to hold it shut). Same engine, no new kinds.

## Built (2026-11-06)

1 the nightmare, 5 the Corinthian, 2 the escape (swipe within 5 s; fail: the guard wakes, "Another year in the glass"),
3 the Oldest Game (`conversation.timeout`: 25 s to answer, then the written loss), 4 Dee's diner (tap 12 within 4.5 s;
fail: the ruby burns her out), 7 Loki's fire (tap 10 within 4.5 s, only on Matthew's road; fail: the fire finishes).
6 Rachel's sand (owner, 2026-11-06: built after all, as a proper dead end): on the kind choice, "Draw the sand out of
her. Slowly." is a 4 s hold within 6.5 s, with whispers urging her to hurry; fail = end-2.4-fail, clip 2.4-fail (the
sand tears out of Rachel in a spiral, whites out, black), "Too fast. The sand tears out of her, and Rachel screams, and
does not stop. There was a kind ending. This was not it.", back to 2.4.

## Order and cost

Engine first (no media, one day), then scene 1 (the owner's example) to feel it on the phone, then 5, 2, 4, 7, 3, 6.
About ¥20 of clips for all seven if every take lands first time; plan ¥30. Each failure clip needs the owner's sign-off
of its line before narration is recorded.
