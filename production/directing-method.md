# From words to shots: the director's pass

Owner, 2026-10-28: "study how movie directors go from storyline to video scene, and how they get those words into a scene."
This is how directors work, cut down to what this game needs. Every scene gets this pass **before** its shots are
written, and again when its pictures are reviewed.

## How directors think (what the research says)

1. **Read for feeling first, then for shots.** Before any shot list, the director works out the scene's emotional
   content: what it is about, and what each character wants. (PremiumBeat; Proferes, *Film Directing Fundamentals*)
2. **Break the scene into beats.** A beat is where the action turns: momentum shifts and someone adapts or changes.
   A typical scene has about 4–7 beats. (actioncutprint.com, MovieMaker)
3. **Objective and obstacle.** For each beat: who wants what, and what is in the way. That tells you what the picture
   has to show. (scene-analysis worksheets)
4. **Blocking before camera.** Decide where people are and how they move, then put the camera where it serves the
   scene's intention. (MasterClass, Film Matters)
5. **Shot size = importance.** Hitchcock's rule: the size of a thing in the frame should match its importance to the
   story at that moment. Cut close only when the detail matters now. (No Film School)
6. **Shot list → storyboard.** Each shot: what happens, size (wide / medium / close), angle, movement. The storyboard
   is the visual version of that list. (PremiumBeat, Artlist)
7. **Cut for emotion first.** Murch's Rule of Six ranks cuts: emotion, story, rhythm, eye-trace, then screen geometry.
   If you can only keep one, keep the emotion. (StudioBinder)
8. **Know where we last saw them.** Each scene starts from where the characters were last seen, so it cuts together.
   (actioncutprint.com)
9. **A treatment holds the look.** One short document of look and feel keeps every department consistent. (Here:
   the cast record and locked places.)

## The pass, for each scene in this game

1. **One sentence:** what the scene is about, and whose scene it is (whose eyes the camera shares).
2. **Beats:** mark every turn. **One beat = one picture.** A line that holds two actions ("lifts a manhole and lights
   a flare") is two beats, unless one moving clip shows both.
3. **For each beat, ask: what must she see to understand this line?** That thing is the subject of the picture.
4. **Size it:** place or arrival → wide; people and what they do → medium / two-shot; a detail that matters (a key,
   a bead, a hand letting go) → close-up; a feeling → close on the face, or the back of the head if the face would
   risk likeness.
5. **Block it, then place the camera:** who is where, facing which way, then the angle (low for threat, high for
   smallness, eye level by default, POV when we are her).
6. **Still or clip:** a clip only when the motion is the point (a fall, a fight, a door opening). Talking beats stay
   on stills or talking loops.
7. **Link it:** the first picture of a scene says where we are and how we got here; a change of place says why
   (`newPlace`).
8. **Check the cut:** read the lines in order over the pictures. If a picture stays up for more than three lines, or
   a line's moment is not on screen, it fails.

## Where this lives in the tools

- `staging` must name the shot size and angle (audit-shots checks it); `newPlace` explains every change of set.
- `tools/audit_pictures.py` scores every line against its picture (1–5); under 3 is fixed before sign-off.
- The picture audit of 2026-10-28 applied steps 2, 3 and 8 to chapters 0–11 (one picture per 1–3 lines).
