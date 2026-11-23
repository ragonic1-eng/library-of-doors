/** A person whose card has `misnames` (Miss Spink: "She never gets Aurie's name quite right") never says her name
 *  right: in their spoken words her name becomes theirs for her ("Miss Auri"). Their "Never" said so and still slipped
 *  (full reply check, 2026-11-23: "Aurie, dear, pride is charming in the stalls"), so the rule lives here as well. */
export function misnamed(text: string, name: string, wrong: string): string {
  if (!name || !wrong) return text;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`\\b(?:Miss\\s+)?${esc}\\b`, "g"), wrong);
}

/** The same for a pair's reply, labelled by speaker ("SPINK: ... FORCIBLE: ..."): only the misnaming speaker's words. */
export function misnamedLabelled(text: string, name: string, speakers: Record<string, { misnames?: string }>): string {
  return text.replace(/(\b([A-Z]{3,}):\s*)([\s\S]*?)(?=\b[A-Z]{3,}:|$)/g, (all, label: string, who: string, words: string) =>
    speakers[who]?.misnames ? label + misnamed(words, name, speakers[who].misnames!) : all);
}
