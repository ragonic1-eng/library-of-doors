// Shared by you-rewrite.mjs and you-apply.mjs: which lines of a scene the narrator says or the screen shows about her,
// and the check that a rewritten line changed nothing but the person.

/** Every line of a scene in the order she meets it. kind N: the narrator's (or the screen's) words, to be rewritten;
 *  R: its recap; S: words somebody speaks, kept only so the writer can follow who is who. `path` is where it lives. */
export function linesOf(book, sid) {
  const sc = book.scenes[sid], out = [];
  const beats = (list, base, part) => (list ?? []).forEach((b, i) => {
    if (b.text) out.push({ path: `${base}.${i}.text`, kind: b.who ? "S" : "N", who: b.who, text: b.text, cast: b.cast, part });
    if (b.gesture?.prompt) out.push({ path: `${base}.${i}.gesture.prompt`, kind: "N", text: b.gesture.prompt, part: "what the screen asks her to do" });
    if (b.gesture?.done) out.push({ path: `${base}.${i}.gesture.done`, kind: "N", text: b.gesture.done, part: "shown when she has done it" });
  });
  beats(sc.beats, "beats");
  if (sc.conversation?.opening) out.push({ path: "conversation.opening", kind: "S", who: sc.conversation.name ?? sc.conversation.character, text: sc.conversation.opening });
  for (const [tag, c] of Object.entries(sc.conversation?.consequences ?? {})) if (c.ripple) out.push({ path: `conversation.consequences.${tag}.ripple`, kind: "N", text: c.ripple, part: "shown after something she says" });
  (sc.holdChoice?.whispers ?? []).forEach((w, i) => out.push({ path: `holdChoice.whispers.${i}`, kind: "N", text: w, part: "a whisper while she holds on" }));
  beats(sc.imagine?.back, "imagine.back", "after her own free stretch");
  for (const [tag, m] of Object.entries(sc.imagine?.moves ?? {})) if (m.ripple) out.push({ path: `imagine.moves.${tag}.ripple`, kind: "N", text: m.ripple, part: "shown after something she does" });
  (sc.choices ?? []).forEach((c, j) => {
    out.push({ path: `choices.${j}.text`, kind: "S", who: "Aurie's choice", text: c.text });
    beats(c.aftermath, `choices.${j}.aftermath`, "after that choice");
    if (c.remembered) out.push({ path: `choices.${j}.remembered`, kind: "N", text: c.remembered, part: "shown after that choice" });
  });
  if (sc.recap) out.push({ path: "recap", kind: "R", text: sc.recap });
  return out;
}

/** A fingerprint of everything the narrator and the screen say in a scene: the story check compares it with the one
 *  recorded when the scene was last put into "you", so a line written or edited since cannot go live unlooked-at. */
export function narratorPrint(book, sid) {
  const text = linesOf(book, sid).filter((l) => l.kind !== "S").map((l) => `${l.path}\u0001${l.text}`).join("\u0002");
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

// "they" and "them" are person words too: where the group includes her they become "you" (a reader found 10 such lines
// left behind in three parts of the Sandman, 2026-11-16). Whether a "they" includes her is for the two writers.
const HER = new Set(["she", "her", "hers", "herself", "aurie", "aurie's", "she's", "she'd", "she'll", "they", "them", "their", "theirs", "themselves"]);
const YOU = new Set(["you", "your", "yours", "yourself", "yourselves", "you're", "you'd", "you'll", "you've"]);
const BE = { is: "be", are: "be", am: "be", was: "be", were: "be", "isn't": "ben't", "aren't": "ben't", "wasn't": "ben't", "weren't": "ben't", has: "have", have: "have", "hasn't": "haven't", "haven't": "haven't", does: "do", do: "do", "doesn't": "don't", "don't": "don't" };
const stem = (w) => BE[w] ?? (w.length > 3 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && /(ch|sh|ss|x|z|o)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const words = (s) => s.toLowerCase().replace(/[‘’]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
// "she's" and "you're" carry a verb: split it off so it is compared like any other
const open = (w) => ({ "she's": ["she", "be"], "you're": ["you", "be"], "she'd": ["she", "'d"], "you'd": ["you", "'d"], "she'll": ["she", "'ll"], "you'll": ["you", "'ll"], "you've": ["you", "have"], "aurie's": ["aurie"] }[w] ?? [w]);

/** null when the new line is the old one with only the person changed; otherwise what else differs, in words. */
export function sameButPerson(old, next) {
  // "you" words are dropped on both sides: a "you" somebody says in the old line is still there in the new one
  const a = words(old).flatMap(open).filter((w) => !HER.has(w) && !YOU.has(w)).map(stem), b = words(next).flatMap(open).filter((w) => !YOU.has(w) && !HER.has(w)).map(stem);
  const punct = (s) => (s.match(/[.,;:!?…—"“”]/g) ?? []).join("");
  const doubts = [];
  if (a.join(" ") !== b.join(" ")) {
    const count = (list) => list.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());
    const ca = count(a), cb = count(b), gone = [], came = [];
    for (const [w, n] of ca) for (let i = cb.get(w) ?? 0; i < n; i++) gone.push(w);
    for (const [w, n] of cb) for (let i = ca.get(w) ?? 0; i < n; i++) came.push(w);
    doubts.push(gone.length || came.length ? `other words changed (gone: ${gone.join(" ") || "none"}; new: ${came.join(" ") || "none"})` : "the word order changed");
  }
  if (punct(old) !== punct(next)) doubts.push("the punctuation changed");
  if (/\bAurie\b/.test(next)) doubts.push("still names Aurie");
  if (/\b(she|her|hers|herself)\b/i.test(next) && !/\b(she|her|hers|herself)\b/i.test(old.replace(/\bAurie('s)?\b/g, ""))) doubts.push("a new she/her appeared");
  return doubts.length ? doubts.join("; ") : null;
}
