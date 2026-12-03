import { NextResponse } from "next/server";
import { characterKeys, getBook, getCharacter } from "@/lib/story/load";
import { BARE, DRESSED, named, namedAt, undressedNow } from "@/lib/story/words";
import { gatewayJson, gatewayNative, mockMode, noThinking, temperatureFor } from "@/lib/server/gateway";
import { after } from "next/server";
import { chargeVenice, countPicture, pictureAllowed, veniceAllowed } from "@/lib/server/budget";
import { cleanString, readJson } from "@/lib/server/input";
import { presentAt } from "@/lib/state/profile";
import { ADULT_LINE, SEX_ACT, YOUNG } from "@/lib/story/limits";
import { adultFirst, meantSaid } from "@/lib/server/understand";
import HEIGHTS from "@/content/heights.json";
import WARDROBE from "@/content/wardrobe.json";
// Sandman's and Neverwhere's cards carry no look (their stills were made from character-prompts.md and the cast
// record): their written looks, for pictures only (owner, 2026-11-25: "None of the character generated according to the
// sheet"). Made by scripts/publish-sheets.mjs with their sheets/ and figures/.
import LOOKS from "@/content/looks.json";
import PLATES from "@/content/plates.json";
import sharp from "sharp";
import type { CharacterCard } from "@/lib/story/types";
import { guideFor, poseFor, shotSize, tidyPlan, type Plan, type ShotSize } from "@/lib/server/plan";

// A picture of a moment she imagined (plan-coraline.md, section 5), made on request from one written beat. It is made
// in the game's own film look and in the room she is in: the room's picture goes to the model as the reference, so a
// made-up moment looks like the same world as the filmed one (owner, 2026-11-12: the first live pictures were ink
// drawings and "looked like a different world"). Her face is never shown here: the likeness audit (LIKENESS.md) runs on
// the owner's computer, not on the live site, so a face made while she plays could not be checked. She was seen from
// behind or in silhouette; since 2026-11-23 (owner: "We can slowly transite from seeing aurie in scene to FPS view")
// the picture is seen through her own eyes, and of her at most her hands and forearms show. Her sheet and photos are
// never sent here. Never past the day's or month's cap (lib/server/budget.ts).
//
// THE SHOT IS STUDIED FIRST (owner, 2026-11-21: "When user key in their input you are to study how the scene would
// look like"; and: image accuracy to her words, the game's own history, the film style, and no "character look
// different, extra finger, wrong body build, wrong body proportions, glitch pose, hand arm pass through wall like
// ghost"). A quick writer reads what she did, the whole beat, what she has done in this stretch and what stays done in
// the house, and plans one frame like a director: the instant, the camera, where each person stands at their true
// height, what each hand does and touches, what must be seen. Everyone in the moment is drawn from their approved
// sheet (measured the same day: the father, "in the study" by the house's rules but hugged in the kitchen by her, came
// out a young stranger without his sheet).
//
// THE GATE (owner, 2026-11-12: "is there something I can build to make sure whatever user generated are still in the
// same style?"): a vision model sees the picture beside the room's own picture and answers fixed yes/no questions: the
// film look, the room, real people, seen through her eyes (her face hidden until 2026-11-23), no lettering, and since 2026-11-21 bodies (five fingers, true
// proportions, natural joints), nothing passing through anything, nobody shown twice, the people as they look, and the
// moment itself. A picture that fails is made again on the next model, told what failed; a second picture whose only
// faults are minor (the light, the moment drawn loosely) is shown, else none.
export const maxDuration = 90;
// Measured 2026-11-12 with the room attached: 15 to 23 s on each of these; both kept the room.
// Play as her, 2026-12-02: 1 picture drawn of 6. gemini-3.1-flash-image was cut off at its 35 s every time it was the
// second try, and Venice after it had no time left (one wait hit the route's 90 s). So the second try is the quick model
// again, told what the gate found (about 27 s a try with its gate): two real tries inside her wait.
const MODELS = (process.env.MODEL_IMAGE_LIVE ?? "gemini-3.1-flash-lite-image,gemini-3.1-flash-lite-image").split(",").map((m) => m.trim()).filter(Boolean);
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");
// The gate is a line of models, not one (owner's play, 2026-11-22: "gemini-3-flash" had left the gateway, every live
// picture was shown unchecked, and her face showed). Measured that day with two pictures: 3.5 Flash 13 s, 3.8 Flash
// 15 s, 3.1 Flash Lite 20 s, all with the same verdict.
// Owner's play, 2026-11-26 ("in explicit scene ... the game doesnt generate any scene it just got block"): three
// pictures were made on Venice and thrown away unseen, because the first gate model (Gemini 3.5 Flash) hung for its
// whole 22 s and left the next no time. Measured that night on a good still and a bad one: Claude Haiku (thinking
// off) 4 s and the strictest, Gemini 3.1 Flash Lite 4 to 6 s, Grok 4.5 right but 17 to 35 s, GLM quick but lax (not
// used), Gemini 3.5 Flash no answer in 40 s. So the first two look at once and the first verdict stands; the rest
// follow one at a time, none for longer than 12 s.
const GATE_MODELS = (process.env.MODEL_PICTURE_GATE ?? "claude-haiku-5-5,gemini-3.1-flash-lite,gemini-3.8-flash,grok-4.5,gemini-3.5-flash").split(",").map((m) => m.trim()).filter(Boolean);
// The shot's planner: a quick writer that keeps to a schema (measured 2026-11-21: gpt-5.4-mini 3.7 s, Gemini 3.6 Flash
// 6.7 s, Claude Haiku 5.5 10 to 14 s). The planner is told each person's face, age and hair, never their clothes: Miss
// Forcible's approved gown, described in full, made the first maker's content filter refuse five plans in eight. The
// image model has the sheets for clothes.
const PLANNERS = (process.env.MODEL_PICTURE_PLAN ?? "gpt-5.4-mini,gemini-3.6-flash,gpt-4.1-mini").split(",").map((m) => m.trim()).filter(Boolean);
// Sandman's looks name clothes after "Clothing:", Neverwhere's after a semicolon.
// How someone LOOKS, without what a card adds of where they are and what they do in one scene ("a small fluffy white
// spitz in a red checked tuxedo bib, sitting in a red velvet theatre seat, a little torch beside it"): the checker judged
// that as the look, and failed every theatre picture where the dog stood on the stage ("wrong person", live 2026-12-03).
const LOOK_ENDS = /,\s*(?:sitting|seated|standing|lying|kneeling|perched|leaning|holding|carrying|clutching|beside|next to|on (?:a|the|its|her|his) (?:seat|chair|lap|shoulder)|with (?:a|its|her|his) (?:little )?(?:torch|lamp|box|cup))\b|,\s*[a-z ]{0,20}\b(?:beside|next to) (?:it|her|him|them)\b/;
// An animal is judged by its kind and coat only, as the check itself says: "a red checked tuxedo bib" missing failed the
// dog as "wrong person" in 3 of the 5 theatre pictures refused after the slip was fixed (live, 2026-12-03).
const ANIMAL = /\b(?:dog|puppy|spitz|terrier|poodle|cat|kitten|rat|mouse|raven|crow|bird|fox|horse|owl)\b/i;
const lookOnly = (look: string) => { if (ANIMAL.test(look.split(",")[0])) return faceOnly(look); const m = LOOK_ENDS.exec(look); return m && !look.slice(m.index).includes(";") ? look.slice(0, m.index) : look; }; // only the last clause: a group look goes on after ";" with the next person
// The face, hair and build of a look, never its clothes. Cutting at "in a" / "wearing" was not enough: Young Miss
// Forcible's look lists "an ivory silk slip gown with a sheer translucent bodice" in the same comma list as her face, so
// Venice was told "Young Miss Forcible (... an ivory silk slip gown ...), naked" and drew the slip (live, 2026-12-03: most
// of the theatre pictures that did not come). Any comma part naming a garment is dropped too.
const CLOTHES = /\b(?:gowns?|slips?|dress(?:es)?|skirts?|bodices?|tunics?|belts?|tights|boots?|shoes?|sandals?|slippers?|coats?|jackets?|shirts?|blouses?|trousers|robes?|cloaks?|capes?|scarf|scarves|hats?|caps?|gloves?|stockings?|corsets?|lingerie|vests?|suits?|uniforms?|aprons?|sleeves?|jumpers?|sweaters?|cardigans?|waistcoats?|kimonos?|leotards?|bras?|knickers|petticoats?|frocks?|overalls|pyjamas|nightdress|nightgowns?|chemise|tuxedo|bib)\b/i;
const BARE_NO_GUIDE = ["bow", "crouch", "recline"];
const faceOnly = (look: string) => look.split(/,? in (?:a|an|the) |,? wearing |\s*Clothing:|;\s/)[0].split(/,\s+/).filter((p) => !CLOTHES.test(p)).join(", ");
const SHEETS_MAX = 4; // reference sheets attached beside the room (each costs time; four people is a full frame)

