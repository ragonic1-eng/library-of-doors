# What play costs, and the caps

Written 2026-11-12 for the owner ("the budget of the app, how many images or even video a user is likely to generate,
how much it will cost, can we set a reasonable cap?"). Every figure marked *measured* was read off the gateway's own
meter (`/v1/dashboard/billing/usage`) before and after three of each action, through the game running on this
computer. Figures marked *estimate* are from earlier measurements or from the price list, and say so.

## 1. What one action costs

| Action | Cost | How known |
|---|---|---|
| A written beat of an imagined stretch (gpt-5.4, both calls) | ¥0.023 | measured |
| A talk reply, Coraline rules (Claude Haiku, the longer prompt) | ¥0.0027 | measured |
| A talk reply, Sandman or Neverwhere (Claude Haiku) | ¥0.0016 | measured |
| A live picture (gemini-3.1-flash-lite-image, room attached) | ¥0.0086 | measured |
| The style gate on one picture (gemini-3-flash, two images) | ¥0.0007 | measured |
| A picture refused by the gate and made again on the bigger model | up to ¥0.03 | measured, one case |
| One live voice piece (gemini-3.1-flash-tts-preview, the main live voice since 2026-11-18; a piece is a sentence or two, about 13 words and 7 s of speech) | ¥0.011: about ¥0.0009 a word, ¥0.0017 a second | measured 2026-11-20, six pieces in the other mother's sheet voice, meter read before and 15 and 30 s after |
| A spoken paragraph or a talk reply (25 to 30 words, cut into two or three pieces voiced at once) | about ¥0.025 | from the line above |
| One voice take on the old voice (gpt-audio, no longer on the gateway) | ¥0.17 | October's measurement, kept for comparison |
| A filmed clip, made in production, not during play (Wan 2.7, 1080p) | ¥0.6 a second: a 6 s clip about ¥4 with its keyframe | estimate from the clip tool's rate |

**Video is never made while she plays.** A live clip would take about three minutes and cost about ¥4; the plan
keeps film for production, made once and reused. Nothing in the game can ask for one.

## 2. What an hour of play costs

One chapter of Coraline Part One, about an hour: five imagined stretches of three beats plus one rewrite each, eight
talks of four replies, and six pictures.

| | Per hour | Share |
|---|---|---|
| Written beats (20) | ¥0.46 | |
| Talk replies (32) | ¥0.09 | |
| Pictures (6, with one remake) | ¥0.08 | |
| **Words and pictures together** | **about ¥0.65** | **5%** |
| Voices, if every paragraph of every beat and every reply is spoken (80 + 32 takes) | ¥19 | 95% |
| Voices, if only the spoken paragraphs are voiced unasked and the narrator's on tap (40 + 32 takes) | ¥12 | |

So the voices are the budget, not the AI writing or the pictures. The Sandman and Neverwhere cost the same per hour
as before: about ¥0.05 of words and ¥5 to ¥6 of voices.

**Since the voice moved to Gemini (measured 2026-11-20).** The same hour's 40 spoken paragraphs and 32 talk replies
cost about ¥1.8 of voices (72 at about ¥0.025), not ¥12: up to about ¥3.5 if every take had to be made twice. The
narrator's paragraphs, on tap, add about ¥0.03 each. Words, pictures and voices together now come to roughly ¥2.5 to
¥4 an hour (estimate from the measured prices), so three hours a week is about ¥30 to ¥50 a month.

At three hours a week: about ¥8 a month of words and pictures, and ¥150 to ¥250 of voices, depending on how much is
voiced unasked.

## 3. The caps, as built

Three layers, none shown to her as a meter:

1. **In the story.** An imagined stretch is 2 or 3 beats, then the authored story calls her back; at most two
   rewrites in a stretch; at most six live pictures in a book for now (the panel asks for the first unasked, the rest
   on her tap). Nothing can ask for a clip.
2. **On the server, by its own ledger** (`app/src/lib/server/budget.ts`, since 2026-11-15). Every beat and picture
   the game makes adds its counted price (a beat ¥0.08, a picture ¥0.02, both with room to spare) to a small ledger in
   the Blob store, and nothing else does. When a day's or a month's count reaches its cap, written beats and live
   pictures stop and the authored story carries on; she sees one quiet line ("The house has told enough stories for
   today."). Conversations are never stopped: they are the game. Defaults: **¥20 a day, ¥250 a month**, changed in
   Vercel with `LIVE_CAP_DAY_CNY` and `LIVE_CAP_MONTH_CNY`. Voices are not counted in it.
3. **Below it all, the gateway's own hard limit** on the key (set on the Infistar dashboard, by the owner).

**What a shared key still risks** (corrected 2026-11-20). Until 2026-11-15 the cap read the key's whole meter, so a
day of production work here switched her free play off; the ledger fixed that. But the key itself is still shared:
its hard limit (layer 3) and its balance are spent by the clips, sheets and checks made on this computer as well as by
her play, so a heavy production day can still empty it and silence her game, and a key that every tool here reads is
the one most likely to leak. Hence the second key (section 5).

## 4. Keeping what she makes in the game's style

What is built:

- **Pictures are made in the game's own look**: the Style Bible's realism block, and the scene's own picture attached
  as the reference, so a made-up moment is in the same room with the same light (`app/src/app/api/picture/route.ts`).
- **People are described from their card** until each has an approved sheet; once approved, the sheet is attached to
  every live picture, which is the only thing that holds a face. Two sheets await approval (the other mother, the
  other father).
- **A style gate on every live picture** (same file): a vision model sees the new picture beside the room and answers
  seven fixed questions (photographic; same room; same light; real people, the buttons allowed; her face hidden; no
  lettering; no stray limbs). A picture that fails is made again once on the bigger model; if that fails too, no
  picture is shown. Tried on the day's pictures before it was built: it refused the ink drawings and the doll-faced
  one, passed the one that matched. Through the game today it refused three of four tries on the other mother's face,
  which is the sheet problem; the one that passed is right in every detail. Until her sheet is approved, expect
  roughly one picture in two to be shown and a wait of up to 56 s on a slow gateway day.
- **The words** are held to the book's register by the rules in the prompts and by `check-replies.mjs`, which plays
  45 test turns against the live prompts and fails the build when a reply breaks tone, character or form.

Not built, and worth considering next:

- **A live tone gate on each written beat**, like the picture gate (one small call per beat, about ¥0.002): refuse a
  beat that slips into modern slang or out of character and ask for it again. The build-time check already catches
  this on fixed turns; a live gate would catch it on hers.
- **Voice the narrator's paragraphs only on tap**, which is the single biggest saving (section 2).

## 5. A second key for the live site (owner, 2026-11-12: "yes")

While the live site shares the production key, the owner's own picture, clip and sound work spends the same key's
limit and balance as her play (section 3). The fix is a key of its own for the site; nothing in the code changes,
because the server reads whichever key Vercel holds. The owner agreed again on 2026-11-20 (the research's
recommendations): it should be in place before open play goes live.

1. On infistar.ai, make a new API key named for the site (for example `library-of-doors-live`).
2. In Vercel, project library-of-doors, Settings, Environment Variables: replace the value of `INFISTAR_API_KEY`
   (Production) with the new key. Never paste it anywhere else.
3. Redeploy (`npm --prefix app run deploy`); the live check at the end proves the new key answers.
4. Keep the old key in `app/.env.local` for production work on this computer.

From then on the key's limit and balance are hers alone. On the dashboard, give the new key a hard limit a little
above the month cap (for example ¥300 a month), so the gateway itself stops a runaway.
