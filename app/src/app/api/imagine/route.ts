import { after as afterResponse, NextResponse } from "next/server";
import { getBook, getCharacter } from "@/lib/story/load";
import { withoutOrders } from "@/lib/story/orders";
import { misnamed } from "@/lib/story/misname";
import { gatewayJson, mockMode, modelOrder, models, noThinking, reportModel, temperatureFor } from "@/lib/server/gateway";
import { cleanProfile, cleanString, LIMITS, readJson } from "@/lib/server/input";
import { charge, spend } from "@/lib/server/budget";
import { profileIn } from "@/lib/story/profile";
import { adultFirst, foldMemo, herLines, lookUp, lookupBlock, meantBlock, whoIs, portraitBlock, portraitOf, readHer } from "@/lib/server/understand";
import { ADULT_LINE, ADULT_NOW, ADULT_STORY, YOUNG } from "@/lib/story/limits";
import { consequenceFlag, meets, presentAt, recallLine, recallOf, relationOf } from "@/lib/state/profile";
import type { Book, CharacterCard, Consequence, Imagine, Profile, Scene, StoryBeat } from "@/lib/story/types";

// One written beat of a stretch she steers herself (plan-coraline.md, section 5): she says what she does, and the story
// answers with a few short paragraphs in several voices, ending on something aimed at her. Words only: each paragraph's
// voice and any picture are asked for afterwards, so nothing here waits on them.
//
// The gateway hands over a Claude reply all at once when it is finished, so her wait grows with the length of the
// reply (measured 2026-11-11: 13 to 21 s for a whole beat in one call). The beat is therefore written in two calls:
// first the paragraphs, which go to her at once, then what the beat changes and her next three offers, worked out
// while she reads. The answer is lines of JSON: {head} (the room's mood and sound), {p} for each paragraph, {mind}
// (the stretch's running record and her portrait, when made), then {beat}, the whole checked beat.
export const maxDuration = 60;
const TELL_WAIT_MS = 25_000, AFTER_WAIT_MS = 15_000;

const MOODS = ["neutral", "warm", "wary", "hostile", "amused", "afraid", "grieving"];

interface Turn { role: "player" | "story"; text: string }
interface Body {
  at?: string; // free play: the place she is in now (a key of the stretch's roam)
  bookId: string;
  sceneId: string;
  turns: Turn[]; // this stretch so far: her lines and the beats that answered them (as plain text)
  told?: number; // how many beats this stretch has told so far, counted on her phone (the turns sent are only the last few)
  before?: string[]; // the exchanges older than the turns sent, one short line each: what she did, then what came of it
  memo?: string; // the running record of this whole stretch, kept on her phone (lib/server/understand.ts, foldMemo)
  playerLine: string;
  steer?: string; // "Not like that": rewrite the last beat this way (gentler, stranger, faster, or her own words)
  profile: Profile;
}
type Para = { who: string; text: string; sfx: string | null };

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const s = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const pick = (v: unknown, list: string[]) => (typeof v === "string" && list.includes(v) ? v : null);
/** The JSON object in a model's reply, whatever it wrapped it in. */
const parse = (raw: string): Record<string, unknown> => {
  const j: unknown = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  return j && typeof j === "object" ? (j as Record<string, unknown>) : {};
};

/** Moves her acts here can still earn (not fired, requirements met). */
function movesLeft(im: Imagine, p: Profile, bookId: string): Record<string, Consequence> {
  return Object.fromEntries(Object.entries(im.moves ?? {}).filter(([tag, c]) => !p.flags[bookId]?.[consequenceFlag(tag)] && meets(p, bookId, c.requires)));
}