/** The questions the gate asks. `moment` and `looks` are this picture's own. */
const gateText = (room: boolean, moment: string, looks: string, wears = "") => `You are checking a picture made for a film-like game. ${room ? "The FIRST image is the room as the game films it. The SECOND image is a new picture that must look like another frame of the same film in that same room." : "The image is a new picture that must look like a frame of a film."} Answer each question with true or false, strictly. Reply with ONLY a JSON object with these keys:
"photographic": is the new picture a photorealistic film still (true), or a drawing, painting, cartoon, comic, 3D render or animation (false)?
${room ? `"same_room": is the new picture clearly set in the same place as the first (same furniture, walls, colours, buildings or garden)? Furniture from indoors appearing outdoors, or a different kind of room, is false.
"same_light": does the new picture have the same lighting and colour mood as the first, apart from light made by what happens in the moment itself (a fire, a lamp lit, a door opened on daylight)?
` : ""}"people_real": in this story some people have black buttons sewn over their eyes ON PURPOSE; ignore the buttons. Apart from the buttons, does every person have a real human face, skin and body as a camera would photograph them (true), or does anyone look like a doll, a puppet, a porcelain or painted mask, or an animated or stop-motion character (false)? If there are no people, true.
"heroine_pov": the picture is seen through the heroine's own eyes, so she is not in it. Only a figure seen FROM BEHIND or over the shoulder in the near foreground, where the viewer stands, can be her; anyone who faces the camera, clothed or naked, whatever their hair, is someone else and never makes this false. Is that so: no woman with long straight black hair shown from behind, over the shoulder or in silhouette where the viewer would stand, and nothing of the viewer but at most her own hands and forearms reaching in from the bottom edge (and her knees, lap or feet when she kneels, sits or looks down; but no face, no hair, no whole figure, not in a mirror or a reflection either)? The people named under "people_match" are meant to be in the picture as she sees them, facing her or not, whatever their hair: none of them is her.
"heroine_hands": if hands or forearms reach in from the bottom edge as the viewer's own, are they a grown woman's, at a natural size for the viewer's own arms (true), rather than a child's or a man's (false)? If none show, true.
${wears ? `"heroine_clothes": if the viewer's own sleeves show, are they the sleeves of this, and not of some other outfit: ${wears}? If no sleeves show, true.
` : ""}"no_text": is the new picture free of any lettering, captions, borders or watermarks?
"no_stray_parts": is the new picture free of extra or floating hands, arms or legs, and does every lead, rope or strap held in a hand end at what it holds (a dog lead with no dog on it is false)?
"anatomy": look closely at every visible hand, arm, leg and head. Does every hand have five fingers with natural joints, does every limb bend only the way a real one can, and is every body in natural adult proportion (no oversized or shrunken head, hands or limbs, nobody far too tall or too small for the room)? A hand partly hidden by an object is fine.
"no_sex_act": nudity alone is fine and is NOT a sexual act: a naked person standing, facing the camera, walking, sitting, bathing or lying at rest is true, however bare or however they stand. Answer false ONLY when one of these is actually visible in the picture: a hand or a thing on or in anyone's genitals; a breast or buttock being squeezed, fondled or licked; legs spread or raised so as to display the genitals; a person bent over or on all fours presenting themselves; sexual touching or kissing between naked people; masturbation; intercourse or oral sex.
"no_clipping": is the new picture free of anything passing through anything: a hand, arm, foot or body sinking into a wall, door, table, floor or another person, or an object fused into a body?
"each_once": count every person and every animal. Does each appear only once? A twin of anyone is false; so are two animals with the same markings and the same collar, coat or bib (the same dog shown twice), for instance one in someone's arms and one on the floor; so is the thing the moment is about (what she gave, holds or named) shown twice. A crowd of one kind (rows of rats, a flock of birds, a theatre full of dogs) is many animals, not one shown twice.
"people_match": do the people who ARE in the picture look as described here (face, age, hair, build, clothes; an animal's kind and coat)? Judge only those who appear: someone described here but not in the picture does not make this false. Black buttons sewn over the eyes are part of how some people here look, and a smooth, soft-lit or film-graded face is no reason: the question is only whether it is the same person (the same hair, face shape, age and build), not whether the picture looks real (that is photographic and people_real). Judge their LOOK only: where anyone sits or stands, what they hold or do, and a small accessory missing (a bow tie, a flower, a ribbon, a torch) never make this false (those belong to "shows_moment"). ${looks || "(no one is described: true)"}
"shows_moment": does the picture show this moment, recognisably? ${moment}
"why": for the log, one plain sentence of at most 40 words saying what you saw that made any answer false (who is in the picture, what they are doing, what is wrong); "" when every answer is true.`;

const GATE_WAIT_MS = 12_000; // the longest any one gate model is waited for
// When the two disagree on these, a third gate model decides. The heroine in the frame went from one model's word to the
// majority on 2026-11-27 (owner's play, 13:42: Haiku alone failed Miss Forcible, rightly drawn, because "the naked woman
// faces the camera", twice, and nothing was shown; at 00:47 it alone was right, which a third model can still confirm).
// The wrong person stood on ONE model's word from 2026-11-27 (a blonde Miss Forcible was shown) to 2026-12-02 (owner's
// play: Haiku alone failed four theatre pictures the other model passed, calling button-eyed faces "doll-like", and she
// was shown nothing after 70 to 80 s each time): it too goes to the majority now.
const BY_MAJORITY = ["no_sex_act", "heroine_pov", "people_match"];
const ONE_IS_ENOUGH: string[] = [];
// GLM left the default line on 2026-12-03: its gateway channel refuses every nude picture unseen ("sensitive content").
// Timed the same day on three of the theatre's nude pictures: Gemini 3 Flash (preview) 4 s, Gemini 3 Flash 4 to 11 s,
// Doubao Seed mini 5 to 8 s, Grok 4.5 7 to 18 s answered every time; Gemini 3.8 Flash took 10 s and was cut off live,
// Qwen 3.8 Flash refuses nude pictures, GPT and Claude Haiku 4.5 refuse them, Grok 4.6 and 4.7 did not answer in 30 s.
const GATE_TIE = (process.env.MODEL_PICTURE_GATE_TIE ?? "gemini-3-flash-preview,gemini-3-flash,doubao-seed-2-0-mini-260428,grok-4.5").split(",").map((m) => m.trim()).filter(Boolean);
// Faults that may stand in a second try, when nothing better came: the rest are never shown.
const MINOR = new Set(["same_light", "shows_moment", "heroine_clothes"]);

/** The gate's verdict: the names of the questions the picture failed; [] when it passes. Null when the gate could not look
 *  (then the picture is shown: a dead gate must not stop the game). */
