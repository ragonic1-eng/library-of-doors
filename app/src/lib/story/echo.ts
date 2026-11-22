// What a beat says again that an earlier beat of the same stretch already said.
// Owner's play, 2026-11-22: "The reply get repetitive... It always ended up default same answer." Replayed that day,
// six beats in the hall each brought back "dust and cardboard", "the hum of the bathroom light" and "from the
// drawing-room end comes the dry t-t-t-t again", and her father's glass stopped in four of them.
// Used by the reply check (scripts/check-replies.mjs): two or more in one beat fail it.

// A sound spelt out ("t-t-t-t") is one word: the story's own sound may come again, the sentence round it may not.
const words = (s: string) => String(s ?? "").toLowerCase().replace(/[’']/g, "").replace(/\b([a-z])(?:-\1)+\b/g, (m) => m.replace(/-/g, "")).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
// Words that carry no picture: a run made only of these is not an echo ("you are in the", "what do you want").
const PLAIN = new Set("a an and are as at be but by do for from had has have he her him his i if in into is it its me my not of on or she so that the their them then there they this to up was we were what when where who will with you your".split(" "));

/** The phrases of `text` (runs of four words or more, at least two of them carrying a picture) that already stand in
 *  one of the `earlier` beats; longest first, none inside another. `names`: words that may come again freely (the
 *  people's names, her own). */
export function echoes(earlier: string[], text: string, names: string[] = []): string[] {
  const free = new Set(names.flatMap(words));
  const seen = new Set<string>();
  for (const e of earlier) { const w = words(e); for (let i = 0; i + 4 <= w.length; i++) seen.add(w.slice(i, i + 4).join(" ")); }
  const w = words(text), out: string[] = [];
  for (let i = 0; i + 4 <= w.length; ) {
    if (!seen.has(w.slice(i, i + 4).join(" "))) { i++; continue; }
    let j = i + 4;
    while (j < w.length && seen.has(w.slice(j - 3, j + 1).join(" "))) j++;
    const run = w.slice(i, j);
    // A place has to be named again ("in the drawing room"): four words need three that carry a picture, longer runs two.
    if (run.filter((x) => !PLAIN.has(x) && !free.has(x)).length >= (run.length === 4 ? 3 : 2)) out.push(run.join(" "));
    i = j;
  }
  return [...new Set(out)].sort((a, b) => b.length - a.length);
}