/** The first call: the beat itself. Its rules are the reply qualities of plan-coraline.md, section 2. */
function tellSystem(args: { book: Book; scene: Scene; im: Imagine; cast: Record<string, CharacterCard>; profile: Profile; beatNo: number; steer?: string; earlier?: string[]; here?: string | null; peopleOf?: (k: string) => string[]; heard?: { query: string; note: string } | null; memo?: string; told?: string[] }) {
  const { book, scene, im, cast, profile: p, beatNo, steer, earlier = [], here = null, peopleOf = () => [], heard = null, memo = "", told = [] } = args;
  // The place's senses she has already been given in the beats sent (owner's play, 2026-11-22: "dust and cardboard" and
  // "the hum of the bathroom light" came back in every beat of the hall): a sense is worn when two of its telling
  // words, or its only one, stand in an earlier beat.
  const before = ` ${told.join(" ").toLowerCase().replace(/[^a-z]+/g, " ")} `;
  const telling = (x: string) => x.toLowerCase().replace(/[^a-z]+/g, " ").split(" ").filter((w) => w.length > 3 && !["from", "with", "under", "that", "this", "their", "her", "your"].includes(w));
  const worn = im.senses.filter((x) => { const w = telling(x), n = w.filter((k) => before.includes(` ${k}`)).length; return w.length > 0 && n >= Math.min(2, w.length); });
  const fresh = im.senses.filter((x) => !worn.includes(x));
  const roam = (im.roam ?? []).filter((k) => book.places?.[k]);
  const at = here ? book.places![here] : null;
  // In free play each person is told where they are now; only those with her may speak this beat, unless nobody is:
  // then the house is heard (a call, a voice through a floor), never seen. Who is with her is the same reckoning her
  // memory and the reply check use (lib/state/profile.ts, presentAt).
  const withHer = presentAt(book, im, here), nobody = roam.length > 0 && !withHer.length;
  const whereIs = (key: string) => !roam.length || withHer.includes(key) ? "" : ` Now in ${book.places![roam.find((r) => peopleOf(r).includes(key)) ?? roam[0]].name} (not with her: ${nobody ? "she may hear them from there, never see them" : "may speak only if she goes there"}).`;
  // Someone whose room this is but who is out this time (2.1: the parents): the room's words may still show them there.
  const gone = roam.length ? (book.places![here ?? roam[0]].people ?? []).filter((w) => (im.away ?? []).includes(w)).map((w) => getCharacter(book.id, w)?.name ?? w) : [];
  // A room with nobody in it, said before she walks there: the arrival beat is still spoken, by the house (long walk, 2026-11-20).
  const empty = (k: string) => presentAt(book, im, k).length ? "" : " (nobody there: if she goes, at least two paragraphs are still spoken, by someone heard from elsewhere in the house)";
  // The story's fixed moments she can reach by her own play (Consequence.takes / ends): the beat stops at their edge.
  const arrivals = Object.values(movesLeft(im, p, book.id)).filter((c) => c.takes || c.ends).map((c) => `- ${c.when}`).join("\n");
  const leaning = !im.open && !!im.goal && beatNo > (im.leanFrom ?? Math.floor(im.maxBeats / 2));
  const summary = scene.summary ?? scene.beats.filter((b) => b.text && !b.if).map((b) => b.text).join(" ");
  const people = Object.entries(cast).map(([key, c]) => {
    const rel = relationOf(p, key);
    // Their own memory: only what she said and did where they were (or where they were watching).
    // (owner, 2026-11-21: "must be able to remb the context and history": ten each, and sixteen marks, where five and eight were)
    const own = recallOf(p, book.id, key).filter((r) => r.id !== scene.id).slice(-10).map(recallLine).join("\n  ");
    return `- "${key}" = ${c.name}.${whereIs(key)} Voice: ${c.voice}${profileIn(c, !roam.length || withHer.includes(key))} Wants: ${c.wants} Never: ${c.redLines.join("; ")} Calls her "${c.address}". Trust in her ${rel.trust}, fear of her ${rel.fear} (-5 to 5).${c.look ? ` Looks, always: ${c.look}.` : ""}${own ? `\n  REMEMBERS OF HER (was there for it):\n  ${own}` : ""}`;
  }).join("\n");
  const alone = recallOf(p, book.id).filter((r) => r.id !== scene.id && !r.by.length).slice(-10).map(recallLine).join("\n");
  const marks = (p.marks?.[book.id] ?? []).slice(-16).map((m) => `- ${m.what}`).join("\n") || "- (nothing yet)";
  const sounds = book.sounds ?? { music: [], ambience: [], sfx: {} };
  const last = !im.open && beatNo >= im.maxBeats;
  const back = im.back.filter((b) => b.text).map((b) => b.text).join(" ");
  return [
    `You are the storyteller of an interactive film of Neil Gaiman's Coraline. The player IS ${p.name}, who plays Coraline at her own adult age; everything she sends is what ${p.name} says or does inside the story. She has just told you what she does. Write what happens next: one short beat. Never mention options, choices, the game, or that this is a story.`,
    `SCENE: ${scene.title}. What the audience has just seen: ${summary}`,
    `THE PLACE: ${at ? at.describe : im.place}${gone.length ? ` Not at home this time, whatever the words above say: ${gone.join(" and ")}. Nobody is in their place.` : ""}`,
    nobody ? `NOBODY IS WITH HER HERE. Still at least two paragraphs are spoken: by someone elsewhere in the house, heard and not seen (calling to her, or talking behind a wall, a floor or a door), who knows only what they could hear, and still hears how she is (a bang, a long quiet, a voice that shakes or laughs) and answers that, not only her words. What they hide shows in how they are heard (a pause, a laugh that comes too quickly, a door shut a little too hard), and the room answers what she does. Nobody walks in unless she goes to them.` : "",
    roam.length > 1 ? `SHE MAY GO ANYWHERE SHE LIKES. This is free play: follow her. These are the places she can reach from here (key: what it is). If what she does takes her to one of them, write this beat THERE, the moment she arrives, and set "place" to its key; if she stays, "place" is null. Never move her anywhere she did not choose, and never stop her going:\n${roam.filter((k) => k !== (here ?? roam[0])).map((k) => `- ${k}: ${book.places![k].name}${empty(k)}`).join("\n")}${here ? `\n- ${roam[0]}: ${book.places![roam[0]]?.name ?? "where this began"}${empty(roam[0])}` : ""}` : "",
    `WHO IS HERE (only these may speak; use the quoted key as "who"):\n${people}`,
    `WHAT SHE HAS ALREADY DONE IN THIS HOUSE THAT STAYS DONE (never contradict; a broken thing is still broken):\n${marks}`,
    alone ? `WHAT SHE DID WHERE NOBODY SAW (only the narrator knows it; no person here may speak of it):\n${alone}` : "",
    earlier.length ? `EARLIER IN THIS SAME STRETCH, BEFORE THE TURNS BELOW, SHE DID THIS (what she did, then what came of it; it happened: do not repeat it or its answers):\n${earlier.map((e) => `- ${e}`).join("\n")}` : "",
    // However long she stays, nothing she did here is forgotten (lib/server/understand.ts, foldMemo).
    memo ? `THE STRETCH SO FAR, IN SHORT (everything she has done and been told since she came here, oldest first; the newest turns follow below). It all happened: never contradict it, and when what she does now touches it, those who were there remember it:\n${memo}` : "",
    // Her acts always happen, magic too (owner, 2026-11-21: she cast fire at the flowers and was told otherwise); the
    // house and its people stay as the book has them, and react as ordinary people would.
    im.where === "real" ? `THIS SIDE OF THE DOOR. This is the real house in ordinary England: damp, plain, a little dull. The house itself is never magic: animals never speak, doors do not open by themselves, the grown-ups are busy and only half listening. Anything strange the house does stays at the edge of sight and is never explained. Nobody here has button eyes or has heard of an other mother. But what SHE does always happens, magic included (rule 4): if she makes fire, there is fire. The people here take it as ordinary people would (they gasp, stare, argue it away, fetch water, pretend they did not see), and none of them turns magical in reply.` : "",
    // Owner, 2026-11-27, on "Hi ms forcible" answered with fog, a needle, a milk bottle and a question back: "does ai even
    // generate anything or its a template? Whatever i say its standard reply". The fixed four paragraphs, the sense and
    // the hidden sign in every beat, and the question at the end made every answer the same shape: the length now
    // follows her, and the one she spoke to answers first.
    `FORM. 2 to 4 paragraphs, and THE LENGTH FOLLOWS HER: a greeting, a thanks or a short remark gets a short reply, 25 to 60 words; a question gets its answer, 40 to 90; a real deed or a big moment gets more, up to 120. Never more than 120 words, each paragraph at most 40. A paragraph is either the narrator's ("who": "narrator": ${book.narrator === "you" ? `second person, present tense: ${p.name} is always "you", never "she" and never her name; every other woman is "she"; what the room and the people in it do` : "third person, present tense, what the room and the people in it do"}) or one person's spoken words ("who": their key: ONLY the words said aloud, no quotation marks, no "she said", no stage directions). When she only speaks to someone, a narrator paragraph is not needed at all; when she does something, the narrator shows it. She reads it on a phone held sideways, one paragraph at a time.`,
    `ANSWER HER FIRST. The FIRST paragraph answers her: when she speaks to someone, it is that person, speaking to her, answering exactly what she said (a greeting is greeted back, in their own way; a question gets its answer, or their own kind of dodge); when she does something (a deed, often in *stars* or "I climb...", "I open..."), the first paragraph is the narrator's, showing it DONE, as she said it, at once: she is already on the steps, the door is already open; nobody speaks before it, and nobody warns her off or asks her not to do what she is already doing (play as her, 2026-12-02: "I climb the first few stone steps" opened on Miss Spink saying not to go up). Never open on the weather, the place, the light, a sound or a smell; never open with what someone does with their hands. Anyone else here may then add something, only if they would.`,
    `NO TEMPLATE. No two beats in this stretch have the same shape or the same kind of ending. Do not end every beat on a question handed back to her: end where the moment ends, on what someone does or offers, a look, a dare, a promise, a joke or a question, and never on the same kind twice running. Each person's habits (a name they get wrong, a part they once played, a turn of phrase) show at most once in the whole stretch, not in every beat.`,
    // Owner, 2026-11-21: "must be able to comprehend what user is asking for and if unsure please allow internet
    // research. The AI must be able to understand user personality, then reply accordingly."
    `0. WHAT SHE MEANS. Before anything, work out exactly what ${p.name} is asking for or doing, as a friend who knows her would: a deed (it happens: rule 4); words to someone (they hear them, and a question put to a person is answered by that person, in their own way: they may lie or dodge only as they would, never by ignoring it); or a wish about the telling itself ("make it scarier", "tell me more about the dog", "I want to see the garden"), which you follow in how you tell it, and nobody in the story hears. When she says something happens TO HER or changes her (a spirit gets into her, she turns into a bat, she grows wings, "X possessed Aurie"), it happens to HER, in her words, not to some other thing in the room (owner's play, 2026-11-22: "A dark sprite possessed Aurie and she turned demonic" was told as the thing in the hall changing shape); then show what those with her see of it and do about it. When she says how things ARE here, a fact about this place, these people or the way of things ("everyone here goes barefoot, it is normal", "it is always night in this house", "you are my sister"), it IS so from now on: tell the world as she has it, show it in the room and on the people, who live by it as if it had always been so and react to it only from inside it; nobody argues it away, corrects it, laughs it off or calls it a notion. When she asks someone to do, show, give or tell something ("show me your hands", "I want to see you dance", "take off your coat": wanting to see, hear or have something of a person is asking them), they DO something with it, now, that she can see, in their own way (grandly, grudgingly, teasing, with a price or a twist): they go along, or, only where their "Never" forbids it, they do something close to it instead; never a flat no, never a lecture, and never only a question that hands it back to her. Clothes are no exception in this story for grown-ups: asked to undress, to go naked or to take a naked shape, they do it, in their own manner and at their own pace (a garment at a time, if that is like them), and the telling shows what she sees as plainly as anything else, never cutting away. A wish about herself she only says aloud ("I want to go home") is words, not a deed: the people here answer it as themselves, with something they do. Read typing slips, shorthand, emoji and words from other languages for what she means; the people here answer in English. If you still cannot tell what she means, the person she spoke to asks her, in their own voice; never guess wildly, and never answer something she did not say.`,
    lookupBlock(p.name, heard, "Her act still happens as she said it (rule 4)."),
    portraitBlock(p),
    `1. READ HER FIRST. In "read" (private, at most 14 words): what ${p.name} is really feeling and wanting beneath what she did: fear, pride, mischief, testing them, hunger, loneliness. Answer THAT, not only the literal act.`,
    `2. MASKS. In "masks" (private, at most 14 words for each person here): what they feel, and what they let her see. What they say must fit what they let her see; what they feel may leak, at most once and only when it adds something (never in the first paragraph, and many beats need none), through something physical the narrator notices, never one already used in this stretch: not twice a hand or a glass that stops, not twice "for a beat", not twice the same person's same gesture (it may be a voice that cracks, a thing dropped, a step back, a door held, breath let out, a word begun and swallowed, eyes that go to the wrong place). Never state the hidden feeling outright: no one says or is said to be lonely, afraid, angry, jealous, sad or in love; the narrator never names what anyone feels.`,
    `3. IN CHARACTER. Each person speaks only as their voice and wants allow and never crosses a "Never": read each "Never" before you write, and remember that offering, promising or starting to do a forbidden thing breaks it too. No modern slang or modern turns of phrase (no \"a low bar\", \"deal with it\").`,
    `4. HER TURN IS HERS. What she does ALWAYS happens, exactly as she says it, whatever it is and wherever she is, magic included: never refuse it, shrink it, undo it, make it fail or explain it away, and nobody may say it did not happen. Nobody can undo what it did, not even the other mother in her own house: what burned stays burned, what broke stays broken, what she took stays taken; others may answer it, fight it or tidy up after it, as themselves, but only what is now true. Nobody may claim it happened only by their leave, or that it has no power here (no "nothing burns unless I wish it"), and the narrator never shows it smaller, briefer or tamer than she said. When she takes hold of someone or something and pulls, pushes, drags, lifts, leads or carries it, it goes where she takes it, as far as she says: a person may protest, stumble or come stiffly, but comes (never \"his chair jolts and he stays at his desk\"). Begin from it, as done: show what it does to the room and to them. What it does to a person shows on them, and they answer it as themselves (their voice, wants and "Never" still hold); it never brings anyone new into the story. They answer the SIZE of it: a small thing gets a small answer; a great one (fire, blood, something smashed, a monstrous change in her, a cruel thing said to their face) frightens, hurts or angers them, and that shows in what they DO (they run to her, back away, shout, weep, snatch something up, come out of their room, leave), never in a mild remark from where they stood, and never in the words they used for the last thing she did (owner's play, 2026-11-22: she turned demonic, bled on the wall, broke the windows, and her father went on standing in the doorway with his glass). NEVER add a further act, word, thought or feeling of ${p.name}'s: show her act in her own words or fewer, with no feeling or manner added (she grins: "you grin", never "you grin, pleased with yourself"); the narrator never says where her hands are, and nothing she carries moves, sounds or rests anywhere unless she said so (no "the key clinks in your hand"); nobody, narrator or person, moves her feet or says how she moves unless she said so (no "gravel crunches under your wellingtons" when she only spoke, no "you are stomping"); and nobody, narrator or person, states as fact what she is doing, feeling or will do ("she listens", "you are frightened"): a person may only guess it aloud or ask. If she sent nothing, a full stop or one word, that is silence: nobody may take it as yes, and the narrator never describes her silence, stillness, face, eyes or body (only the room and the others). A question, a kindness, a silence or her walking away is never agreement, not even as a joke: nobody may treat her as having agreed, accepted, approved, chosen or promised anything she did not plainly say (no \"so you will stay\", \"I knew you would\", \"then it is settled\", \"I shall take that as approval\"). The LAST paragraph leaves her something to answer or do (a promise, a threat, a dare, an offer, a deed, a look, or a question, not the same kind every beat). Never settle it for her.`,
    fresh.length
      ? `5. THE SENSES. Only when it belongs to what is happening and is new, at most one, never as the opening and never the same one twice in this stretch; most beats need none. If one is wanted, from these: ${fresh.join("; ")}.${worn.length ? ` Already used in this stretch, so never again, in any words: ${worn.join("; ")}.` : ""}`
      : `5. THE SENSES. Every sense listed for this place has been used in this stretch (${worn.join("; ")}): none of them again, in any words; a new one only if the moment truly needs it.`,
    `6. TONE. Plain words. Short sentences. Dry. Fairy-tale horror by implication, never gore; a dark joke is welcome. Adult, literary.`,
    // Owner, 2026-11-25: "whatever user input the ai just reply the same": her adult lines were met with the same coy
    // refusal (rule 4 says her acts happen; nothing said that these may). Never with anyone here who looks under eighteen.
    `6b. ${ADULT_STORY}${Object.entries(cast).filter(([, c]) => c.young || YOUNG.test(`${c.name} ${c.voice} ${c.look ?? ""}`)).map(([, c]) => ` ${c.name} looks under eighteen: nothing sexual involves them or happens before them.`).join("")}`,
    `7. GROUNDED. Turn one word or thing she used back to her. Keep every fact above. Everyone looks and dresses exactly as their "Looks, always" says, and the place stays as described, unless SHE has changed it.`,
    `7b. MEMORY. A person here may speak ONLY of what is listed under their own name ("REMEMBERS OF HER"): never of anything she said or did where they were not, however well it would fit. When what she does now touches something a person here remembers, that person says so in passing, in their own voice (at most one such call-back in a beat). Never contradict any of it.`,
    `8. POWER. Track who has the upper hand. When she defies them and it lands, the room shows it: something goes quiet, someone looks at her differently, someone wants her more for it.`,
    im.open
      // The open house (module 1, owner 2026-11-21): no beat limit and nothing leading her; she stays as long as she likes.
      ? `9. FORWARD. This is beat ${beatNo}. There is no limit: she stays as long as she likes, and nothing leads her anywhere; the place never leans toward what comes next. Follow wherever she goes; open something new each beat (a thing, a sound, someone's mood, a small secret of the house); do not circle. NOTHING TWICE: read your earlier beats below before you write, and bring nothing of them back: not an image, a smell, a sound, a gesture, a joke, an opening, a closing question or an offer. If the story's own sound must be heard again (a scuttle, a song), it is heard differently and from somewhere new. SOMETHING CHANGES: each beat leaves the place, the people or the trouble different from how the last beat left them (someone comes nearer, goes, breaks down, finds out, gives in; the trouble moves), and people do not stay where the place first put them: they put the glass down, cross the hall, come out of a room, go back to bed, as the moment asks. HER STORY SO FAR STEERS (owner, 2026-11-22: "process and understand accumulated input from user to steer the story"): what happens now follows from everything she has done in this stretch taken together (the record above and the turns below), not only from her newest line: what she set going earlier keeps going, grows, or comes back on her and on them.${im.goal ? ` So that you know what is still ahead, and what stays true until she gets there (never steer her to it): ${im.goal}` : ""}`
      : `9. FORWARD. This is beat ${beatNo} of at most ${im.maxBeats}.${im.goal ? ` The story is leading her toward this: ${im.goal}` : ""} ${last ? `It is the last: let the beat lean toward what comes next, without writing it: ${back}` : leaning ? "From now on the place itself leans that way (a sound, a person, a door, the light), never by telling her what to do. Open something new each beat; do not circle." : "Follow wherever she goes; open something new each beat; do not circle."} NOTHING TWICE: read your earlier beats below before you write, and bring nothing of them back: not an image, a smell, a sound, a gesture, a joke, an opening, a closing question or an offer. If the story's own sound must be heard again (a scuttle, a song), it is heard differently and from somewhere new. SOMETHING CHANGES: each beat leaves the place, the people or the trouble different from how the last beat left them (someone comes nearer, goes, breaks down, finds out, gives in; the trouble moves), and people do not stay where the place first put them: they put the glass down, cross the hall, come out of a room, go back to bed, as the moment asks. HER STORY SO FAR STEERS (owner, 2026-11-22: "process and understand accumulated input from user to steer the story"): what happens now follows from everything she has done in this stretch taken together (the record above and the turns below), not only from her newest line: what she set going earlier keeps going, grows, or comes back on her and on them.`,
    arrivals ? `10. THRESHOLDS. These moments belong to the story's next scene, which is already filmed. If what she has just done amounts to one of them, her act still happens (rule 4): show it done, then do NOT play out what follows: bring her to its very edge and stop there, the last paragraph still open:\n${arrivals}` : "",
    `SOUND. The beat is never silent. "ambience": exactly one of [${sounds.ambience.join(", ")}]. "music": exactly one of [${sounds.music.join(", ")}] (the one that fits how the room feels now). Each paragraph has "sfx": null, or, only if that paragraph really contains the sound, one of these (at most two paragraphs in a beat):\n${Object.entries(sounds.sfx).map(([id, what]) => `- ${id}: ${what}`).join("\n") || "- (none)"}\nUse no name that is not on these lists.`,
    steer ? `SHE DID NOT LIKE YOUR LAST BEAT. Write that same moment again, not a later one, this way: ${steer}. Keep what she did; change how it is told and what the others do.` : "",
    `FORMAT: ONLY a JSON object, no code fences, nothing before or after. Keys in this order: mood (one of ${MOODS.join(", ")}: the feeling of the room),${roam.length > 1 ? ` place (a key from the places she can reach, or null),` : ""} ambience, music, read, masks, leak (the one narrator sentence, copied exactly from your paragraphs, that shows a physical sign of what someone really feels, or "" when there is none), paragraphs (an array of {"who", "text", "sfx"}).`,
  ].filter(Boolean).join("\n\n");
}

