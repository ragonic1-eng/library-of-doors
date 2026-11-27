// The word rules of pictures: who a text names, and who it has undressed or dressed again. Kept apart from the route so
// tests run them on her own real lines (tests/words.test.mjs, owner 2026-11-27: "I need you to look into it and prevent
// it from happening"). Moved unchanged from app/api/picture/route.ts.
import type { CharacterCard } from "@/lib/story/types";


/** Is this person in the moment: speaking in the beat, or named in it or in her line ("my father", "Miss Spink")? */
export function named(text: string, key: string, card: CharacterCard): boolean {
  // "the other mother" never names her real mother or father (tests/words.test.mjs, 2026-11-27: " mother " was found
  // inside "other mother", so her mother could be drawn into the other mother's pictures).
  const raw = ` ${text.toLowerCase().replace(/[^a-z' -]/g, " ")} `;
  const t = key.startsWith("other") ? raw : raw.replace(/ other (mother|father|mum|dad)\b/g, " ");
  const name = card.name.toLowerCase().replace(/^(her|the|his|your)\s+/, "");
  const last = name.split(/\s+/).at(-1) ?? name;
  return t.includes(` ${name} `) || t.includes(` ${key.replace(/-/g, " ")} `) || (last.length > 3 && t.includes(` ${last} `));
}
// Where a person is first named in the text (-1: not named). The one a moment is ABOUT is the one it names first (owner's
// play, 2026-11-27 13:43: the instant named Miss Forcible baring herself and then Miss Spink, and Miss Spink, first on
// the list, was drawn).
export function namedAt(text: string, key: string, card: CharacterCard): number {
  if (!named(text, key, card)) return -1;
  const t = ` ${text.toLowerCase().replace(/[^a-z' -]/g, " ")} `;
  const name = card.name.toLowerCase().replace(/^(her|the|his|your)\s+/, "");
  const at = [name, key.replace(/-/g, " "), name.split(/\s+/).at(-1) ?? name].map((w) => t.indexOf(` ${w} `)).filter((i) => i >= 0);
  return at.length ? Math.min(...at) : -1;
}

/** Who is undressed now: anyone named in a sentence that has them bare, in this moment or in what stays done. */
export function undressedNow(texts: string[], people: { key: string; card: CharacterCard }[]): string[] {
  // Not cut at "..." (2026-11-27: "Roderick Burgess: Naked... women?" became a sentence of its own naming him, and he
  // was drawn naked), and "naked women", "naked ladies", "naked demons" are those figures, not the person named nearby.
  const sentences = texts.flatMap((t) => t.split(/(?<=[^.…][.!?])\s+|\n+/)).map((x) => x.replace(BARE_OTHERS, " ")).filter((x) => BARE.test(x));
  return people.filter((p) => sentences.some((x) => named(x, p.key, p.card))).map((p) => p.key);
}
export const DRESSED = /\b(?:dress(?:es|ed)? (?:again|herself|himself|themselves)|puts? (?:her|his|their) (?:\w+ )?(?:gown|dress|clothes|slip|robe|coat|shirt|top|jumper) (?:back )?on|pulls? (?:on|up) (?:her|his|their) (?:\w+ )?(?:gown|dress|clothes|slip|robe)|(?:is|are|was|were) dressed|covers? (?:herself|himself|themselves) (?:up|again)|back in (?:her|his|their) (?:gown|dress|clothes|slip|robe))\b/i;
export const BARE_OTHERS = /\b(?:naked|nude|topless|bare|unclothed)\b[\s.,…!?-]{1,6}(?:[a-z]+\s+){0,2}(?:women|woman|ladies|lady|men|man|girls?|boys?|demons?|demonesses|figures?|shapes?|bodies|body|dancers?|crowds?|people|soldiers?|minions?|creatures?|nymphs?|spirits?|ghosts?|legions?|hordes?|succubi|succubus|servants?|maidens?|witches)\b/gi;
export const BARE = /\b(naked|nude|nudes?|undress\w*|unclothed|topless|bottomless|strips?|stripped|bared?|clothes off|gown (?:falls?|off)|nipples?|breasts?|boobs?|tits?|flash(?:es|ed|ing)?|knickers off|bra off|skinny-dip\w*)\b/i;
