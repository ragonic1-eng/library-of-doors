# The sense read: how a chapter is proven to make sense (owner, 2026-11-06)

Owner: "How many times have we done this already? It kept having to identify gaps. Can we do a deep finding instead of
keep having gaps? And don't just gap, make sure it makes sense."

## Why gaps kept coming back

1. The Sandman was never read whole for sense. Its audits were narrower: words against pictures, actions shown on
   video, chapter 7's gaps. Only Neverwhere had a full story read (2026-10-25).
2. Readers knew the story. They were given the full script with its notes and canon, or knew the comic, so they filled
   in what the screen never said (Lyta's house reads fine if you already know why Dream does it).
3. One path. A play-through follows one set of choices; gaps hide on the others.
4. Nothing forced a re-read. Chapters changed after every audit and no check said "read this again".

## The method (every time a chapter changes)

1. `node app/scripts/player-view.mjs sandman` writes `audit/sandman-player-view.txt`: the game exactly as the player
   sees it, every path, each conditional line labelled with the choice that unlocks it, no notes, no canon, no flag
   names. It also writes `audit/sandman-chapters.json`, a fingerprint of each chapter's on-screen text.
2. Fresh readers who have never met the Sandman read it whole and report on their stretch, against eight questions:
   why (is the reason on screen before the act?), who/what (introduced before used?), where/when (bridged?), cause and
   effect, choices (every option's path), contradictions (on any path), feeling (do reactions fit?), and outside
   knowledge (anything only the comic explains). The prompt is the one used on 2026-11-06 (CHANGELOG).
3. Every finding is checked against the script on every path before anything is changed; false alarms are noted.
4. Fixes go in as beats on the scene's own pictures where they can; new lines are listed for the owner's sign-off
   before narration (plan rule 12); a fix that needs a new picture says so.
5. When a chapter's findings are fixed, its fingerprint is recorded in `audit/sense-sandman.json`. check-story fails
   any chapter whose on-screen text no longer matches its recorded read, so a changed chapter cannot go live unread.