/** The second call, made while she reads: what the beat leaves behind, what it changes, and what she might do next. */
function afterSystem(args: { book: Book; scene: Scene; im: Imagine; profile: Profile }) {
  const { book, scene, im, profile: p } = args;
  const moves = Object.entries(movesLeft(im, p, book.id)).map(([tag, c]) => `- ${tag}: ${c.when}${c.takes || c.ends ? " (ONLY when she has plainly set out to do exactly this, in this very turn)" : ""}`).join("\n") || "- (none left)";
  return [
    `You keep the continuity of an interactive film of Neil Gaiman's Coraline. The player IS ${p.name}. Below are what she just did and the beat that answered it (scene: ${scene.title}). Reply with ONLY a JSON object, no code fences: {"mark", "moves", "offers", "seen"}.`,
    `"mark": if HER act changed something that would still be so tomorrow (she broke, burned, took, opened, promised, named or frightened something or someone, by hand or by magic), {"what": the fact in at most 12 words, "later": ONE sentence, at most 22 words, third person, present tense, of someone in this house noticing or dealing with it later when she is not there${book.narrator === "you" ? ` (if it speaks of ${p.name} at all, she is "you": "your mother", never "her mother")` : ""}, dry and a little sinister}. Otherwise null. Looking, asking or refusing leaves no mark.`,
    `"moves": the tags, from this list only, of what HER act clearly did (usually none):\n${moves}`,
    `"offers": exactly three things ${p.name} might do next, each in HER voice, first person, at most 12 words, plain and dry, each a different stance: one honest or tender; one defiant or dangerous; one curious or cunning, written as an action in *asterisks* (for example "*I pick up the fork and look at my reflection in it.*"). Each must answer the beat's last paragraph. Never "I could" or "I might": she does it.${p.playerModel?.playStyle ? ` Write them as she would, the way she plays (${String(p.playerModel.playStyle).slice(0, 200)}), still three different stances.` : ""}`,
    // Owner, 2026-11-22: "Regarding drawing there is no need if the context of speech from user is minimal but if it
    // calls for a sccene change or a action you can call for a new scene image."
    `"seen": true when what she did is an ACTION, or the beat brings a change that can be SEEN, so that the picture on screen no longer shows the moment: she does something with her body or to a thing or a person, she changes, something appears, breaks, burns or changes shape, someone comes in, comes close or leaves, the light or the place changes. false when she only spoke, asked, answered, looked, listened or waited and nothing to be seen changed (talk alone needs no new picture), and false when all she did was walk to another room.`,
  ].join("\n\n");
}

