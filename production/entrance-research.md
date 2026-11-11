# The entrance: what the best openings do, what ours did, and what was changed

Written 2026-11-12 for the owner ("improve the entrance of this app. It's not a mystical vibe. It's awkward: what is
this lamp after we click on the story? The flow is wrong. Research to do better.").

## 1. What the research says

Sources read today, with the dated ones first.

- **Keep the way in lean and let it flow into the story.** GameAnalytics' guide to game intros (Feb 2025): a first
  play should skip the menu; *Journey*'s main menu is "lean" and "flows nicely into the game's introduction"; *Limbo*:
  "One button press, and the player is in the game"; splash screens "are but a source of frustration"; a menu should
  "feel alive" (motion in the background, not a static plate).
  https://www.gameanalytics.com/blog/create-immersive-game-intros
- **No instructions up front.** Nielsen Norman Group on mobile onboarding: most apps need no instructional screens;
  if any, only for what is novel. Several onboarding guides: do not make people read screen after screen; ask for
  permissions (sound, full screen) at the moment they are needed, in one gesture, not with a notice.
  https://www.nngroup.com/articles/mobile-app-onboarding/
- **The first minutes seduce, they do not teach.** Raphael Doyen: "Your first 10 minutes are NOT a tutorial, they are
  the most honest conversation you'll ever have with your players"; *Subnautica* opens the hatch onto the ocean,
  *Portal* conveys its essence before any rule.
  https://www.game-changr.com/post/stop-teaching-start-seducing-how-to-make-players-fall-in-love-in-10-minutes
- **The title lands inside the world, after the first moment, not on a plate before it.** *Doom (2016)* shows its
  title as the lift rises after the prologue; *Metal Gear Solid*'s title arrives in the lift; *Cyberpunk 2077* holds
  it to the end of Act 1. A title that arrives on a moving picture reads as film; a title over black reads as a menu.
  https://www.resetera.com/threads/what-are-the-best-title-card-drops-in-gaming.306098/
- **Diegetic interfaces: the menu is an object in the world.** *Firewatch*'s map is a thing in the hand; *Dead
  Space*'s menus are the suit; *TIE Fighter*'s menu is a PDA; *Far Cry 2* pulls out a paper map. The player stays
  in the fiction because nothing on screen belongs to a computer.
  https://www.gamedeveloper.com/design/diegesis-and-designing-for-immersion ,
  https://www.wayline.io/blog/diegetic-interfaces-game-design
- **Journey has almost no words**: controls are shown pictorially, and no text appears "outside of the credits and
  title screen". https://en.wikipedia.org/wiki/Journey_(2012_video_game)
- The owner's own rule from 2026-11-04 says the same: every threshold is an act, never a page of words
  (`feedback-immersive-opening`).

## 2. What ours did (before today)

Walked through on this computer, step by step:

1. A black screen with three lines of text, a boxed button "Touch to open the library", and a hint "Sound on · it
   plays full screen".
2. The tap: four grey cards appear at the bottom, labelled ENTER, BEING BUILT, BEING BUILT, LOCKED. There is no
   library and no door in sight. Music starts.
3. Tap "The Sandman": the other cards vanish and the chosen card fills with a gold radial glow on black. With nothing
   around it, that is the "lamp" the owner saw: a door opening onto a room reads as a door only when the room is there.
4. A second title page: the book's name, "FOR AURIE", the dedication again, "Click to begin", a save-code line, and
   "Sound on. Best with your phone sideways."
5. "Lucienne is gathering the pages": a loading bar.
6. The story.

Four screens and three taps before any story; the title and the dedication twice; instructions on two of the
screens; construction signs ("Being built", "Locked") in a mystical library; and the one picture of the library
that exists (the Sandman's reading room with the Doors wall, `library-hub.jpg`) never shown at the entrance.

## 3. What was built

One continuous entrance, in the library, with one tap to light it and one to go through a door:

1. **The library, dark.** The reading room as it is filmed in the Sandman, under near-black, dust in the air, the
   lantern on the table breathing faintly. The title fades in after a moment, small, over the picture. No button,
   no hint: the whole screen is the touch.
2. **The touch lights the lantern.** The room comes up out of the dark from the lantern outward (a match strike, the
   flame taking, the glass warming); the theme rises; full screen and landscape come with the same gesture, as
   before. The dedication is said once, over the lit room, and fades; it is not said again.
3. **The doors are the doors in the picture.** A small light sits on each with its name beside it. The open door
   (the Sandman's, at the right, light spilling from it) is lit; under it, her saved place by chapter, so the door
   itself is "Continue". The shut doors (Neverwhere, Coraline, The Alchemist, carved on the wall) are dim; a touch
   gives a soft knock and "Not yet." No construction signs.
4. **Through the door.** The creak, the theme falls away, and the camera goes through: the picture grows from where
   the door is and brightens into its light, then the book opens on its first frame with its title over it while the
   pages come in (at least 2.6 s, so the title lands even when the pages are already on the phone). No second title
   page, no second tap: the touch that lit the lantern is the same gesture the browser needs for sound, so the book
   begins by itself.
5. **The book's own gate stays for a direct visit** (a bookmark, a saved link, offline play where the page must load
   whole): the first frame, the title, Continue or "Touch the glass to begin", and the restart and save-code lines.
   The second dedication, "for Aurie" and the "Sound on, phone sideways" hint are gone from it; the rotate prompt
   already covers the sideways part.

Files: `app/src/components/Library.tsx` (new), `app/src/app/page.tsx`, `app/src/components/TitleControls.tsx`,
`app/src/components/Player.tsx`, `app/src/lib/uiSound.ts` (the lantern), `app/src/app/globals.css`;
`app/src/components/Door.tsx` removed.

## 4. Open

- The library picture is the Sandman's reading room before the Doors wall has its names carved: it shows
  NEVERWHERE, CORALINE and THE ALCHEMIST, and the open door is the Sandman's. When a book opens, its door in the
  picture should open too (a second version of the plate with that door ajar and light spilling).
- A short clip of the lantern lighting (the flame rising, dust turning in it) would replace the mask animation and
  make the first touch a filmed moment. About ¥4.
- Neverwhere is playable but its door is still shut on the wall ("Not yet."), as it was before today; the owner
  decides when it opens.
