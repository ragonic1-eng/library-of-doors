# Bug register: notes (built 2026-11-27 from CHANGELOG.md)

Source: every CHANGELOG.md log row from 2026-10-21 to 2026-11-27 21:30 that fixes a bug or problem (new features, changelog syncs, content writing, design picks and production review rounds left out). Full data: `audit/bug-register.json`.

## Counts

- **200 bugs** from 163 changelog rows. Where one row fixed several unrelated problems, it was split (the `a/b/c` rows, e.g. 2026-11-15 10:59, "Playthrough section A", gave six entries).
- **Live:** 162 yes, 26 no (tools, or not deployed at the time of the row), 12 held (waiting for the owner or a reply check).
- **By area:** pictures 39, characters-looks 31, replies-freeplay 27, replies-talk 15, voice 15, ui 15, story-text 14, other 9, memory-continuity 8, deploy-ops 6, saves-navigation 6, games 5, budget-limits 5, offline 4, characters-profiles 1.
- **95 of 200 (48%) recurred:** the same symptom had come back from at least one earlier entry. I judged this by symptom and cause. Follow-up rows that only hardened the same fix (B019, B092, B099) are not counted as recurrences.

## Top 5 root-cause families (by entry count)

| # | Family | Entries | Recurrences |
|---|---|---|---|
| 1 | Face likeness drift, or the face pass put on the wrong person | 19 | 12 |
| 2 | AI model left the gateway, hung or timed out (voices silent 6 times) | 15 | 6 |
| 3 | Story turns not shown or explained on screen | 15 | 9 |
| 4 | Context or state not carried to the next step (who is undressed, which room, beat count, which book) | 14 | 6 |
| 5 | Our own prompt rules too strict: the world refuses or deflects her (tied with screen layout, 12) | 12 | 7 |

Next by size: screen layout and overlays (12), look and wardrobe words wrong (11, including Miss Forcible's heritage lost twice), voice selection and audio pipeline (11).

Smaller families that recur at a high rate:
- Thinking models spending the token budget: 5 of 5 recurred, and the same cause sits behind B095.
- Word-pattern rules misfiring on her words: 4 of 6 recurred.
- Writer breaking card rules: 4 of 6 recurred.
- Caps confusing: 3 of 5 recurred.

## Bugs that matter to play with no prevention named in their row

B001, B002, B004, B005, B006, B008, B009, B010, B012, B013, B014, B015, B017, B018, B020, B021, B022, B023, B025, B028, B029, B036, B039, B041, B046, B048, B057, B058, B059, B060, B063, B072, B073, B074, B076, B081, B082, B083, B084, B088, B100, B106, B109, B111, B115, B131, B187.

Later rows added a check for most of these families. These are examples, not a complete list:
- Likeness: audit_likeness and check-story (B068), and the look audit (B139).
- Story gaps: the check-story sense lock (B075).
- Voices: check-live speaks a line, plus check-voices (B087).
- Models leaving the gateway: check-models (B137).
- Library reset: books.test.mjs (B085).

**Still with no named check anywhere in the log:**
- Spoken stage directions (B004).
- Duplicate send (B006).
- Aurie unclothed in a picture (B009). The look audit checks hair, not clothes.
- Layer order and overlapping overlays (B005, B012, B029, B036, B109).
- Reading time (B072).
- Voice lag (B076).
- Connected-but-dead wifi (B081).
- Unvoiced-book preload (B088).
- Unreadable writer output (B100, B131).
- The `temperature` parameter refusal (B057).

Not about play but still unguarded: B195 (the deploy chain did not stop on failing tests).

## Playthrough 2026-11-15 (audit/playthrough-2026-11-15.md): status from the log

- **Fixed:**
  - A1 to A6: B093 to B099 and B096.
  - B8 to B12 and B16: B103, B104.
  - C18: B105, B107.
- **Partly fixed:**
  - A7, silent voices: the gateway's fault; it recurred in B173 and B191.
  - C25, games too easy: B171.
- **No change needed:** B14 and B15.
- **Open** (no fix found in the log): B13 (chapter numbers jump), B17 (reply wait), and C19 to C24 and C26 (pictures that contradict their lines, Unity's years, Neverwhere offers speaking as the queen, Lucienne not knowing Book One, the wrong speaker, the kite's place, the small tracing pad).