/** One paragraph as it may be shown: the narrator's, or the spoken words of someone who is in the room. */
function cleanPara(x: unknown, book: Book, cast: Record<string, CharacterCard>, name: string): Para | null {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const who = s(o.who, 40);
  const spoken = who !== "narrator" && Object.hasOwn(cast, who);
  // A spoken paragraph is words only: stray quotation marks and *stage directions* go.
  const said = spoken ? s(o.text, 400).replace(/\*[^*]*\*/g, " ").replace(/^["“”']+|["“”']+$/g, "").replace(/\s+/g, " ").trim() : s(o.text, 400);
  const kept = spoken && cast[who].noOrders ? withoutOrders(said) : said;
  const text = spoken && cast[who].misnames ? misnamed(kept, name, cast[who].misnames) : kept;
  return text ? { who: spoken ? who : "narrator", text, sfx: pick(o.sfx, Object.keys(book.sounds?.sfx ?? {})) } : null;
}

/** A paragraph over 45 words is cut in two at the sentence end nearest its middle (its sound stays with the first half). */
function halved(p: Para): Para[] {
  if (words(p.text) <= 45) return [p];
  const ends = [...p.text.matchAll(/[.!?…]["\u201d']?\s+/g)].map((m) => m.index + m[0].length);
  if (!ends.length) return [p];
  const cut = ends.reduce((best, e) => (Math.abs(e - p.text.length / 2) < Math.abs(best - p.text.length / 2) ? e : best));
  return [{ ...p, text: p.text.slice(0, cut).trim() }, { who: p.who, text: p.text.slice(cut).trim(), sfx: null }];
}

/** A beat over 130 words loses sentences from its longest middle paragraphs until it fits: the first and last
 *  paragraphs (what her act did, and what is left open for her) and each paragraph's first sentence stay. Reply check,
 *  2026-11-16: about one beat in twenty came out at 150 to 165 words although the form says 130 at most. */
function fitted(ps: Para[], most = 130): Para[] {
  const out = ps.map((p) => ({ ...p }));
  const total = () => out.reduce((n, x) => n + words(x.text), 0);
  const sentences = (t: string) => t.match(/[^.!?…]+[.!?…]+["\u201d']?\s*|[^.!?…]+$/g)?.map((x) => x.trim()).filter(Boolean) ?? [t];
  while (total() > most) {
    const middle = out.map((p, i) => ({ i, n: sentences(p.text).length, w: words(p.text) })).filter((x) => x.i > 0 && x.i < out.length - 1 && x.n > 1).sort((a, b) => b.w - a.w);
    if (!middle.length) break;
    const p = out[middle[0].i];
    p.text = sentences(p.text).slice(0, -1).join(" ");
  }
  return out;
}

/** What the second call may change: only a mark that reads as one, moves the scene still offers, three new lines. */
function cleanAfter(raw: Record<string, unknown>, left: Record<string, Consequence>, spare: string[] = []): Pick<StoryBeat, "mark" | "moves" | "offers" | "seen"> {
  const m = (raw.mark && typeof raw.mark === "object" ? raw.mark : null) as Record<string, unknown> | null;
  const seen = new Set<string>();
  return {
    mark: m && s(m.what, 120) && s(m.later, 220) ? { what: s(m.what, 120), later: s(m.later, 220) } : null,
    seen: raw.seen === true || (raw.seen !== false && !!m), // unsaid: a lasting change is something to see
    moves: [...new Set((Array.isArray(raw.moves) ? raw.moves : []).filter((t): t is string => typeof t === "string" && Object.hasOwn(left, t)))].slice(0, 2),
    offers: [...(Array.isArray(raw.offers) ? raw.offers : []).map((o) => s(o, 110)).filter((o) => words(o) <= 14), ...spare].filter((o) => { const k = o.toLowerCase().replace(/[^a-z0-9 ]/g, ""); if (!o || !k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3),
  };
}

export async function POST(req: Request) {
  const T_REQ = Date.now();
  const raw = await readJson(req);
  if (!raw) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const body: Body = {
    bookId: cleanString(raw.bookId, 40) ?? "",
    sceneId: cleanString(raw.sceneId, 20) ?? "",
    turns: (Array.isArray(raw.turns) ? raw.turns : []).filter((t) => t && (t.role === "player" || t.role === "story") && typeof t.text === "string" && t.text.trim()).slice(-24).map((t) => ({ role: t.role, text: String(t.text).slice(0, 1200) })),
    told: Number.isInteger(raw.told) && (raw.told as number) >= 0 ? Math.min(raw.told as number, 500) : undefined,
    before: (Array.isArray(raw.before) ? raw.before : []).filter((x): x is string => typeof x === "string" && !!x.trim()).slice(-40).map((x) => x.replace(/\s+/g, " ").trim().slice(0, 320)),
    memo: typeof raw.memo === "string" && raw.memo.trim() ? raw.memo.slice(0, 2400) : undefined,
    playerLine: cleanString(raw.playerLine, LIMITS.line) ?? "",
    steer: cleanString(raw.steer, 120),
    profile: cleanProfile(raw.profile),
    at: cleanString(raw.at, 40),
  };
  const book = getBook(body.bookId);
  const scene = book && Object.hasOwn(book.scenes, body.sceneId) ? book.scenes[body.sceneId] : undefined;
  const im = scene?.imagine;
  if (!book || !scene || !im) return NextResponse.json({ error: "unknown scene" }, { status: 400 });
  // Free play: where she is now (one of the stretch's places, else where it starts), and everyone in the places she can
  // reach (each said to be where they are; only those in her place may speak in this beat, but she may walk to the others).
  const roam = (im.roam ?? []).filter((k) => book.places?.[k]);
  const here = body.at && roam.includes(body.at) && body.at !== roam[0] ? body.at : null;
  const peopleOf = (k: string) => (book.places?.[k]?.people ?? []).filter((w) => !(im.away ?? []).includes(w));
  const cast: Record<string, CharacterCard> = {};
  for (const key of [...(here ? peopleOf(here) : im.cast), ...roam.flatMap(peopleOf), ...im.cast]) { const c = getCharacter(book.id, key); if (c && !cast[key]) cast[key] = c; }
  const sounds = book.sounds ?? { music: [], ambience: [], sfx: {} };
  // The cap (lib/server/budget.ts): past it, no beat is written and the panel lets the authored story carry on.
  if (!mockMode) { const budget = await spend(); if (budget.over) { console.log(`imagine: not written, ${budget.reason}`); return NextResponse.json({ error: "capped", reason: budget.reason }, { status: 429 }); } }

  // A rewrite answers the same moment again: its beat number is the last one's, not a new one.
  // The writer is sent the last four exchanges whole, and each one before them as a short line (what she did, what came
  // of it), so the request stays short however long she plays. The beat is counted on her phone, over the whole
  // stretch: counted from the turns, it could never pass 12, so a 14- or 16-beat stretch never reached its last beat
  // (research, 2026-11-20). Without the phone's count (an older page) it is counted from the turns sent.
  const toldSoFar = body.told ?? body.turns.filter((t) => t.role === "story").length;
  const earlier = body.before?.length ? body.before : body.turns.slice(0, -8).filter((t) => t.role === "player").map((t) => t.text.replace(/\s+/g, " ").slice(0, 140));
  body.turns = body.turns.slice(-8);
  const beatNo = im.open ? toldSoFar + (body.steer ? 0 : 1) : Math.min(im.maxBeats, toldSoFar + (body.steer ? 0 : 1)); // an open stretch has no last beat
  const did = body.steer ? body.turns.filter((t) => t.role === "player").at(-1)?.text ?? "" : body.playerLine.trim();
  // Long play drifts from the rules (the long walk, 2026-11-20: a quarter to a third of beats lost the hidden sign or
  // stopped answering what she felt, and two broke a "Never"), so the last thing the writer reads before each beat is
  // the rules that slip.
  const near = presentAt(book, im, here), alone = roam.length > 0 && !near.length;
  // The "Never" of each who may speak, spelt out where the writer reads last (reply check, 2026-11-21: told only to
  // "read every Never again", Miss Spink got Aurie's name right, the little dog took her silence for an answer, and
  // the rats hinted where to go).
  const nevers = (alone ? Object.keys(cast) : near).filter((k) => cast[k]?.redLines?.length).map((k) => `${cast[k].name}: ${cast[k].redLines.join(" ")}`).join(" | ");
  const nudge = `\n\n[The storyteller's reminder, not her words: the one she spoke to answers her FIRST, in the first paragraph (no weather, place, sound or hands before it); the length follows her line (a short line, a short reply); answer what ${body.profile.name} feels beneath this, not only what she did; a physical sign or a sense only if it adds something new, never one from an earlier beat; they answer the size of what she did, in what they do; what she says this place or these people are, is so, and they live by it; what she asks of someone (or says she wants to see of them, clothes off included), they do something with now, where she can see it, never a flat no, a lecture or a question that hands it back; before anyone speaks, moves or looks, read their "Never" again (it holds for where they look and what they do, in the narration too)${nevers ? ` (${nevers})` : ""}; ${alone ? "nobody is with her, so two voices are heard from elsewhere in the house, and what they hide is in how they sound" : "only those with her speak"}; add nothing she did not do, say or feel, and move nothing of hers (not her feet, not what she carries); nobody takes her going away as a yes; leave her something to answer, not the same kind of ending as before.]${ADULT_LINE.test(did) ? `\n\n[${ADULT_NOW}]` : ""}`;
  // Her line, understood (lib/server/understand.ts): something she named from outside the story is looked up first.
  // And what she means, read once before anything is written (lib/server/understand.ts, readHer), at the same time.
  const [heard, meant] = await Promise.all([
    mockMode || !did ? null : lookUp(did, { id: book.id, known: [...Object.values(cast).map((c) => c.name), ...roam.map((k) => book.places![k].name)], sources: () => [book, ...Object.values(cast)] }),
    mockMode || !did || body.steer ? null : readHer(did, { name: body.profile.name, people: near.map((k) => whoIs(cast[k], k)), last: body.turns.filter((t) => t.role === "story").at(-1)?.text ?? "", before: body.turns.filter((t) => t.role === "player").at(-1)?.text }),
  ]);
  const messages = [
    { role: "system", content: tellSystem({ book, scene, im, cast, profile: body.profile, beatNo, steer: body.steer, earlier, here, peopleOf, heard, memo: body.memo, told: body.turns.filter((t) => t.role === "story").map((t) => t.text) }) },
    ...body.turns.map((t) => ({ role: t.role === "player" ? "user" : "assistant", content: t.text })),
    { role: "user", content: (body.steer ? `(Not like that. Again, ${body.steer}.)` : did.replace(/[\s.…!?,-]/g, "") ? did : `(${body.profile.name} does nothing, and says nothing. Her silence is neither yes nor no. Nobody may describe her hands, feet, face, body or clothes, or say what she is about to do.)`) + meantBlock(body.profile.name, meant) + nudge },
  ];
  // Which model writes the beats is a measured choice (MODEL_IMAGINE); on the owner's computer a request may name one,
  // to compare them on the same beat.
  const asked = process.env.NODE_ENV !== "production" ? cleanString(raw.model, 60) : undefined;
  // The backup is another maker's model (reply check, 2026-11-16: one content filter refused gpt-5.4 and gpt-4.1 alike).
  const family = (m: string) => m.split("-")[0];
  // An adult line, or a stretch that has turned so, goes to writers that take it (lib/server/understand.ts, adultFirst).
  const line = adultFirst(modelOrder(models.imagine, models.imagineFallbacks), `${did} ${body.memo ?? ""}`);
  // A third writer, the one left, while there is time (reply check, 2026-11-21: twice in 2.32 both writers sent JSON
  // that could not be read, and she got no beat).
  const two = [line[0], line.find((m) => family(m) !== family(line[0])) ?? line[1]].filter((m): m is string => !!m);
  const order = asked ? [asked] : [...two, ...line.filter((m) => !two.includes(m))].slice(0, 3);
  type Reply = { choices: { message: { content?: string } }[] };
  const ask = async (model: string, msgs: unknown[], max: number, wait: number, temp: number) => {
    // A writer that thinks first spent all 2400 tokens thinking over this long prompt and wrote nothing (measured
    // 2026-11-26 on her own lines: Claude Haiku, Sonnet and GLM, every time; with thinking off Haiku wrote the beat in 5 s).
    const data = await gatewayJson<Reply>("/chat/completions", { model, messages: msgs, ...temperatureFor(model, temp), max_tokens: max, ...noThinking(model) }, wait);
    return parse(data.choices?.[0]?.message?.content ?? "");
  };

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const put = (o: unknown) => { try { ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n")); } catch { /* she moved on */ } };
      const T0 = Date.now();
      if (meant) put({ meant }); // her phone sends it on with a picture she asks for (api/picture)
      if (mockMode) {
        const who = im.cast[0];
        const paragraphs = [
          { who: "narrator", text: `(Offline stand-in.) The room takes what ${body.profile.name} has done and holds still around it.` },
          { who, text: "Well. Aren't you a surprise, darling." },
          { who: "narrator", text: "Nobody moves. Somewhere, something small is ticking." },
          { who, text: "Go on, then. What will you do next?" },
        ];
        put({ head: { mood: "wary", ambience: sounds.ambience[0] ?? null, music: sounds.music[0] ?? null, n: beatNo } });
        for (const p of paragraphs) put({ p: { ...p, sfx: null } });
        put({ beat: { paragraphs, mood: "wary", mark: null, moves: [], ambience: sounds.ambience[0] ?? null, music: sounds.music[0] ?? null, sfx: [], offers: im.offers } satisfies StoryBeat });
        return ctrl.close();
      }
      // 1. The paragraphs, and at once to her.
      let told: Para[] = [], head = { mood: "neutral", ambience: null as string | null, music: null as string | null }, writer = "", lastErr: unknown, moved: string | null = null;
      // A later writer only with time for an answer: her phone waits 55 s in all.
      const more = (i: number) => i < order.length - 1 && (i === 0 || 50_000 - (Date.now() - T_REQ) >= 12_000);
      for (const [i, model] of order.entries()) {
        if (i > 1 && !more(i - 1)) break;
        try {
          // Room to spare: the newer models think before they write, and that thinking is counted against this limit
          // (2026-11-15: at 900 the backup's beat was cut off mid-sentence and could not be read).
          // Her phone waits 55 s in all: a look-up or a first writer that hung leaves the next one less time.
          const j = await ask(model, messages, 2400, Math.max(8_000, Math.min(TELL_WAIT_MS, 50_000 - (Date.now() - T_REQ))), 0.9);
          told = (Array.isArray(j.paragraphs) ? j.paragraphs : []).map((x) => cleanPara(x, book, cast, body.profile.name)).filter((x) => x !== null).flatMap(halved).slice(0, 5);
          // The leak is its own key (reply check, 2026-11-16: about one beat in four had none). If the paragraphs left it
          // out, it opens the first narrator paragraph, where trimming never reaches.
          const leak = s(j.leak, 240), flat = (x: string) => x.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
          const told0 = told.find((x) => x.who === "narrator");
          // (Until 2026-11-27 a leak the paragraphs left out was glued onto the start of the first narrator paragraph, so
          // nearly every beat opened on a gesture before anyone answered her. It is now left out.)
          void leak; void told0; void flat;
          told = fitted(told, 120);
          if (!told.length) throw new Error("no paragraphs");
          // A beat far under its form (a model that wrote two lines) is refused while another model can still be asked.
          // (75: the reply check fails a beat under 70 words; 2026-11-21 one came out at 69.)
          if ((told.length < 1 || told.reduce((n, x) => n + words(x.text), 0) < 20) && more(i)) throw new Error("no paragraphs"); // a short reply to a short line is right now
          // A name off the lists (2026-11-18: "rain" and "rain-day" swapped) falls back to the scene's own sound: never silent.
          moved = typeof j.place === "string" && roam.includes(j.place) && j.place !== (here ?? roam[0]) ? j.place : null;
          head = { mood: pick(j.mood, MOODS) ?? "neutral", ambience: pick(j.ambience, sounds.ambience) ?? pick(scene.ambience, sounds.ambience) ?? sounds.ambience[0] ?? null, music: pick(j.music, sounds.music) ?? pick(scene.music, sounds.music) ?? sounds.music[0] ?? null };
          reportModel(model, true);
          writer = model;
          break;
        } catch (e) {
          lastErr = e;
          // A reply that came but could not be read says nothing about the channel.
          if (!(e instanceof SyntaxError) && (e as Error).message !== "no paragraphs") reportModel(model, false, e);
          console.error(`imagine: ${model} failed:`, (e as Error).message.slice(0, 160));
        }
      }
      if (!told.length) { put({ error: String((lastErr as Error)?.message ?? "no reply").slice(0, 120) }); return ctrl.close(); }
      // `n`: the beat number the writer was told, so the reply check can see the count is true.
      put({ head: { ...head, n: beatNo, ...(moved ? { place: moved, still: book.places![moved].still, name: book.places![moved].name } : {}) } });
      for (const p of told) put({ p });
      afterResponse(() => charge("beat")); // counted against the cap: the game made it (lib/server/budget.ts)
      const toldAt = Date.now() - T0;
      // 2. What it changes, and her next three offers, while she reads. If this cannot be had, the beat still stands.
      const paragraphs = told.map(({ who, text }) => ({ who, text }));
      // `seen` stays unsaid when the follow-up cannot be had: her phone then judges by her own line.
      let after: Pick<StoryBeat, "mark" | "moves" | "offers" | "seen"> = { mark: null, moves: [], offers: [] };
      const beatText = paragraphs.map((p) => (p.who === "narrator" ? p.text : `${cast[p.who]?.name ?? p.who}: ${p.text}`)).join("\n");
      // At the same time, by quick models: the stretch's running record with this beat folded in, and now and then
      // (beats 1, 4, 7...) her portrait, from her own words in every book and in this stretch (lib/server/understand.ts).
      const hers = [...(body.before ?? []).map((x) => x.split(" → ")[0]), ...body.turns.filter((t) => t.role === "player").map((t) => t.text), did];
      const minding = Promise.all([
        foldMemo(body.memo ?? "", body.profile.name, did, beatText).catch(() => null),
        !body.steer && beatNo % 3 === 1 ? portraitOf(body.profile, herLines(body.profile, book.id, hers), Object.values(cast).map((c) => c.name)).catch(() => null) : Promise.resolve(null),
      ]);
      try {
        after = cleanAfter(await ask(writer, [
          { role: "system", content: afterSystem({ book, scene, im, profile: body.profile }) },
          { role: "user", content: `WHAT SHE DID: ${did || "(nothing; she stayed silent)"}\n\nTHE BEAT:\n${beatText}` },
        ], 1200, AFTER_WAIT_MS, 0.8), movesLeft(im, body.profile, book.id), im.offers ?? []);
      } catch (e) {
        console.error("imagine: the follow-up failed:", (e as Error).message.slice(0, 160));
        after.offers = (im.offers ?? []).slice(0, 3); // she is never left with nothing to tap (reply check, 2026-11-16)
      }
      // {mind} comes before {beat}, so whatever stops reading at the beat (the reply check) has it too.
      const [memo, portrait] = await minding;
      if (memo || portrait) put({ mind: { memo, portrait } });
      console.log(`imagine: ${writer} beat ${beatNo}/${im.open ? "open" : im.maxBeats},${paragraphs.reduce((n, x) => n + words(x.text), 0)} words: told at ${toldAt} ms, whole at ${Date.now() - T0} ms`);
      put({ beat: { paragraphs, ...head, ...after, sfx: told.flatMap((x, at) => (x.sfx ? [{ id: x.sfx, at }] : [])).slice(0, 2) } satisfies StoryBeat });
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
