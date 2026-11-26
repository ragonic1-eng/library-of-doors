# Coraline, Part Two: "Going back" (novel chapters 5 to 7)

Owner, 2026-11-24: "continue to write and produce chapter for caroline. then start building on it! if there is new
character please generate the character sheet first." Built the open way (plan-coraline.md section 13): free
stretches with places, talks, filmed set-pieces, a game in every set-piece, no fixed ending. Her acts always happen;
nobody new appears in open play beyond this cast; the real house is never magic by itself.

## 1. Where she comes in

Part One closes in the armchair of the real flat: nobody has come home. Each close leads in its own way (read from
her save, words only, as the bridges do):

| Part One close | Part Two opens with |
|---|---|
| 2.96 The plate kept warm ("I'll think about it") | The china plate is on her own kitchen table in the morning, empty, warm to the touch |
| 2.97 The cat's road | The cat is asleep across her feet; it stays the two days |
| 2.98 Home early | A note in her mother's hand, "Back soon", that was not there last night |
| 2.99 The door locked | The black key is on its hook again, though she put it in her pocket |

## 2. The scenes

Stills carry an animated overlay; a clip for each scene's key moment. Every scene has two or more choices or a talk.

| Scene | What happens | Her part | Pictures | Music · room tone |
|---|---|---|---|---|
| 3.1 A single child family | Two days alone: toast, frozen pizza, TV, her parents' bed at 3 a.m. | **Free stretch (open):** the real flat and the house: kitchen, study, her parents' room, the actresses' flat (limeade that tastes bright green; she can ask for a stone if she has none), Mr Bobo on the stairs. She can type her own silly story on her father's computer | 6 stills, 1 clip (3:12 a.m., the empty bed) | alone · empty-flat |
| 3.11 The mirror | The cat's cold paws wake her; it leads her to the hall mirror: her parents inside, waving limply; her mother writes on the fogged glass, then they fade | Two eye-holds; **game, trace:** what her mother writes on the glass, before it fades | 3 stills, 1 clip (the parents in the glass) | mirror · night-hall |
| 3.12 The police | She telephones the police | **Talk: the officer** (voice only, on the phone), 3 exits: report it calmly, beg him, apologise and hang up. Nobody is coming | 2 stills (the phone, her hand) | — · night-hall |
| 3.2 The wasps | Night; dressing gown, candle, an apple in each pocket, the key in the lock. She tells the cat a story: the wasteland, her father shouting run, his thirty-nine stings, and his walking back alone for the glasses he dropped. Going back was brave | **Talk: the cat**, then the door: step through, or shut it and wait (an evening close on its clip, never an ending) | 4 stills, 2 clips (the flashback; the key turning) | wasps-memory · night-room |
| 3.3 You don't frighten me | The passage; the candle snuffed; cold arms; the mirror trick (her parents glad to be rid of her) | **Talk: the other mother**, 3 exits (bite her own apple; take the hot chocolate; run back). A rat fetches the key into the apron pocket | 5 stills, 1 clip (the candle snuffed by a hand) | beldam · other-kitchen |
| 3.4 Dawn on the steps | The cat: "Dinner!" will do. Why me? | **Talk: the cat**, 3 exits (advice: challenge her, her kind loves games; what she is; a way out) | 3 stills, 1 clip (the cat pushes against her) | cat · other-garden |
| 3.5 Morning in her world | The paper butterfly; the clothes in the drawer; the other father doing nothing, face smoothing like dough; the locked drawing room; a snow globe with two little people | **Free stretch (open):** the other flat by day. **Talk: the other father** (he must not talk). **Game, find:** the snow globe | 6 stills, 1 clip (his face smoothing) | other-welcome · other-bedroom |
| 3.6 The edge of the world | Trees thin to the idea of trees, then white nothing; the house looms out of it again. The cat plays with a rat | **Free stretch (open)** into the mist, 2 choices at the rat | 4 stills, 1 clip (the white nothing) | edge · white-noise |
| 3.7 Beetles | Happy Families; the paper bag of beetles; crunch; "You aren't my mother"; the mirror opens like a door | **Talk: the other mother**, 3 exits (one is a lunge for the black key) | 5 stills, 1 clip (the mirror opens) | beldam · other-kitchen |
| 3.8 Behind the mirror | The dark cupboard; three ghosts; what she promises them | **Talk: the three ghosts** (they speak in turn), 3 exits; the ghost's kiss: look through the stone | 4 stills, 1 clip (the coldest hand) | ghosts · cupboard |

About 42 stills and 11 clips. Open play: three free stretches (3.1, 3.5, 3.6), each `imagine.open` with places.

## 3. New characters (sheets first, each approved by the owner in chat before any still or clip)

| Sheet | Who | Why new |
|---|---|---|
| C14 | **The three ghosts behind the mirror**, as grown people (every character in this book is a grown-up): a Victorian governess, a young woman of tulip time, a young man who has nearly forgotten his name. Two of the three lean Asian | Seen in 3.8 and later |
| C15 | **Her father, young** (about 35), for the wasteland memory of 3.2, made from his approved sheet | The flashback; Aurie herself is never shown in it (seen through her eyes) |

Not new: the police officer is only a voice on the phone (a voice from the voice sheet, no sheet). The mirror
parents are the approved mother and father.

## 4. Cost (estimate, before retakes)

Sheets about ¥8; stills about ¥20; clips about ¥45 (11 clips of about 6 s); voices and sound ¥0 to ¥5.
**About ¥75 to ¥90.** Live pictures in play stay under the cap of 6 an evening.

## 5. Order, each step with its check

1. Sheets C14 and C15, shown to the owner. *Check:* the owner's yes; `audit_look.py`.
2. Script of every scene (lines, offers, exits, the cards for the officer and the ghosts). *Check:* `check-story`,
   the player-view script read by fresh readers until a round is clean, the one-story audit.
3. Stills and clips from the approved sheets and plates. *Check:* `audit_likeness.py`, `audit-shots`, limb check.
4. Sound: new beds (alone, mirror, wasps-memory, edge, ghosts), room tones, effects. *Check:* `audit_sound.py`.
5. The reply check over the new talks and stretches (the owner's yes on its cost first).
6. Deploy on the owner's word; `check-live` must pass.
