// A character's profile as the writers get it (owner, 2026-11-27: "you didnt research in depth enough for each and
// every character ... to know how the AI should think, react, reply, sound/voice, look like. which is the main catch of
// this game"). Each card may carry what research found (production/profiles/*.json, merged by
// scripts/merge-profiles.mjs): how they think, how they speak on the page with three lines of our own in their voice,
// how they meet her (kindness, hostility, flirting, her magic, fear, questions about themselves) and their ties.
import type { CharacterCard, Profiled } from "@/lib/story/types";

const REACTS: [keyof NonNullable<Profiled["reacts"]>, string][] = [
  ["kindness", "kindness"], ["hostility", "threats or insults"], ["flirting", "flirting or an adult wish"],
  ["magic", "her magic, or what she says the world is"], ["fear", "when afraid or cornered"], ["questions", "asked about themselves"],
];

/** How they meet her, one line: "kindness: ...; threats or insults: ...". */
export const reactsLine = (p: Profiled) => REACTS.filter(([k]) => p.reacts?.[k]).map(([k, said]) => `${said}: ${p.reacts![k]}`).join("; ");
/** Their own sample lines, for the sound of them only. */
export const soundLine = (p: Profiled) => p.sayLike?.length ? ` Lines in this voice, for the sound only, never to be repeated: ${p.sayLike.map((l) => `"${l}"`).join(" / ")}.` : "";

/** For the free-play writer, inside a person's line. Full for those in her place; only the speech for the others. */
export function profileIn(c: Profiled, full: boolean): string {
  if (!full) return c.speech ? ` Speaks: ${c.speech}` : "";
  return [
    c.mind && ` Thinks: ${c.mind}`,
    c.speech && ` Speaks: ${c.speech}${soundLine(c)}`,
    reactsLine(c) && ` Meets her: ${reactsLine(c)}.`,
    c.bonds && ` Ties: ${c.bonds}`,
  ].filter(Boolean).join("");
}

/** For a talk, the sections after CHARACTER VOICE (and one block per speaker of a card that is several people). */
export function profileSections(card: CharacterCard): string[] {
  const one = (p: Profiled, who = "") => [
    p.mind && `${who}HOW YOU THINK: ${p.mind}`,
    p.speech && `${who}HOW YOU SPEAK: ${p.speech}${soundLine(p)}`,
    reactsLine(p) && `${who}HOW YOU MEET HER (in your own way, never a flat no to her request): ${reactsLine(p)}.`,
    p.bonds && `${who}YOUR TIES: ${p.bonds}`,
  ].filter(Boolean) as string[];
  const parts = one(card);
  for (const [label, s] of Object.entries(card.speakers ?? {})) parts.push(...one(s, `${label} (${s.name}) — `));
  return parts;
}