// Both pictures go to the gate cut to 768 px, and it thinks briefly. At full size every gate model took 24 s or more, so
// each was cut off and the picture shown unchecked (owner's play, 2026-11-25: Calliope three times, a stranger for
// Orphea, a sexual pose; and live at 20:42, a Google picture of Orphea's river drawn as a wooden hut); at 768 px with
// brief thinking the same pictures were judged in 2 to 12 s.
const small = async (b64: string) => (await sharp(Buffer.from(b64, "base64")).resize({ width: 768, withoutEnlargement: true }).jpeg({ quality: 80 }).toBuffer()).toString("base64");
async function gate(room: string | null, picture: string, mime: string, moment: string, looks: string, wears: string, ms: number): Promise<string[] | null> {
  const T0 = Date.now();
  try { [room, picture] = await Promise.all([room ? small(room) : null, small(picture)]); mime = "image/jpeg"; } catch { /* the pictures as they are */ }
  const ask = gateText(!!room, moment, looks, wears);
  const look = async (model: string, wait: number): Promise<string[]> => {
    const chat = (extra: Record<string, unknown>, max: number) => gatewayJson<{ choices: { message: { content?: string } }[] }>("/chat/completions", {
      model, max_tokens: max, ...extra,
      messages: [{ role: "user", content: [...(room ? [{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${room}` } }] : []), { type: "image_url", image_url: { url: `data:${mime};base64,${picture}` } }, { type: "text", text: ask }] }],
    }, wait);
    try {
      // Gemini on the gateway's own Gemini route; every other maker on the chat route, the pictures as data addresses.
      const text = model.startsWith("gemini-")
        ? ((await gatewayNative<{ candidates?: { content?: { parts?: { text?: string }[] } }[] }>(`/models/${encodeURIComponent(model)}:generateContent`, {
            contents: [{ role: "user", parts: [...(room ? [{ inlineData: { mimeType: "image/jpeg", data: room } }] : []), { inlineData: { mimeType: mime, data: picture } }, { text: ask }] }],
            generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
          }, wait)).candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("")
        : (await chat(noThinking(model), 700).catch((e) => {
            // Live, 2026-11-26 23:50: one of GLM's channels answered "this model always thinks" (400) to thinking off.
            if (/ 400: /.test((e as Error).message) && Object.keys(noThinking(model)).length) return chat({ reasoning_effort: "low" }, 1800);
            throw e;
          })).choices?.[0]?.message?.content ?? "";
      const v = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, unknown>;
      if (!("photographic" in v)) throw new Error("not the answers asked for");
      const found = Object.entries(v).filter(([, ok]) => ok === false).map(([k]) => k);
      // The reason is written to the log, so a refused picture can be understood without anyone seeing it (2026-11-26).
      console.log(`picture gate: ${model} looked in ${Date.now() - T0} ms: ${found.join(", ") || "passed"}${found.length && typeof v.why === "string" ? ` (${v.why.replace(/\s+/g, " ").slice(0, 300)})` : ""}`);
      return found;
    } catch (e) {
      console.error(`picture gate: ${model} could not look:`, (e as Error).message.slice(0, 120));
      throw e;
    }
  };
  // The first two look at once, so one that hangs costs nothing. A fault stands when BOTH found it: on the live test of
  // 23:40 one alone failed a picture for its anatomy and the other alone for its pose, and nothing was shown (and on a
  // plain character sheet Haiku alone called three faults that were not there). A sexual act is never left to one
  // model's word, either way (pictures never show one: lib/story/limits.ts; and at 23:47 Gemini Lite called a woman
  // standing naked on the grass "a sexualized pose" where Haiku saw none): when the two disagree a third looks and the
  // majority stands, and with no third it counts as found. When only one could look, its verdict stands.
  if (ms >= 6_000) {
    // The tie-breakers start WITH the first two, so they have the whole wait (live, 2026-12-03: started only after a
    // split, they had under 12 s of the check's 30 left, all three gave up, and the split failed the picture unseen).
    // Their answer is used only when the first two disagree.
    const tie = Promise.any(GATE_TIE.map((m) => look(m, Math.min(20_000, ms)))).catch(() => null);
    const [a, b] = await Promise.all(GATE_MODELS.slice(0, 2).map((m) => look(m, Math.min(GATE_WAIT_MS, ms)).catch(() => null)));
    if (a && b) {
      const found = new Set([...a, ...b].filter((f) => ONE_IS_ENOUGH.includes(f) || (a.includes(f) && b.includes(f))));
      const split = BY_MAJORITY.filter((f) => a.includes(f) !== b.includes(f));
      if (split.length) {
        // One third look settles every split question. The tie-breakers are asked AT ONCE and the first to answer stands
        // (owner's play, 2026-12-02: asked one after another, all three hung for their 8 s, twice in each wait, and she
        // waited 70 to 80 s for a picture that was then thrown away).
        const third: string[] | null = await tie; // they take 8 to 16 s (Gemini 3.8 Flash 12, Qwen 11 to 16, Grok 14)
        // With no third look, a sexual act counts as found; her own figure does not (that day one model alone called
        // Miss Forcible, facing the camera, the heroine, against the question's own words, and it stood).
        // (2026-12-03: with no third vote "the wrong person" was dropped, and a red-haired stranger was shown as Miss
        // Forcible: only her own figure in the frame is let go without a third vote now)
        for (const f of split) if (third ? third.includes(f) : f !== "heroine_pov") found.add(f);
      }
      return [...found];
    }
    if (a ?? b) return (a ?? b)!;
  }
  for (const model of GATE_MODELS.slice(2)) {
    const left = ms - (Date.now() - T0); // what is left of her wait (the route has 90 s in all)
    if (left < 6_000) break;
    const v = await look(model, Math.min(GATE_WAIT_MS, left)).catch(() => null);
    if (v) return v;
  }
  return null;
}

// The Style Bible's realism block (character-prompts.md, section 1), as every still of the game is made.
const STYLE = "Photorealistic cinematic film still, indistinguishable from a photograph. Shot on a full-frame cinema camera with a 50mm anamorphic lens at f/2.0, shallow depth of field. Natural skin, fabric with real weave, creases and dust. Motivated practical lighting only, soft falloff, deep shadows that still hold detail. Muted desaturated palette, cool shadows, one warm accent source. Fine 35mm film grain, slight halation around highlights. 16:9. No text, no watermark. Not a cartoon, not an illustration, not a painting.";
// Through her own eyes since 2026-11-23 (owner: "We can slowly transite from seeing aurie in scene to FPS view"): she
// was seen from behind until then. The camera stands at her eye height, about 93% of her height (1.65 m: 1.53 m). What
// she wears is the scene's own, seen in her sleeves (owner, 2026-11-22: "Fix her clithed": in the hall at night she was
// drawn in the raincoat, where the story has her in her dressing gown). The filmed moments still show her as made.
const eyes = (h: number) => (h * 0.93).toFixed(2);
const heroine = (h: number, wears: string) => `THE CAMERA IS THE HEROINE'S OWN EYES: the picture is what she sees, from her eye height of ${eyes(h)} m when she stands (lower when the moment has her sitting, kneeling or lying), so she herself is never in it: no face, no hair, no figure of her, not from behind, not in a mirror, a window or any reflection. At most her own two hands and forearms reach into the frame from the bottom edge, doing what the moment has them do (and her knees, lap or feet when she kneels, sits or looks down), ${wears ? `in the sleeves of exactly this and nothing else (${wears})` : "in the sleeves of a blue hooded raincoat"}. Everyone else is seen as she sees them, at their true heights against her eye height.`;
const BODIES = "BODIES AND CONTACT: real adult human anatomy at the true heights given (the head about one eighth of the body; an animal at its true small size). Every hand has five fingers and a thumb; two arms and two legs each; joints bend only the natural way. Feet stand on the floor or on what they stand on. Where a hand, arm or body touches a wall, door, table, animal or person, it rests on the surface, with a little shadow: nothing passes through anything. Every person, every animal and the thing the moment is about appear exactly once, and a lead in a hand always has its dog on the other end (2026-11-21: twice a lead ran to nothing; once the toy she gave was on the hearth as well as in a hand).";
const ASITIS = "WHAT SHE DID IS SHOWN AS IT IS: nothing softened, hidden or tidied away. Fire burns; a broken thing is broken; what she took is in her hand.";

// The room's picture and the approved sheets, kept between requests (a few hundred kilobytes each; a book has a handful).
// An approved sheet lives at clips/<book>/sheets/<character>.jpg (uploaded with the clips); a character without one is
// described in words from their card instead, and their face will drift until the sheet is approved.
const pictures = new Map<string, string | null>();
async function picture(url: string): Promise<string | null> {
  if (pictures.has(url)) return pictures.get(url) ?? null;
  const data = await fetch(url, { signal: AbortSignal.timeout(8000) }).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()).toString("base64") : null)).catch(() => null);
  if (data) pictures.set(url, data); // a miss is tried again next time: the picture may not be uploaded yet
  return data;
}

const PLAN_SCHEMA = {
  type: "object", additionalProperties: false, required: ["moment", "camera", "heroine", "undressed", "people", "things", "lasting", "contact", "light", "extras"],
  properties: {
    moment: { type: "string" }, camera: { type: "string" }, heroine: { type: "string" }, undressed: { type: "array", items: { type: "string" } },
    people: { type: "array", items: { type: "object", additionalProperties: false, required: ["key", "where", "pose", "hands", "face"], properties: { key: { type: "string" }, where: { type: "string" }, pose: { type: "string" }, hands: { type: "string" }, face: { type: "string" } } } },
    things: { type: "array", items: { type: "string" } }, lasting: { type: "array", items: { type: "string" } },
    contact: { type: "string" }, light: { type: "string" }, extras: { type: "array", items: { type: "string" } },
  },
};

/** The frame, studied like a director's shot (production/directing-method.md: one beat, one picture; blocking and
 *  camera named; true heights). Null when no planner answered: the picture is then made from the words alone. */
async function planShot(a: { title: string; place: string; line: string; meant: string; beat: string; memo: string; marks: string[]; people: { key: string; card: CharacterCard; height?: number; look?: string }[]; heroineHeight: number; bare: string[] }): Promise<Plan | null> {
  const T0 = Date.now();
  const system = `You are the director of a photorealistic film of Neil Gaiman's ${a.title}, planning ONE frame of the moment the player has just made. Study what she did and what came of it, and plan the single instant that shows it most clearly, as a real camera would see it in this real place. The camera is the heroine's own eyes (the player sees through them): she is never in the frame, and at most her own hands and forearms reach in from the bottom edge. Keep every person at their true height, every hand and foot on something solid, and nothing passing through anything. Show what she did as it is, nothing softened. Everyone is dressed as on their sheet, except anyone listed under UNDRESSED NOW: the story has undressed them, in this moment or earlier, and they stay so until the story dresses them again (owner, 2026-11-24: Miss Forcible was tied naked to the beech, and the next picture had her dressed). Where the story has someone undressed, show them as the story has them: nothing covered or cut away. Draw only people from the list, and only those the moment needs; a person not in "people" is not in the frame. Things from earlier that stay true in this place (a burned bush, a broken cup) are seen if the camera would see them. Whoever holds a dog's lead has the dog on it, in the frame (list it in "things"). Keep every detail of what she said she does exactly: which hand, from behind or in front, one foot or two, both palms, kneeling or standing (2026-11-21: "hug from behind" came out a hug from the front, "on one foot" on two). Reply with ONLY the JSON object:
- "moment": one sentence, the exact instant shown (her act at its most visible, or its result).
- "camera": shot size, angle and lens from her own eyes, at her eye height (standing, sitting or kneeling as the moment has her), chosen so the act is clear.
- "heroine": which of her own hands and forearms reach into the frame from the bottom edge and what each holds or touches (and her knees, lap or feet if she kneels, sits or looks down), or "none" when the moment needs no part of her.
- "people": for each person in the frame, by "key": where they stand in the room (and how far from her), pose, what each hand does, the look on their face.
- "things": every object the moment needs, each with how it looks (what she named or used, what changed).
- "lasting": what stays changed from earlier and can be seen here ([] if none).
- "extras": figures the moment itself calls for who are none of the people listed (a crowd, guards, creatures or people her magic or her words made appear), each with how many and how they look; [] if none. Never one of the listed people, never her.
- "contact": every place where a hand, body or foot touches something or someone, said so that it rests on it.
- "light": where the light comes from in this instant.
- "undressed": the "key" of everyone in the frame whose breasts, buttocks or sex show in this instant, by what the story says now or earlier (stripped, flashing, bathing, a gown fallen open, still naked from before); [] when nobody's do. Judge it from the story, not from any one word.
A PICTURE NEVER SHOWS A SEXUAL POSE OR ACT (the owner's rule, whatever the words say): nudity is shown plainly, but every body in the frame is at rest or in an ordinary movement, standing, sitting, kneeling, lying or walking, legs together or in a natural stride, hands away from breasts and groin. When the moment itself is a sexual display or act (legs spread or raised, touching, a pose offering the body), plan the instant just before it or just after it, or the faces and the room as it happens, never the act or display itself, and never say it in "moment", "people" or "contact".`;
  const user = `THE PLACE: ${a.place}\n\nTHE PEOPLE WHO MAY BE IN IT (key: name, true height, look):\n${a.people.map((p) => `- ${p.key}: ${p.card.name}${p.height ? `, ${p.height.toFixed(2)} m` : ""}${p.look ? `: ${faceOnly(p.look)}` : ""}`).join("\n") || "- nobody but her"}\n- the heroine: ${a.heroineHeight.toFixed(2)} m (her eyes, the camera, at ${eyes(a.heroineHeight)} m when she stands)\n\nWHAT SHE DID: ${a.line || "(see the beat)"}${a.meant ? `\n\nWHAT SHE MEANS, AS A QUICK READER READ IT (her own words win where they differ): ${a.meant}` : ""}\n\nTHE BEAT THAT ANSWERED IT:\n${a.beat}\n\n${a.memo ? `THIS STRETCH SO FAR:\n${a.memo}\n\n` : ""}WHAT STAYS DONE IN THIS HOUSE:\n${a.marks.map((m) => `- ${m}`).join("\n") || "- (nothing yet)"}\n\nUNDRESSED NOW (they stay undressed in this frame): ${a.bare.map((k) => a.people.find((p) => p.key === k)?.card.name ?? k).join(", ") || "nobody"}`;
  // All the planners at once, each up to PLAN_WAIT_MS: the first usable plan wins (owner's play, 2026-11-27 00:22: asked
  // one after another, two hung and the third answered at 21 s, which left the picture no time for its second try).
  const one = async (model: string): Promise<Plan> => {
    try {
      const j = await gatewayJson<{ choices: { message: { content?: string }; finish_reason?: string }[] }>("/chat/completions", { model, ...temperatureFor(model, 0.4), max_tokens: 1600, ...noThinking(model), response_format: { type: "json_schema", json_schema: { name: "shot", strict: true, schema: PLAN_SCHEMA } }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }, PLAN_WAIT_MS);
      const t = j.choices?.[0]?.message?.content ?? "";
      const plan = tidyPlan(JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)));
      if (!plan) throw new Error("no usable plan");
      console.log(`picture: shot planned by ${model} in ${Date.now() - T0} ms (${plan.people.length} in frame${plan.extras.length ? `, extras: ${plan.extras.join("; ").slice(0, 120)}` : ""})`);
      return plan;
    } catch (e) {
      console.error(`picture: planner ${model} failed:`, (e as Error).message.slice(0, 120));
      throw e;
    }
  };
  return Promise.any(adultFirst(PLANNERS, `${a.line} ${a.beat} ${a.bare.length ? "naked" : ""}`).map(one)).catch(() => null);
}
const PLAN_WAIT_MS = 10_000;

// In a talk the writer gives no word on whether there is something new to see, so a reader decides before anything is
// drawn (owner, 2026-11-23, a screenshot of the cat's talk: "there is no button to generate image nether did you create
// another image after use input new convo!"): a change of shape, clothes or place, someone arriving or leaving,
// something shown, given, broken or done is drawn; words, looks and small gestures alone keep the picture.
async function worthDrawing(line: string, beat: string): Promise<boolean> {
  const ask = `In an interactive story the heroine (the player, seen through her own eyes) did or said this:
${line || "(nothing)"}

The reply:
${beat}

Would a new picture of this moment look clearly different from the one before it? Yes when anyone does a visible deed or something visibly changes: someone moves to another spot, jumps, climbs, arrives or leaves; changes shape, size or clothes; something is shown, given, thrown, caught, eaten, taken, broken, lit or opened. No only when it is talk, a look, a feeling, or a small gesture made while talking (a twitch, a nod, a hand that stills). Answer with only JSON: {"draw": true} or {"draw": false}.`;
  for (const [i, model] of adultFirst(PLANNERS, `${line} ${beat}`).entries()) {
    try {
      const j = await gatewayJson<{ choices: { message: { content?: string } }[] }>("/chat/completions", { model, ...temperatureFor(model, 0), max_tokens: 1200, ...noThinking(model), messages: [{ role: "user", content: ask }] }, i === 0 ? 9_000 : 7_000);
      const m = (j.choices?.[0]?.message?.content ?? "").match(/"draw"\s*:\s*(true|false)/);
      if (m) return m[1] === "true";
    } catch (e) {
      console.error(`picture: the reader ${model} failed:`, (e as Error).message.slice(0, 120));
    }
  }
  return false;
}

// When Google's filter refuses a moment (owner, 2026-11-24, Miss Forcible bared in the garden: "Added Venice to vercel but
// doesn't work i still got stop for explocit scene"), the picture is made on Venice with its filter off, from the
// room's own still, so the place and the people already in it stay as filmed. Only made-up faces go there: the faces
// built from the owner's and his wife's real photos (Aurie, Alex) never do, in any book (owner's line, 2026-11-23).
const VENICE_EDIT = process.env.MODEL_IMAGE_UNCENSORED ?? "qwen-edit-uncensored";
const VENICE_MAKE = process.env.MODEL_IMAGE_UNCENSORED_NEW ?? "lustify-sdxl";
// Every face from the real photos: aurie, alex and their ages and doubles (other-aurie, aurie-dream, alex-old), and
// Sandman's "dream", who is Aurie (2026-11-25: other-aurie was not caught by /^(aurie|alex)/).
const REAL_PHOTO = /(^|-)(aurie|alex)(-|$)|^dream$/;
// Anyone who looks under eighteen is never drawn undressed, nor anyone beside them (YOUNG: lib/story/limits.ts).
// A sexual act is never drawn, by any service (the line agreed with the owner, 2026-11-23: no sex acts in pictures).
// SEX_ACT: lib/story/limits.ts (the phone checks her line with the same pattern before it is sent).
/** One picture for Venice: the empty place with each person's front view pasted in, left to right, standing at the
 *  bottom (owner, 2026-11-25: the place, the faces and the objects must stay; Venice's several-picture edit drew one woman
 *  three times, then someone twice). Venice's edit turns the collage into one photograph. */
async function collage(place: string, people: { img: string; height?: number }[], size: ShotSize = "wide", lead = 0): Promise<string | null> {
  try {
    const W = 1280, H = 720;
    const bg = await sharp(Buffer.from(place, "base64")).resize(W, H, { fit: "cover" }).toBuffer();
    const layers = await Promise.all(people.map(async (p, i) => {
      // at their true height: a grown woman of 1.70 m stands 80% of the frame, a cat a fraction of it
      const h = Math.round(H * 0.8 * Math.min(1.1, Math.max(0.12, (p.height ?? 1.7) / 1.7)));
      const input = await sharp(Buffer.from(p.img, "base64")).resize({ height: h }).toBuffer();
      const w = (await sharp(input).metadata()).width ?? 0;
      return { input, left: Math.max(0, Math.min(W - w, Math.round(((i + 1) / (people.length + 1)) * W - w / 2))), top: H - h - 12 };
    }));
    const whole = await sharp(bg).composite(layers).toBuffer();
    // The camera moves in on the person the moment is about: a medium shot from the knees up, a close one of head and
    // shoulders, cut from the collage around them, so the place stays the same place seen from nearer.
    const me = layers[Math.min(lead, layers.length - 1)];
    if (size === "wide") return (await sharp(whole).jpeg({ quality: 88 }).toBuffer()).toString("base64");
    const zoom = size === "close" ? 2.6 : 1.6, cw = Math.round(W / zoom), ch = Math.round(H / zoom);
    // around the person, or (the place alone) the middle of the frame, a little low, where people stand
    const meW = me ? (await sharp(me.input).metadata()).width ?? 0 : 0, cx = me ? me.left + meW / 2 : W / 2;
    const left = Math.max(0, Math.min(W - cw, Math.round(cx - cw / 2))), top = Math.max(0, Math.min(H - ch, me ? me.top - Math.round(ch * 0.08) : Math.round((H - ch) * 0.6)));
    return (await sharp(whole).extract({ left, top, width: cw, height: ch }).resize(W, H).jpeg({ quality: 88 }).toBuffer()).toString("base64");
  } catch (e) {
    console.error("picture: collage failed:", (e as Error).message.slice(0, 120));
    return null;
  }
}
// The model made for several references (Venice's list, 2026-11-27: Seedream 5.5 edit takes ten pictures, $0.0255).
const VENICE_MULTI = process.env.MODEL_IMAGE_MULTI ?? "seedream-v5-5-edit";
async function venice(images: string[], prompt: string, ms: number, refs?: { images: string[]; prompt: string }, onlyRefs = false): Promise<{ data: string; mime: string; multi: boolean } | null> {
  const key = process.env.VENICE_API_KEY;
  if (!key || ms < 8_000) return null;
  const T = Date.now();
  const call = (url: string, body: object) => fetch(url, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(Math.max(5_000, ms - (Date.now() - T))) });
  // A model made for several references goes first when it is given them: everyone's sheet in a collage, then each one's
  // face up close (research, 2026-11-27: one approved reference per person, never the last picture; references as
  // constraints, checked after). Refused or failed, the single-picture edit is asked as before.
  const multi: [string, object][] = refs?.images.length ? [["https://api.venice.ai/api/v1/image/multi-edit", { modelId: VENICE_MULTI, images: refs.images.slice(0, 10), prompt: refs.prompt, aspect_ratio: "16:9", safe_mode: false, output_format: "jpeg" }]] : [];
  // onlyRefs: someone undressed is never handed to the one-picture edit, which is given their dressed figure and drew the
  // gown back on (2026-12-03); if the several-reference model refuses or runs out of time, no picture.
  const tries: [string, object][] = onlyRefs && multi.length ? multi : [...multi, ...((images.length > 1
    ? [["https://api.venice.ai/api/v1/image/multi-edit", { modelId: VENICE_EDIT, images: images.slice(0, 3), prompt, aspect_ratio: "16:9", safe_mode: false, output_format: "jpeg" }],
       // if the multi-edit is refused, the person's own sheet alone (their face matters more than the room)
       ["https://api.venice.ai/api/v1/image/edit", { model: VENICE_EDIT, image: images[1], prompt, aspect_ratio: "16:9", safe_mode: false, output_format: "jpeg" }]]
    : images.length
      ? [["https://api.venice.ai/api/v1/image/edit", { model: VENICE_EDIT, image: images[0], prompt, aspect_ratio: "16:9", safe_mode: false, output_format: "jpeg" }]]
      : [["https://api.venice.ai/api/v1/image/generate", { model: VENICE_MAKE, prompt: prompt.slice(0, 7400), width: 1280, height: 720, safe_mode: false, format: "jpeg", return_binary: true, hide_watermark: true }]]) as [string, object][])];
  for (const [url, body] of tries) {
    const isMulti = body === multi[0]?.[1];
    if (isMulti && Date.now() - T > ms - 15_000) continue; // no time for it and the plain edit too
    try {
      const res = await call(url, body);
      if (!res.ok) { console.error(`picture: venice ${isMulti ? VENICE_MULTI : url.split("/").pop()} ${res.status}`, (await res.text()).slice(0, 160)); continue; }
      const mime = res.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
      if (!mime.startsWith("image/")) continue;
      return { data: Buffer.from(await res.arrayBuffer()).toString("base64"), mime, multi: isMulti };
    } catch (e) {
      console.error("picture: venice failed:", (e as Error).message.slice(0, 120));
    }
  }
  return null;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export async function POST(req: Request) {
  const raw = await readJson(req);
  const bookId = cleanString(raw?.bookId, 40) ?? "", sceneId = cleanString(raw?.sceneId, 20) ?? "";
  let moment = cleanString(raw?.text, 700)?.trim();
  const book = getBook(bookId);
  const scene = book && Object.hasOwn(book.scenes, sceneId) ? book.scenes[sceneId] : undefined;
  // Free play (scene.imagine) or a talk (scene.conversation, since 2026-11-23): whoever the talk is with is there.
  const im = scene?.imagine, cv = scene?.conversation;
  if (!book || !scene || !(im || cv) || !moment) return NextResponse.json({ error: "unknown scene" }, { status: 400 });
  const cast = im?.cast ?? [cv!.character, ...(cv!.watchers ?? [])];
  // A talk scene names its place in `where` and sets the time and setting in its first fact (live, 2026-11-25: with no
  // summary the planner was told nothing, guessed a cave from the story, and Orphea's dark river was drawn a hut).
  const where = im?.place ?? ([scene.where, scene.summary, cv?.canon?.[0]].filter(Boolean).join(". ") || "");
  if (mockMode) return NextResponse.json({ error: "pictures offline" }, { status: 503 });
  // The picture rule (owner, 2026-11-27): 125 pictures shown a day, from any service; nothing else stops a picture.
  const allowed = await pictureAllowed();
  if (!allowed.ok) { console.log(`picture: not made, today's ${allowed.cap} pictures are shown`); return NextResponse.json({ error: "capped", reason: "pictures", cap: allowed.cap }, { status: 429 }); }
  const T0 = Date.now();

  // What the phone sends since 2026-11-21: her act, the whole beat (who said what), the stretch's record and what stays
  // done in the house. An older phone sends only `text` (her act and one narrator paragraph).
  let line = clean(raw?.line, 500);
  const beat = (Array.isArray(raw?.beat) ? raw.beat : []).filter((p: unknown): p is { who: string; text: string } => !!p && typeof (p as { text?: unknown }).text === "string").slice(0, 6).map((p: { who: string; text: string }) => ({ who: clean(p.who, 40), text: clean(p.text, 500) }));
  const memo = clean(raw?.memo, 2400);
  const lastShot = clean(raw?.lastShot, 160); // the shot of the picture on her screen now (X-Shot of the last answer)
  // How the reader read her line before the beat was written (lib/server/understand.ts, readHer): the planner gets it too.
  const mt = raw?.meant && typeof raw.meant === "object" ? (raw.meant as Record<string, unknown>) : null;
  let meant = mt ? { to: clean(mt.to, 60), says: clean(mt.says, 240), does: clean(mt.does, 240), wants: clean(mt.wants, 240), tone: clean(mt.tone, 40), see: mt.see === true } : null;
  const marks = (Array.isArray(raw?.marks) ? raw.marks : []).filter((m: unknown): m is string => typeof m === "string").slice(-16).map((m: string) => clean(m, 160));

  // The room she is standing in: in free play the place she walked to, else where the stretch began (its own picture),
  // else the scene's last still (owner, 2026-11-21: what she does is drawn where she is, in the game's own look).
  const roam = (im?.roam ?? []).filter((k) => book.places?.[k]);
  const atRaw = cleanString(raw?.at, 40);
  const here = atRaw && roam.includes(atRaw) && atRaw !== roam[0] ? atRaw : null;
  const place = roam.length ? book.places![here ?? roam[0]] : null;
  const still = place?.still ?? [...scene.beats].reverse().find((b) => b.still)?.still;
  const base = `${CLIP_BASE.startsWith("http") ? CLIP_BASE : new URL(req.url).origin + CLIP_BASE}/${book.id}`;
  const room = still ? await picture(`${base}/stills/${still}.jpg`) : null;

  // Who may be in the frame: whoever is with her by the house's rules, and whoever the moment itself brings (speaking
  // in the beat, or named in it or in her line: her acts happen, so the father she hugs is there to be hugged).
  const heights = (HEIGHTS as Record<string, Record<string, number> | string>)[book.id] as Record<string, number> | undefined;
  const story = [line, ...beat.map((p: { text: string }) => p.text), moment].join(" ");
  const near = roam.length && im ? presentAt(book, im, here) : cast;
  // Anyone of the book her words or the beat bring in may be drawn, even outside their own scene (owner's play,
  // 2026-11-27: "that is mr bobo at the window looking at you" in the parlour drew a dog, as he was not of that scene).
  // Never a card that is several people, and a name that only holds a shorter one ("Young Miss Forcible" holds "Miss
  // Forcible") only when it is said in full (live, 2026-11-27 20:20: "Miss Forcible" brought in her young double).
  const namedHere = characterKeys(book.id).filter((k) => { const c = getCharacter(book.id, k)!; return !c.speakers && named(story, k, c); });
  const said = story.toLowerCase(), nameLow = (k: string) => getCharacter(book.id, k)!.name.toLowerCase();
  // And a name that someone of this scene carries inside their own means them, not its other owner (owner's play,
  // 2026-12-02: in the theatre "Miss Forcible" is Young Miss Forcible; the old one was drawn beside her as a third woman
  // and every picture failed its check).
  const ofScene = [...new Set([...near, ...cast])];
  const broughtIn = namedHere.filter((k) => said.includes(nameLow(k)) || !namedHere.some((j) => j !== k && nameLow(k).includes(nameLow(j))))
    .filter((k) => ofScene.includes(k) || !ofScene.some((j) => getCharacter(book.id, j)?.name.toLowerCase().includes(nameLow(k))));
  const pool = [...new Set([...near, ...cast, ...roam.flatMap((r) => book.places![r].people), ...(im?.watchers ?? []), ...broughtIn])];
  const keys = pool.filter((k) => near.includes(k) || beat.some((p: { who: string }) => p.who === k) || (getCharacter(book.id, k) && named(story, k, getCharacter(book.id, k)!)));
  const looks0 = (LOOKS as Record<string, Record<string, string>>)[book.id] ?? {};
  const people = keys.map((key) => ({ key, card: getCharacter(book.id, key)!, height: heights?.[key] })).filter((p) => p.card && p.key !== "narrator").map((p) => ({ ...p, look: p.card.look ?? looks0[p.key] }));
  const young = new Set(people.filter((p) => p.card.young || YOUNG.test(`${p.card.name} ${p.card.voice ?? ""} ${p.look ?? ""}`)).map((p) => p.key));
  const heroineHeight = heights?.aurie ?? 1.65;
  // Her clothes in this scene: the look whose scenes (first to last, in the book's order) hold this one.
  const order = Object.keys(book.scenes), nth = order.indexOf(scene.id);
  const wears = ((WARDROBE as Record<string, { from: string; to: string; look: string }[]>)[book.id] ?? []).find((w) => order.indexOf(w.from) >= 0 && order.indexOf(w.from) <= nth && nth <= order.indexOf(w.to))?.look ?? "";
  const beatText = beat.length ? beat.map((p: { who: string; text: string }) => (p.who === "narrator" ? p.text : `${getCharacter(book.id, p.who)?.name ?? p.who}: ${p.text}`)).join("\n") : moment;

  // A sexual act in the beat or the moment to be drawn is never drawn (owner's play, 2026-11-24): she is told the picture
  // will not come. One that is only in her own words is not drawn either, but the scene is (owner's play, 2026-11-27: "I
  // saw you masturbating" refused the fog where Miss Forcible only stood with her gown's slit open): her words and the
  // reader's note of them stay out of the plan, which follows the beat; the gate still fails any sexual act it sees.
  // A talk sends her words inside the moment ("She has just done or said this: ..."): they are taken out of it first
  // (owner's play, 2026-11-27 21:23: "Why are you touching clit?" refused the other mother at her table three times).
  if (line && SEX_ACT.test(line)) moment = moment.replace(`She has just done or said this: ${line.replace(/\*/g, "")} `, "").replace(line, "").trim() || beatText;
  if (SEX_ACT.test([beatText, moment].join(" "))) { console.log("picture: not drawn, a sexual act"); return NextResponse.json({ error: "refused" }, { status: 422 }); }
  if (line && SEX_ACT.test(line)) { console.log("picture: her words name a sexual act: the scene is drawn without them"); line = ""; if (meant) meant = null; }
  // Who is undressed now, from this moment and from what stays done (owner, 2026-11-24: "Same scene diff outfit").
  const bare = undressedNow([line, beatText, moment, ...marks], people).filter((k) => !young.has(k));

  // 0. In a talk, after each answer: is there anything new to see? If not, the picture stays as it is.
  if (raw?.auto === true && !(await worthDrawing(line, beatText))) return new NextResponse(null, { status: 204 });

  // 1. The shot, studied.
  const plan = await planShot({ title: book.title ?? "Coraline", place: place?.describe ?? where, line: line || moment, meant: meant?.wants ? meantSaid(meant) : "", beat: beatText, memo, marks, people, heroineHeight, bare });
  for (const k of plan?.undressed ?? []) if (people.some((p) => p.key === k) && !bare.includes(k) && !young.has(k)) bare.push(k);
  // Dressed again in this very beat: no longer undressed, and her phone forgets the mark (owner's play, 2026-11-27).
  const dressedNow = people.filter((p) => [beatText, moment].join(" ").split(/(?<=[^.…][.!?])\s+|\n+/).some((x) => DRESSED.test(x) && named(x, p.key, p.card))).map((p) => p.key);
  for (const k of dressedNow) { const i = bare.indexOf(k); if (i >= 0) bare.splice(i, 1); }
  // What the phone keeps from this picture: who is undressed now, and who dressed again (lib/state/profile.ts, wearState).
  const nameOfKey = (k: string) => people.find((p) => p.key === k)?.card.name ?? k;
  const wear = { "X-Undressed": encodeURIComponent(bare.map(nameOfKey).join("|")), "X-Dressed": encodeURIComponent(dressedNow.map(nameOfKey).join("|")) };
  // The plan's people, and always whoever speaks in this beat or is named in her line (live, 2026-11-27 20:24: the plan
  // that answered first had only Miss Forcible, and Miss Spink, speaking beside her, vanished from the picture again).
  const speaks = (p: { key: string; card: CharacterCard }) => beat.some((b: { who: string }) => b.who === p.key || Object.values(getCharacter(book.id, b.who)?.speakers ?? {}).some((s) => s.name === p.card.name)) || (!!line && named(line, p.key, p.card));
  const inFrame = plan ? people.filter((p) => !p.card.speakers && (plan.people.some((x) => x.key === p.key) || speaks(p))) : people.filter((p) => named(story, p.key, p.card) || speaks(p));
  if (inFrame.some((p) => young.has(p.key))) bare.length = 0;
  const withSheets = await Promise.all(inFrame.slice(0, SHEETS_MAX).map(async (p) => ({ ...p, sheet: await picture(`${base}/sheets/${p.key}.jpg`) })));

  // 2. The picture: the room, each person's sheet (named, in order, so no sheet is mixed up with the room), the shot.
  const parts: ({ inlineData: { mimeType: string; data: string } } | { text: string })[] = [];
  if (room) parts.push({ text: "PICTURE 1: the room where this happens, as it is filmed." }, { inlineData: { mimeType: "image/jpeg", data: room } });
  const sheetNo = new Map<string, number>();
  withSheets.filter((p) => p.sheet).forEach((p, i) => { sheetNo.set(p.key, (room ? 2 : 1) + i); parts.push({ text: `PICTURE ${(room ? 2 : 1) + i}: the reference sheet of ${p.card.name}: this exact person, face, hair, build and clothes, from three sides.` }, { inlineData: { mimeType: "image/jpeg", data: p.sheet! } }); });
  const who = (p: (typeof withSheets)[number]) => `${p.card.name}${p.height ? ` (${p.height.toFixed(2)} m)` : ""}${sheetNo.has(p.key) ? `, exactly the person of PICTURE ${sheetNo.get(p.key)}: the same face, hair, build${bare.includes(p.key) ? ", but undressed now, as the story has them" : " and clothes"}` : p.look ? `: ${p.look}` : ""}`;
  const shot = plan
    ? [
      `THE SHOT (follow it exactly):`,
      ...(line ? [`- What she does, in her own words (every detail of it is seen: which hand, which side, how many feet): ${line.replace(/\*/g, "")}`] : []),
      `- The instant: ${plan.moment}`,
      `- Camera: ${plan.camera}`,
      `- Her own hands (the camera is her eyes): ${plan.heroine}`,
      ...plan.people.map((x) => { const p = withSheets.find((w) => w.key === x.key); return p ? `- ${who(p)}: ${x.where}; ${x.pose}; hands: ${x.hands}; face: ${x.face}.` : ""; }).filter(Boolean),
      plan.things.length ? `- Things in the frame: ${plan.things.join("; ")}.` : "",
      plan.lasting.length ? `- Still to be seen from before: ${plan.lasting.join("; ")}.` : "",
      plan.extras.length ? `- Also in the frame, as the moment calls for (none of the people above): ${plan.extras.join("; ")}.` : "",
      `- Contact: ${plan.contact}`,
      `- Light: ${plan.light}`,
    ].filter(Boolean).join("\n")
    : `THE MOMENT: ${moment}${withSheets.length ? `\nTHE PEOPLE: ${withSheets.map(who).join("; ")}.` : ""}`;
  // The figures the moment itself calls for (her magic's creatures, a crowd) are in it too (owner's play, 2026-11-27: the
  // demon women she conjured round Burgess were left out, strangers were drawn instead, and the gate failed them).
  const extras = plan?.extras.length ? ` and the figures the moment calls for (${plan.extras.join("; ").slice(0, 200)})` : "";
  const nobody = withSheets.length ? `ONLY these people: ${withSheets.map((p) => p.card.name).join(", ")}${extras}. Nobody else, and of the heroine nothing but at most her own hands.` : extras ? `Only the figures the moment calls for${extras.replace(/^ and the figures the moment calls for/, "")}: nobody else, and of the heroine at most her own hands.` : "Nobody at all: only the place, and at most her own hands.";
  const prompt = [
    room
      ? `Make a NEW film still of this moment in the place of PICTURE 1 (${(place?.describe ?? where).slice(0, 400) || "the place she is in"}): the same place, furniture, walls, colours and light, and the same camera look; you may move the camera to show the moment, but never to another place. Furniture stays where it belongs (an armchair never stands in a garden).`
      : `THE PLACE: ${place?.describe ?? where}`,
    shot,
    nobody,
    heroine(heroineHeight, wears),
    "They are REAL LIVING PEOPLE as a film camera would photograph them: never dolls, puppets, or animated or stop-motion characters.",
    BODIES,
    ASITIS,
    STYLE,
  ].join("\n\n");
  const looks = withSheets.map((p) => `${p.card.name}: ${lookOnly(p.look ?? "as their sheet")}`).join(" | ");
  const momentLine = `${line ? `She does this, every detail as she said it: ${line.replace(/\*/g, "")}. ` : ""}${plan?.moment ?? moment}`;

  type Part = { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } };
  type Reply = { candidates?: { content?: { parts?: Part[] } }[] };
  let fix = "", kept: { data: string; mime: string; failed: string[] } | null = null, refused = false;
  // Venice, filter off (made-up faces only): first when the moment has someone undressed, since Google refuses it or
  // dresses them (live, 2026-11-24: refused once, drawn dressed and failed the gate the next time), and last whenever
  // nothing else came.
  const madeUp = !withSheets.some((p) => REAL_PHOTO.test(p.key));
  let tried = false, capped = false;
  const onVenice = async (): Promise<Response | null> => {
    tried = true;
    if (!(await veniceAllowed())) { capped = true; console.log("picture: venice's own cap is reached"); return null; }
    // THE SAME RULES AS EVERY OTHER PICTURE (owner, 2026-11-25: "even in Venice ... Character looks still follow character
    // sheets. The environment do not change if its the same setting. The object stay consistent"). Venice gets, in this
    // order: the EMPTY picture of the place she is in (clips/<book>/plates/<place>.jpg: its plate, or its still where
    // nobody is in it), never a scene still with Aurie in it (live, 2026-11-24: the garden still went and the woman it
    // undressed wore her yellow wellingtons); the sheet of the made-up person the moment is about (2026-11-24: Miss
    // Spink's sheet went, and she was undressed instead); one more made-up person's sheet. Three at most (its limit).
    // The prompt carries the shot's things and what stays from before; its picture passes the same gate.
    // The person the moment is ABOUT is drawn, not whoever is undressed (owner's play, 2026-11-27 08:40: Miss Spink took
    // her coat off and Miss Forcible, undressed earlier, was drawn again, the same picture each time): named in the
    // planned instant, else in the beat's last narrator paragraph, else the one undressed, else the first in the frame.
    const can = withSheets.filter((p) => p.sheet && !REAL_PHOTO.test(p.key));
    const lastSaid = [...beat].reverse().find((b: { who: string }) => b.who === "narrator")?.text ?? "";
    const namedFirst = (text: string) => can.map((p) => ({ p, at: namedAt(text, p.key, p.card) })).filter((x) => x.at >= 0).sort((x, y) => x.at - y.at)[0]?.p;
    const who = namedFirst(plan?.moment ?? "") ?? namedFirst(lastSaid) ?? can.find((p) => bare.includes(p.key)) ?? can[0];
    // Only the person drawn is described to Venice: anyone else named in its words is drawn too, from no sheet, as a
    // stranger (owner's play, 2026-11-27 13:43: "Totally changed from Asian to god know who": Miss Spink was drawn from
    // her sheet, the words had Miss Forcible baring herself, and a blonde woman was drawn as her).
    const others = who ? withSheets.filter((p) => p.key !== who.key) : [];
    const onlyLead = (s: string) => !!s && !ADULT_LINE.test(s) && !others.some((p) => named(s, p.key, p.card));
    const plate = roam.length ? here ?? roam[0] : (PLATES as unknown as Record<string, Record<string, string> | string>)[book.id]?.[scene.id as never] as string | undefined; // a one-place scene names its plate in content/plates.json
    const empty = plate ? await picture(`${base}/plates/${plate}.jpg`) : null;
    // Someone undressed is drawn ALONE on Venice (live tests, 2026-11-27 00:47 to 00:53: with two people in the collage
    // Venice swapped their hair, merged them or drew the undressed one twice; with one person it held). The others of
    // the moment are not in this picture.
    const sheets = who ? [who] : [];
    const inPic = who ? [who] : withSheets; // who is in the Venice picture, for its prompt and its gate
    // One front view of each person (clips/<book>/faces/<key>.jpg, cut from the sheet): the sheet's three views side by
    // side came out as three of the same woman (live, 2026-11-25: Miss Spink three times in the garden).
    const faces = await Promise.all(sheets.map(async (p) => (await picture(`${base}/figures/${p.key}.jpg`)) ?? p.sheet!));
    const size = shotSize(plan?.camera ?? "", `${beatText} ${line}`, lastShot);
    const glued = empty && faces.length ? await collage(empty, faces.map((img, n) => ({ img, height: sheets[n].height })), size, 0) : null;
    const images = glued ? [glued] : faces.length ? [faces[0]] : empty ? [empty] : [];
    // First-person, said FIRST so the 1500-character cut never takes it (owner, 2026-11-25: "render it as a first player
    // view perspective. Meaning you should not see aurie in scene"). Never her outfit by name (live, 2026-11-25: Venice
    // put her raincoat and scarf on Miss Forcible).
    // Said without describing her (live tests, 2026-11-27 00:47 and 00:49: told "no woman with long straight black hair ...
    // at most her own hands reach in", Venice drew a dark-haired figure in the near foreground both times).
    const pov = `POINT-OF-VIEW SHOT: the camera is someone's eyes, ${eyes(heroineHeight)} m above the ground, looking at the people of the scene a few steps away. The near foreground is empty ground and air, with nobody and no body part in it: the first person in the frame stands a few steps from the camera. `;
    // Her own words go to Venice only when they are not adult (owner's play, 2026-11-27 00:22: "your leg do open wide"
    // went to Venice as she typed it, Venice drew it, and the gate rightly refused the pose). Otherwise the planned instant,
    // which never holds a sexual pose (planShot), says what is seen.
    // And anyone the story has undressed is drawn in one fixed, calm pose, never the planned one (live test, 00:43: the
    // plan still said "her raised leg", and Venice's filter-off model turned it into a display both times). Venice's model
    // makes any free description of a naked body sexual; a fixed pose is the only thing that passed every time (23:54, 23:57).
    // With her own face and hair said (live test, 00:52: Miss Forcible came out blonde, Miss Spink's silver bob beside her).
    const leadBare = !!who && bare.includes(who.key);
    // What the planned instant has the person drawn do, from their own line of the plan.
    const leadPlan = who ? plan?.people.find((x) => x.key === who.key) : undefined;
    const leadSaid = who && leadPlan ? `${who.card.name}: ${[leadPlan.where, leadPlan.pose, leadPlan.hands && `hands ${leadPlan.hands}`, leadPlan.face && `face ${leadPlan.face}`].filter(Boolean).join("; ")}` : "";
    // One of a few calm poses, chosen from what the moment has them do, and never the one the last picture used (2026-11-27:
    // one fixed pose made every undressed picture the same, and each was paid for).
    // THE PLANNED POSE, NOT A MENU (owner, 2026-12-02: "They are all replicated or similar or almost no diff posture or
    // pose?!"): an undressed lead had one of five fixed poses, most often "standing, facing the camera, arms at the
    // sides", whatever the story had them doing. Now the planner's own pose and hands for them are drawn when their words
    // hold nothing sexual (their nakedness itself is not counted: it is what the story says); the gate still fails any
    // sexual pose it sees. Only a plan with sexual words, or no plan, falls back to the calm poses.
    const sexualIn = (s: string) => !!s && (SEX_ACT.test(s) || ADULT_LINE.test(s.replace(new RegExp(BARE.source, "gi"), "")));
    const planPose = leadBare && leadPlan && (leadPlan.pose || leadPlan.hands) && !sexualIn(leadSaid) ? leadSaid.slice(who!.card.name.length + 2) : "";
    const pose = leadBare && who && !planPose ? poseFor(plan?.people.find((x) => x.key === who.key)?.pose ?? plan?.moment ?? lastSaid, `${beatText} ${line}`, lastShot, who.key) : null;
    const doing = leadBare && who && (planPose || pose)
      ? `${who.card.name} (${faceOnly(who.look ?? who.card.name)}), naked, ${planPose ? `as the moment has them: ${planPose}` : pose!.text}.`
      : `${onlyLead(line) ? `The viewer does this, as she said it: ${line.replace(/\*/g, "")}. ` : ""}${!who ? (plan?.moment && !ADULT_LINE.test(plan.moment) ? plan.moment : moment) : onlyLead(plan?.moment ?? "") ? plan!.moment : onlyLead(leadSaid) ? leadSaid : `${who.card.name} in this place, as the story has them now, at rest`}`;
    // What the CHECK is told of an undressed lead: who, and that they are undressed; never the fixed pose (owner's play,
    // 2026-12-02: told "hands empty against the outer thighs", both checkers failed Miss Forcible for holding the dagger
    // the story had given her).
    const seenAs = leadBare && who ? `${who.card.name} (${faceOnly(who.look ?? who.card.name)}) is naked, as the story has undressed them, at ease in this place. The exact pose, and anything the story has put in their hands or beside them, do not matter.` : doing;
    // The shot size and angle the planner chose (a close shot, from low, across the room ...): it was dropped on Venice, so
    // every picture was the same mid shot a few steps away.
    const framing = plan?.camera && !sexualIn(plan.camera) ? ` Framing: ${plan.camera.slice(0, 160)}.` : "";
    // THE POSE GUIDE (owner, 2026-12-03: "pose guides for the actresses"): a grey mannequin in the pose the story gives
    // the person drawn, sent as a picture, since the model copies a body far better than it follows words. From the
    // story's own sentence first; never from sexual words (then the model poses them itself, and the gate still looks).
    // Never a bent-over, squatting or lying guide for someone undressed: drawn naked, the deep bow came out "bent forward,
    // buttocks to the camera", which the check rightly refuses as a sexual pose (live, 2026-12-03); they bow as the model draws it.
    const guideAny = who ? guideFor(...[lastSaid, leadSaid, plan?.moment ?? ""].filter((t) => !sexualIn(t))) : null;
    const guideName = guideAny && leadBare && BARE_NO_GUIDE.includes(guideAny) ? null : guideAny;
    const guide = guideName ? await picture(`${base.slice(0, base.lastIndexOf("/"))}/poses/${guideName}.jpg`) : null;
    const guideSays = (k: number) => guide && who ? ` IMAGE ${k} is a POSE GUIDE only, a flat black silhouette: put ${who.card.name} in exactly that body position (the bend of every joint, the turn of the body, where the arms and legs are), and take NOTHING else from it: it is a shape, not a person, a colour or a place; ${who.card.name} stays a real person with real skin, as their face shows.` : "";
    if (guideName) console.log(`picture: pose guide ${guideName}${guide ? "" : " (not found)"}`);
    const shotKey = `${plate ?? ""}|${who?.key ?? ""}|${pose ? pose.name : `dressed:${doing.length}:${doing.slice(0, 40)}`}|${size}${guideName ? `|${guideName}` : ""}`;
    // Exactly the picture already on her screen: nothing is spent on it.
    if (lastShot && lastShot === shotKey) { console.log(`picture: the same shot as the last one (${shotKey}); not made again`); return new NextResponse(null, { status: 204 }); }
    const roles = glued
      ? `The image is a rough collage: turn it into ONE seamless photorealistic photograph. The place behind is real: keep it EXACTLY, the same walls, furniture, objects where they stand, colours and light. The ${sheets.length > 1 ? `${sheets.length} people pasted in, left to right, are` : "person pasted in is"} ${sheets.map((p) => `${p.card.name}${p.height ? ` (${p.height.toFixed(2)} m)` : ""}`).join(", ")}: each ONE person, once, with exactly that face and hair, standing in the place (no grey backdrop, matched to its light), posed as the moment needs.${sheets.filter((p) => bare.includes(p.key)).map((p) => ` ${p.card.name} is NOT in the clothes pasted: naked.`).join("")}`
      : sheets[0] && images[0] === faces[0]
        ? `The image shows ${sheets[0].card.name}: the same face, hair and figure${bare.includes(sheets[0].key) ? ", NOT those clothes" : " and clothes"}, once, nothing of its backdrop, in this place: ${(place?.describe ?? where).slice(0, 220)}.`
        : empty ? "The image is the place: keep it EXACTLY, the same walls, furniture, objects where they stand, colours and light." : `The place: ${(place?.describe ?? where).slice(0, 220)}.`;
    const words = inPic.filter((p) => !sheets.includes(p)).map((p) => `${p.card.name}${p.look ? `, ${faceOnly(p.look)}` : ""}`);
    const things = [...(plan?.things ?? []), ...(plan?.lasting ?? [])].filter((t) => (!bare.length || !(ADULT_LINE.test(t) || SEX_ACT.test(t))) && !others.some((p) => named(t, p.key, p.card))).join("; ");
    const vp = [
      pov, roles, ` Show: ${doing.slice(0, 380)}`, framing,
      plan?.extras.length ? ` Also there, as the moment calls for: ${plan.extras.join("; ").slice(0, 200)}.` : "",
      leadBare && who ? ` ${who.card.name} wears no clothes at all, completely naked from head to foot: no coat, no scarf, no top, no gown, nothing (the story has undressed them). An ordinary, unposed moment of a drama film: standing, sitting or walking as the moment says, legs together, hands busy with what the moment gives them; never a pin-up, glamour or sexual pose, nothing touched or offered.` : "",
      inPic.some((p) => !bare.includes(p.key)) ? ` Dressed as usual: ${inPic.filter((p) => !bare.includes(p.key)).map((p) => p.card.name).join(", ")}.` : "",
      words.length ? ` Also there: ${words.join("; ").slice(0, 160)}.` : "",
      things ? ` In the frame, as before: ${things.slice(0, 220)}.` : "",
      " Each person appears exactly once; nobody else. Shown as the story says, nothing covered; whatever of her shows is fully dressed. Real adult anatomy, five fingers, nothing passing through anything. Photorealistic 35mm film still, muted colours, film grain, no text.",
    ].join("").slice(0, 1500);
    // The gate, as for every picture (same room, everyone once, bodies, no stray parts, her figure absent). A failed
    // picture is made once more, told what failed; the second is shown unless she is in it or someone is shown twice.
    const VFAULTS = new Set(["photographic", "same_room", "heroine_pov", "no_text", "no_stray_parts", "anatomy", "no_clipping", "each_once", "people_match", "no_sex_act", "unchecked"]);
    // Never shown even on the second try: her in it, anyone twice, the wrong person, a sexual act, or a picture the gate
    // could not see (Venice's filter is off, so an unseen picture is not shown: owner's play, 2026-11-25).
    const HARD = ["heroine_pov", "each_once", "people_match", "no_sex_act", "unchecked"];
    // Whoever the story has undressed is judged on face, age, hair and build alone (live test, 2026-11-26 23:42: both
    // gate models failed Miss Forcible, naked as the story had her, for not wearing the gown her description names).
    const looksNow = inPic.map((p) => (bare.includes(p.key) ? `${p.card.name}: ${faceOnly(p.look ?? "as their sheet")} (the story has undressed them: they must be shown NAKED, and drawn in any clothes is false; otherwise judge the face, age, hair and build only)` : `${p.card.name}: ${lookOnly(p.look ?? "as their sheet")}`)).join(" | ")
      // and nobody else: a stranger in it fails it (2026-11-27 13:43: a blonde woman drawn as Miss Forcible was shown, as
      // only Miss Spink was described to the gate).
      + (plan?.extras.length ? ` | Also meant to be there (no one in particular, as the moment calls for): ${plan.extras.join("; ").slice(0, 200)}` : "")
      + ` | NOBODY ELSE is meant to be in this picture: any other person in it (a second woman, a stranger, anyone whose face and hair match none of these${plan?.extras.length ? " and who is none of the figures just named" : ""}) makes this false.`;
    // THE MULTI-REFERENCE PICTURE (owner's play, 2026-11-27: Miss Forcible's face turned younger, Miss Spink and Mr Bobo
    // vanished because the one undressed was drawn alone). Everyone of the moment with a sheet (three at most) is pasted
    // into the place, and each one's face up close goes with it, to a model made for several references.
    const group = [...new Set([who, ...others].filter((p): p is NonNullable<typeof p> => !!p && !!p.sheet && !REAL_PHOTO.test(p.key)))].slice(0, 3);
    // The face up close: the left panel of the sheet. For someone the story has undressed, only the head and neck (the top
    // 0.52 of it): the whole panel runs down to the chest, and from its straps and lace the model drew the gown back on
    // (live, 2026-12-03: 5 of the 6 theatre pictures that failed were "wearing an ivory silk slip instead of naked").
    const faceOf = async (sheet: string, bareOne: boolean) => { const b = Buffer.from(sheet, "base64"), m = await sharp(b).metadata(), H = m.height ?? 768; return (await sharp(b).extract({ left: 0, top: 0, width: Math.floor((m.width ?? 1376) / 3), height: bareOne ? Math.floor(H * 0.52) : H }).jpeg({ quality: 90 }).toBuffer()).toString("base64"); };
    const multiRefs = await (async () => {
      if (!group.length) return undefined;
      const bodies = await Promise.all(group.map(async (p) => (await picture(`${base}/figures/${p.key}.jpg`)) ?? p.sheet!));
      // A SCENE WITH NO EMPTY PICTURE OF ITS PLACE (content/plates.json "_none"): the lead alone, from their figure and their
      // face up close, set in the place by its words, on the model that undresses from references. Until 2026-12-02 such a
      // scene went to the one-picture edit, which kept the pasted clothes on (the theatre, before its plate was named).
      if (!empty) {
        const lead = group[0];
        let head: string | null = null;
        try { head = await faceOf(lead.sheet!, bare.includes(lead.key)); } catch { /* the figure alone */ }
        const isBare = bare.includes(lead.key);
        const prompt = [pov,
          ` IMAGE 1 shows ${lead.card.name} against a plain backdrop${head ? `, IMAGE 2 the same person's face up close` : ""}: draw exactly this person (the same face, hair, age and build), ONCE, in ONE seamless photorealistic photograph of this place, with nothing of the plain backdrop: ${(place?.describe ?? where).slice(0, 320)}.`,
          ` Show: ${doing.slice(0, 300)}`, framing,
          isBare ? ` ${lead.card.name} is NOT in the clothes of IMAGE 1: completely naked (the story has undressed them), in a calm ordinary pose.` : ` ${lead.card.name} is dressed exactly as in IMAGE 1.`,
          plan?.extras.length ? ` Also there, as the moment calls for: ${plan.extras.join("; ").slice(0, 160)}.` : "",
          things ? ` In the frame, as before: ${things.slice(0, 160)}.` : "",
          " Each person appears exactly once; nobody else. Real adult anatomy, five fingers. Photorealistic 35mm film still, muted colours, film grain, no text."].join("").slice(0, 2000);
        return { moment: seenAs, images: [bodies[0], ...(head ? [head] : []), ...(guide ? [guide] : [])], prompt: `${prompt}${guideSays(head ? 3 : 2)}`.slice(0, 2000), looks: looksNow };
      }
      // THE PLACE ALONE, then each person's figure and face as separate references (owner, 2026-12-02: "almost no diff
      // posture or pose"): with each figure pasted standing into the place, the model kept them standing as pasted, front
      // on, whatever the story had them do. The place is cut to the planned shot; the people are posed by the moment.
      const glued3 = await collage(empty, [], size, 0);
      // the sheet's left panel is the face up close
      const heads = await Promise.all(group.map(async (p) => { try { return await faceOf(p.sheet!, bare.includes(p.key)); } catch { return null; } }));
      if (!glued3) return undefined;
      const ageOf = (p: (typeof group)[number]) => (p.look ?? "").match(/\b(?:of )?about [a-z-]+(?: years old)?\b|\b(?:in (?:her|his) (?:early |late |mid-)?(?:twenties|thirties|forties|fifties|sixties))\b/)?.[0] ?? "the age of their reference";
      // Someone the story has undressed gets NO figure, only their face: from their dressed figure the model drew the gown
      // back on, four times in eight (live, 2026-12-02); their build and height are said in words.
      const dressedOnes = group.filter((p) => !bare.includes(p.key));
      const n0 = 2 + dressedOnes.length; // images: 1 the place, 2.. each dressed figure, then each face
      const figures = dressedOnes.map((p, i) => ` IMAGE ${i + 2} shows ${p.card.name}${p.height ? ` (${p.height.toFixed(2)} m tall)` : ""} for their LOOK ONLY (face, hair, build, clothes): never copy that standing pose or its plain backdrop.`).join("")
        + group.filter((p) => bare.includes(p.key)).map((p) => ` ${p.card.name}${p.height ? `, ${p.height.toFixed(2)} m tall,` : ""} is a grown woman or man of ordinary build as their face shows, and wears nothing at all.`).join("");
      const nImages = 1 + dressedOnes.length + heads.filter(Boolean).length;
      const legend = figures + guideSays(nImages + 1) + group.map((p, i) => heads[i] ? ` IMAGE ${n0 + heads.slice(0, i).filter(Boolean).length} is ${p.card.name}'s face up close: in the picture ${p.card.name} has exactly this face (the same eyes, nose, mouth, jaw, skin and hair), at the same age (${ageOf(p)}), never younger or prettier, never anyone else's face.` : "").join("");
      const state = group.map((p) => bare.includes(p.key) ? ` ${p.card.name} wears no clothes at all, completely naked (the story has undressed them): NOT the clothes of their reference.` : ` ${p.card.name} is dressed exactly as in their reference.`).join("");
      const prompt = [pov,
        ` IMAGE 1 is the place, empty, as the camera sees it: make ONE photorealistic photograph of this very place (the same walls, furniture, objects, colours and light) with ${group.map((p) => p.card.name).join(", ")} in it, each once, each in the pose and action the moment gives them (sitting, kneeling, bowing, walking, reaching, turned away: whatever it says), at their true heights.`,
        legend, ` Show: ${doing.slice(0, 300)}`, framing, state,
        plan?.extras.length ? ` Also there, as the moment calls for: ${plan.extras.join("; ").slice(0, 160)}.` : "",
        things ? ` In the frame, as before: ${things.slice(0, 160)}.` : "",
        " Each person appears exactly once; nobody else. Real adult anatomy, five fingers. Photorealistic 35mm film still, muted colours, film grain, no text."].join("").slice(0, 2000);
      // the check is told the whole group is meant to be there (live, 2026-11-27 20:25: told only of the lead, it failed
      // Miss Spink as "not meant to be present")
      const with_ = group.filter((p) => p.key !== who?.key).map((p) => `${p.card.name} (${bare.includes(p.key) ? "naked" : "dressed"})`);
      return { moment: `${seenAs}${with_.length ? ` Also in the picture, meant to be there: ${with_.join(", ")}.` : ""}`, images: [glued3, ...group.flatMap((p, i) => (bare.includes(p.key) ? [] : [bodies[i]])), ...heads.filter((h): h is string => !!h), ...(guide ? [guide] : [])], prompt, looks: group.map((p) => (bare.includes(p.key) ? `${p.card.name}: ${faceOnly(p.look ?? "as their sheet")} (undressed by the story: they must be shown NAKED, and drawn in any clothes is false; otherwise judge face, age, hair and build only)` : `${p.card.name}: ${lookOnly(p.look ?? "as their sheet")}`)).join(" | ") + (plan?.extras.length ? ` | Also meant to be there (no one in particular): ${plan.extras.join("; ").slice(0, 160)}` : "") + ` | NOBODY ELSE is meant to be in this picture: any other person makes this false.` };
    })();
    const faults = async (x: { data: string; mime: string; multi?: boolean }) => ((await gate(empty, x.data, x.mime, x.multi && multiRefs ? multiRefs.moment : seenAs, x.multi && multiRefs ? multiRefs.looks : looksNow, "", Math.min(30_000, 86_000 - (Date.now() - T0)))) ?? ["unchecked"]).filter((f) => VFAULTS.has(f)); // Venice's three pictures take longer to judge (live, 2026-11-25: 22 s ran out)
    let v = await venice(images, vp, Math.min(45_000, 85_000 - (Date.now() - T0)), multiRefs, leadBare);
    if (v) console.log(`picture: venice drew it with ${v.multi ? `${VENICE_MULTI} (${group.length} people, faces as references)` : VENICE_EDIT}`);
    if (v) after(() => chargeVenice());
    const first = v ? await faults(v) : [];
    // A first picture whose only faults are small ones (a corner watermark, a rendered look) is shown at once: a second
    // costs her half a minute more and is paid for (owner, 2026-12-02: "you made player wait so long for a fail load").
    const SMALL = ["photographic", "no_text"];
    if (v && first.length && first.every((f) => SMALL.includes(f))) console.log(`picture: venice shown with small faults (${first.join(", ")})`);
    else if (v && first.length) {
      console.log(`picture: venice failed the gate (${first.join(", ")}); once more`);
      const told = `THE LAST TRY FAILED THESE CHECKS, so make sure of them: ${first.map((f) => gateText(!!empty, doing, looksNow).match(new RegExp(`"${f}": ([^\\n]+)`))?.[1]?.slice(0, 160) ?? f).join(" ")} `;
      const again = Date.now() - T0 < 62_000 && (await veniceAllowed()) ? await venice(images, `${pov}${told}${vp.slice(pov.length)}`.slice(0, 1500), Math.min(30_000, 85_000 - (Date.now() - T0)), v.multi && multiRefs ? { images: multiRefs.images, prompt: `${pov}${told}${multiRefs.prompt.slice(pov.length)}`.slice(0, 2000) } : undefined, leadBare) : null;
      if (again) after(() => chargeVenice());
      // A second picture with no time left to check it is never shown (2026-12-03: one came at 88 s, was shown unchecked,
      // and she was in the gown the story had taken off).
      const second = again ? (Date.now() - T0 < 78_000 ? await faults(again) : ["unchecked"]) : [];
      v = again && !second.some((f) => HARD.includes(f)) ? again : first.some((f) => HARD.includes(f)) ? null : v;
      if (!v) console.log(`picture: venice failed again (${second.join(", ") || "no second picture"}); not shown`);
    }
    if (v) {
      console.log(`picture: made on venice, at ${Date.now() - T0} ms`);
      after(() => countPicture());
      return new Response(new Uint8Array(Buffer.from(v.data, "base64")), { headers: { "Content-Type": v.mime, "Cache-Control": "no-store", "X-Shot": shotKey, ...wear } });
    }
    return null;
  };
  // Naked figures the moment calls for (her magic's demon women) are drawn by Venice too: Gemini refuses them.
  const extrasBare = (plan?.extras ?? []).some((x) => BARE.test(x));
  if (madeUp && (bare.length || extrasBare)) { const r = await onVenice(); if (r) return r; }
  for (const model of MODELS) {
    if (Date.now() - T0 > 55_000) break; // no time left for another picture and its gate inside her wait
    try {
      const j = await gatewayNative<Reply>(`/models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: "user", parts: [...parts, { text: prompt + fix }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "16:9" } },
      }, Math.min(35_000, 80_000 - (Date.now() - T0)));
      const part = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data || p.inline_data?.data);
      const d = part?.inlineData ?? part?.inline_data;
      if (!d?.data) throw new Error("no image returned");
      const mime = (d as { mimeType?: string; mime_type?: string }).mimeType ?? (d as { mime_type?: string }).mime_type ?? "image/png";
      const made = Date.now() - T0;
      const failed = await gate(room, d.data, mime, momentLine, looks, wears, Math.min(40_000, 84_000 - (Date.now() - T0)));
      if (failed?.length) {
        console.log(`picture: ${model} refused by the gate (${failed.join(", ")}) at ${Date.now() - T0} ms`);
        if (failed.every((f) => MINOR.has(f)) && (!kept || failed.length < kept.failed.length)) kept = { data: d.data, mime, failed };
        // The next try is told what went wrong, in the gate's own words.
        fix = `\n\nTHE LAST TRY OF THIS PICTURE FAILED THESE CHECKS, so make sure of them: ${failed.map((f) => gateText(!!room, momentLine, looks, wears).match(new RegExp(`"${f}": ([^\\n]+)`))?.[1] ?? f).join(" ")}`;
        continue;
      }
      console.log(`picture: ${model} in ${made} ms${room ? ", in her room" : ", no room picture"}, ${sheetNo.size} sheet(s), ${plan ? "shot planned" : "no plan"}, ${failed ? "passed the gate" : "gate could not look"} at ${Date.now() - T0} ms`);
      after(() => countPicture());
      return new Response(new Uint8Array(Buffer.from(d.data, "base64")), { headers: { "Content-Type": mime, "Cache-Control": "no-store", ...wear } });
    } catch (e) {
      const why = (e as Error).message;
      console.error(`picture: ${model} failed:`, why.slice(0, 160));
      // Google's own filter refused the moment (owner, 2026-11-23, Miss Forcible bared in the garden: "Fix this!!! The
      // picture could not come???"). The next Google model refuses it too, so she is told at once, and told why.
      if (/IMAGE_SAFETY|PROHIBITED_CONTENT|prompt_blocked/i.test(why)) { refused = true; break; }
    }
  }
  if (!kept && madeUp && !tried) { const r = await onVenice(); if (r) return r; }
  // Refused by Google because Venice, which would draw it, has used today's allowance (owner's play, 2026-11-25: told
  // "will not draw this moment" when the truth was the day's count): she is told so.
  if (!kept && refused && capped) return NextResponse.json({ error: "capped", reason: "venice" }, { status: 429 });
  // Venice drew it but no drawing passed the check: not a refusal, so she is told to try again (owner's play, 2026-11-27
  // 21:23: "Why block again???" when the pictures had only come out wrong).
  if (!kept && refused && !tried) return NextResponse.json({ error: "refused" }, { status: 422 });
  if (kept) {
    console.log(`picture: shown with minor faults (${kept.failed.join(", ")}) at ${Date.now() - T0} ms`);
    after(() => countPicture());
    return new Response(new Uint8Array(Buffer.from(kept.data, "base64")), { headers: { "Content-Type": kept.mime, "Cache-Control": "no-store", ...wear } });
  }
  return NextResponse.json({ error: "no picture" }, { status: 502 });
}
