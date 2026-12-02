# Playing as her: a simulated player test (2026-12-02)

Owner: "simulate as my wife playing this game. How will one human react. Research on human tester for such game.
Find bug. Problem."

## How human testers are studied, and how this test copies it
- **Think-aloud**: the player says what she thinks while playing. It spoils immersion, so researchers also use a
  **retrospective** think-aloud: she looks back after the game. Both are used here.
- **Frustration episode**: a moment when the player tried something and the game did not respond as she expected. It
  is counted at every step ("did the game do what I asked?").
- **Persona players calibrated on real logs**: AI players given a real player's own history (MIMIC, arXiv 2510.01635;
  "Beyond Playtesting", arXiv 2512.02358; Agentic H-CI, arXiv 2505.22981). Honest limit from the same papers: such
  players agree with humans on what is hard or slow, much less on taste. Her real logs count first.
- **What players of AI story games report**: incoherence breaks immersion, and refusals and moderation are the
  biggest anger (AI Dungeon studies, arXiv 2304.01860; The Register 2021).

The test, `app/scripts/robot/her.mjs`:
1. A small AI is given her 139 real typed lines (play log, 23 to 27 Nov) as its voice.
2. It plays the live game in a phone-sized Chrome held sideways.
3. At each step it says what she thinks, whether the game did what she asked, her mood, and whether she would put the
   phone down. At the end it looks back over the whole game.
4. The tool measures the rest itself: answer times, notes on screen, covered words, page errors. The server log was
   read for every picture.

Four games were played: Coraline 1.4 (the fog, twice), Coraline 2.2 (dinner) and Sandman 1.2 (the cellar). They came
to 110 steps and 18 pictures asked.

## Her real play (from her logs, 23 to 27 Nov)
- 188 lines typed, median 9 words, with typos and shorthand. Her favourite moves are magic words that change the world,
  undressing adults, and mother play.
- Most played: Coraline 1.4 (33 lines) and 2.2 (21).
- **She stopped 6 times out of 16 right after a picture failed or was refused.** It is the commonest thing just before
  she put the phone down.
- **She saw the fog opening 12 times.** Each time she came back to Coraline (after a break, or from another book), the
  scene replayed from its first line, and her talk with Miss Forcible started over. The save keeps the scene, not her
  place in it (`resumeAt`, Player.tsx:1851).
- Replies took 7 s at the middle. 11 of 188 took over 20 s (one took 186 s).

## Found, checked against the screenshots and the server log (worst first)
1. **"Draw this" mostly fails.**
   - Of 6 real picture requests in the first round, the server log shows **1 drawn**. 4 ended "did not come out right"
     after 38 to 75 s; 1 ran into Vercel's 90 s limit (504).
   - The re-run: 1 drawn of 2.
   - Why, from the log:
     - The picture checkers refuse most drafts: she appears in her own first-person picture, extra people appear
       (Burgess surrounded by robed men), or the named moment is not shown.
     - The gemini-3.1-flash-image service was cut off at its time limit every time it was tried. Each try costs time
       before the next service is reached.
     - The planner gemini-3.6-flash said "temporarily out of supply" (503).
   - Her logs agree: pictures are what she stops on.
2. **Coming back restarts the scene.** She re-watches the opening (12 times in five days) and loses the talk she was
   having.
3. **Some talk replies are slow.** Her own question to Mr Bobo took 29.7 s.
4. **Words under the round buttons.** In the cellar talk, Burgess's top line runs under the eye button. The cause:
   two wait panels ("Ink is finding the paper" and "Burgess is about to speak"), her thought, three offers and the
   text box all show at once. The talk panel (`.talk`, globals.css:127) has no height limit, so it grows up under the
   buttons. Screenshot: audit/robot/her/sandman-1.2-2026-12-021122/13.jpg.
5. **The drawer covers "Your turn" on the live site.** This is already fixed (ae7d1a16) but not live: the deploy is held
   because the narrator's voice has left the gateway.
6. **A tapped act shown as a warning, not as done.** In the re-run she tapped "I climb the first few stone steps" and
   the reply was Miss Spink telling her not to go up; the climb was never shown. In the first run the same tap was
   shown happening ("You go up three slick steps"). Same choice, two outcomes: the "her acts always happen" rule
   slips here.
7. **Her play log was filled with robot games.** 16 robot "phones" were written into it on 29 Nov. Fixed today: the
   robots no longer write to it.

## By design, but she reacts to it
- Mr Bobo (and at times Miss Spink) calls her "Audrey". It is as in the book: his card says he never gets her name
  right in Part One. Both simulated games read it as the game getting her name wrong, even after she corrected him.
  Worth a choice: should her correction stick?
- Long narrated stretches with nothing to do: before the first choice in the fog, the kitchen at dinner, Burgess's
  speech. The simulated her tapped Skip there each time. Her real logs show the same quick tapping through openings.
- Her magic in the Sandman cellar is answered with mockery, not an effect. That fits the story: Dream is powerless in
  the circle. The simulated her still felt ignored.

## Limits of this test
- An AI calibrated on her lines is not her. It is good at finding slowness, failures and covered screens, and weaker
  on what she would find beautiful or funny. Her play log stays the first evidence.
- The first round did not wait properly after a typed line (it took "is thinking" for the reply). That was fixed,
  and the re-run's "not taken up" findings are the ones listed.
- The test caps pictures per game (the owner's allowance). Pictures it held back were left out of the counts.

Run it: `node --env-file=.env.local scripts/robot/her.mjs coraline 1.4 --steps 20 --lines <her lines file>`
(her lines come from `scripts/play-log.mjs`). Each game costs a few cents of gateway plus its pictures.
