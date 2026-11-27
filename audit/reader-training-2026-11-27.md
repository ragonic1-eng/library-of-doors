# Teaching the reader on her own lines (2026-11-27)

Owner: "the ai must be able to read what the user want to do, the reply should be related to user input. keep training,
or if there is a online data to learn this please learn it."

## What the published research says (searched 2026-11-27)
- Small models learn a task best from a handful of worked examples in the prompt; the largest models need them least
  (SLURP intent study: 79% with no examples, 84% with 20; smaller models gained more). https://arxiv.org/pdf/2305.13512
- Companion-game work routes a hard, unsure command to a bigger model and the easy ones to a small one.
  https://arxiv.org/html/2511.13112v1
- Understanding what a player intends goes with playing well (InterIntent). https://arxiv.org/html/2406.12203v3
- We cannot retrain the models on the gateway; "training" here means teaching through the prompt, with examples and
  rules, then measuring on her real lines.

## The test: 50 of her real lines (play log 2026-11-23 to 27), each with the plain answer
`app/scripts/reader-gold.mjs` (the answers), `app/scripts/check-reader.mjs` (runs the game's own reader prompt and
models on them). Run it before any change to the reader.

| | right (the reading the game would use) |
|---|---|
| before teaching | 35 of 50 (`reader-check-before-2026-11-27.txt`) |
| after | 46 to 47 of 50 (`reader-check-latest.txt`) |

What was wrong before, and what it was taught:
- "your nipple" with two people there was read as "everyone": now a named person, or else the last to speak, is the one.
- "Ayakabroom" was read as a person: a made-up magic word is her spell, and the reading says what the spell does.
- "Young Miss Spink" was read as a child, so Haiku would not read "Gooo naked!!!": each person now comes with their age
  and look from the cast card ("a slim, very pretty young British Japanese woman").
- A greeting or a stroke of the cat got an empty "wants": never empty now.
- Who she was talking to a line ago is given too.
- Five worked examples, from her lines that are not in the test (so the score stays honest).
- GLM often took 4 to 7 s (past the 5 s limit); Qwen reads adult lines as well and in about 2.5 s, so it replaces GLM.

The misses left are lines a person could read two ways ("Im here because of your nipple ... Ms forcible then stripped"
right after Miss Spink spoke), or my answers being too strict.

## Do the replies answer her? 14 of her lines replayed through the game (`reply-answers-her-2026-11-27.txt`)
- Free play: 9 or 10 of 10 answered her first (Miss Forcible strips when asked "why not go naked?", Spink says where
  the cat went, the dog picks her as the volunteer).
- Talks: the cat turned her spell aside ("A broom is for floors") and once answered with a flat "No". The reader's note
  now ends: the first thing in the reply takes up her line, what she does or casts happens, a question gets its
  answer, no flat no, quip, riddle or question back (a character's "Never" still holds). After it, the cat changes
  shape for her spell, and the other mother undresses before she talks.
