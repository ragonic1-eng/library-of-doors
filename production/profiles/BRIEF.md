# Character profile research: the shared brief (2026-11-27)

Owner: "you didnt research in depth enough for each and every character in this story including the sandman etc all
books to know how the AI should think, react, reply, sound/voice, look like. which is the main catch of this game. take
your time to research and profile the character again."

## The game
"The Library of Doors" (D:\Claude\Graphicnoval\EBOOK, app in app/) is an interactive video novel, a gift for the owner's
wife, who plays the heroine Aurie in three books adapted from Neil Gaiman: The Sandman (she plays Dream, as "Lady
Dream"/"Aurie"), Neverwhere (she plays the Richard Mayhew role, as Aurie Mayhew) and Coraline (she plays the Coraline
role, as a grown woman, Aurie). Characters are played live by an AI writer: she types anything, and they answer in
character. How well each character thinks, reacts, speaks and looks is the heart of the game.

The game's own changes to canon are deliberate and stay (never "correct" them):
- Aurie is the hero in every book, an adult woman (Chinese-Malaysian, in her thirties); characters address her as their
  card's "address" says.
- Some characters are changed: e.g. Orpheus is Orphea (a daughter), Coraline's cast is East Asian (Miss Spink and Miss
  Forcible are British Japanese actresses, the other mother and the parents Chinese), and some ages differ. The card
  and the approved sheet win over canon for who someone is and how they look.
- It is an adult game: adults may flirt and take up her adult wishes in their own way (the owner's rule: what she does
  happens, her requests are taken up in character, never a flat no, a lecture or a question handed back). Nothing sexual
  ever involves anyone under eighteen: mark every child or teen "young": true and say they do not take it up.

## What to read first (each character's current state)
- The card: app/src/content/characters/<book>.json (name, address, voice, wants, knows, secrets, redLines,
  voiceDirection, look).
- The words of their look: app/src/content/looks.json (sandman, neverwhere) and production/<book>-cast.json "lock"
  (coraline, neverwhere).
- The approved sheet (LOOK AT IT): app/public/clips/<book>/sheets/<key>.jpg. The sheet is the truth of their look.
- Their sound: app/src/content/voices.json and production/voice-sheet.md.
- Where they appear and what they do: grep their key in app/src/content/books/<book>/book.json (scenes, beats,
  conversation.character, conversation.canon / possibilities).

## What to research (in depth, per character)
Neil Gaiman's source (the Sandman comics 1989-96 and spin-offs; Neverwhere the novel 1996/2005 author's text and the
BBC TV series 1996 and BBC radio play 2013; Coraline the novella 2002 and the Laika film 2009) and the major adaptations
(Netflix's The Sandman 2022 and season 2 2025, the Audible Sandman), plus reliable criticism, interviews and wikis
(the Sandman wiki, Neverwhere wiki, Coraline wiki, Gaiman's own notes and interviews). For each character find: their
psychology and worldview; their history; how they treat strangers, friends, enemies; what moves them; their manner of
speech in the source (diction, rhythm, era, dialect, habits); how actors played them (voice, bearing) where useful.

## Copyright
Never copy dialogue or prose from the books, comics or shows. Paraphrase in your own words. At most one quotation under
15 words in the notes file, none in the profile. The sample lines ("sayLike") are new lines WE write in their voice.

## The output (write only these two files; edit nothing else in the project)
1. production/profiles/<group>.json, one entry per card key:
```json
{
  "<card key>": {
    "young": false,
    "mind": "How they think: worldview, values, what they notice first, what they fear, how they size Aurie up and what changes their mind. 3-5 sentences.",
    "speech": "How they talk in words on the page: era and dialect, vocabulary, sentence length and rhythm, habits and tics, favourite turns of phrase, what they never say. 3-5 sentences.",
    "sayLike": ["three short NEW lines in their voice, for this game's moments, never quoted from any source"],
    "reacts": {
      "kindness": "one sentence",
      "hostility": "threats, insults, force",
      "flirting": "how they take up her flirting or adult wishes, in their own way (or, if young, that they never do)",
      "magic": "her impossible deeds, spells, and what she says the world is",
      "fear": "when they are afraid or cornered",
      "questions": "when asked about themselves: what they give, what they hold back"
    },
    "bonds": "their ties to the other characters of this book, 1-3 sentences",
    "voice": "a better one-paragraph CHARACTER VOICE for the writer (keep the card's meaning; richer and more exact)",
    "wants": "the card's wants, sharpened if the research shows it (or the same)",
    "lookCheck": "does the words of their look (card look / looks.json / cast lock) match the approved sheet? Name any gap, above all a missing ethnicity, age or hair colour that would let a picture model draw someone else.",
    "lookWords": "only if the look words are missing or wrong: a description of what the APPROVED SHEET shows (never a new look)",
    "sources": ["url: what it supported"]
  }
}
```
2. production/profiles/research/<group>.md: your notes per character (findings with sources), and anything the owner
   should decide (a card fact that contradicts canon in a way that seems unintended, a voice that seems wrong).

Keep card keys exactly as in the card file. Cover EVERY key in your group, versions too (e.g. alex, alex-old,
alex-child): profile each version as the person at that point in their life.
