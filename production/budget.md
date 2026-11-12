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
| One voice take (gpt-audio, a spoken line or a paragraph) | ¥0.17 | estimate: October's measurement; no voice model is on the gateway today |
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

At three hours a week: about ¥8 a month of words and pictures, and ¥150 to ¥250 of voices, depending on how much is
voiced unasked.

## 3. The caps, as built

Three layers, none shown to her as a meter:

1. **In the story.** An imagined stretch is 2 or 3 beats, then the authored story calls her back; at most two
   rewrites in a stretch; at most six live pictures in a book for now (the panel asks for the first unasked, the rest
   on her tap). Nothing can ask for a clip.
2. **On the server, by the gateway's own meter** (`app/src/lib/server/budget.ts`). The meter's reading at the start
   of the day and of the month is kept in the Blob store; the difference is what has been spent. When a day's or a
   month's spend reaches its cap, written beats and live pictures stop and the authored story carries on; she sees one
   quiet line ("The house has told enough stories for today."). Conversations are never stopped: they are the game.
   Defaults: **¥20 a day, ¥250 a month**, changed in Vercel with `LIVE_CAP_DAY_CNY` and `LIVE_CAP_MONTH_CNY`.
3. **Below it all, the gateway's own hard limit** on the key (set on the Infistar dashboard, by the owner).

**One honest flaw.** The meter is the key's whole spend, and the same key is used on this computer for making
clips, sheets and checks. A day of production work here counts against her day's cap. The fix is a second key for
the live site only (the owner creates it on the dashboard and sets it in Vercel; I never handle keys). Until then,
the day cap is generous on purpose.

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

The meter counts everything the key has spent, so while the live site shares the production key, the owner's own
picture, clip and sound work counts against her ¥20 a day. The fix is a key of its own for the site; nothing in the
code changes, because the server reads whichever key Vercel holds.

1. On infistar.ai, make a new API key named for the site (for example `library-of-doors-live`).
2. In Vercel, project library-of-doors, Settings, Environment Variables: replace the value of `INFISTAR_API_KEY`
   (Production) with the new key. Never paste it anywhere else.
3. Redeploy (`npm --prefix app run deploy`); the live check at the end proves the new key answers.
4. Keep the old key in `app/.env.local` for production work on this computer.

From then on the caps in section 3 measure her play alone.
