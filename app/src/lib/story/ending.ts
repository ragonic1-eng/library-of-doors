// How a talk ends (owner, 2026-11-15, after the playthrough: the game recorded "I will come back for you, Unity.
// I promise" when she had typed "Sleep well, Unity. I have to go now", and talks ran on with no way out).
//
// The character's writer does ten things at once and, under pressure to close a scene, picks the nearest ending. So
// her line is read a second time by a narrow call that does one thing: says which ending her line itself plainly does,
// or none. A scene ends by her words only when both readings name the same ending. When they differ (two different
// endings, or only one of them heard an ending at all), or the talk reaches its last exchange with nothing plain said,
// she is asked, with the scene's own choices as buttons: a way out at once, and nothing is ever recorded that she did
// not say or tap.
// No imports here: the tests and scripts/check-talks.mjs load this file as it is.

export const NONE = "none";

/** The narrow reading: the scene's endings, what was last said to her, and her line. */
export function judgeMessages(a: { name: string; exits: Record<string, string>; examples?: Record<string, string>; said?: string; line: string }) {
  const list = Object.entries(a.exits).map(([id, what]) => `- ${id}: ${what}${a.examples?.[id] ? ` (a line that would do it: "${a.examples[id]}")` : ""}`).join("\n");
  return [
    { role: "system", content: [
      `You referee an interactive story. ${a.name}, its heroine, is in the middle of a conversation. Decide whether her LATEST line ends the scene, and which way.`,
      `The scene can end in exactly these ways:\n${list}`,
      `Answer with the id of the ONE ending that her latest line itself plainly says or does, in whatever words she chose. Answer "${NONE}" when:\n- she asks a question, hesitates, tests the other person, or talks about something else;\n- her line fits two endings about equally, or only half fits one;\n- the ending needs something her line does not contain: a promise is a promise only if she promises, a gift only if she gives, thanks only if she thanks, a threat only if she threatens.`,
      `Refusing to do a thing is never doing it. Judge only what her latest line says or does, never what she may mean to do next. Words in *asterisks* are something she does. When an ending names a moment (the other's final form, a thing only just offered), that moment must be what was just said to her: the right words at the wrong moment are "${NONE}".`,
      `Reply with ONLY a JSON object: {"why": "<at most 12 words>", "exit": "<an id from the list, or ${NONE}>"}.`,
    ].join("\n\n") },
    { role: "user", content: `${a.said ? `What was just said to her: "${a.said}"\n` : ""}Her latest line: "${a.line}"` },
  ];
}

export const judgeSchema = (ids: string[]) => ({
  type: "object",
  additionalProperties: false,
  properties: { why: { type: "string" }, exit: { type: "string", enum: [...ids, NONE] } },
  required: ["why", "exit"],
});

/** The narrow reading's answer, from whatever the model sent back: an ending's id, "none", or null (no usable answer). */
export function judgeAnswer(content: string, ids: string[]): string | null {
  // The last "exit" in the text: a model may add words around the object, or be cut off after it.
  const exit = [...content.matchAll(/"exit"\s*:\s*"([^"]+)"/g)].at(-1)?.[1];
  return exit === NONE || (exit !== undefined && ids.includes(exit)) ? exit : null;
}

/**
 * An old answer given again (owner, 2026-11-15: asked the same question at Rachel's bedside as on the porch, Johanna
 * said "Go into that house with me" a second time, already inside it). True when `line` shares a run of `run` words
 * or more with something the same person said to her in an earlier scene (`earlier`, as kept in her record).
 */
export function repeats(line: string, earlier: string[], run = 8): boolean {
  const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
  const mine = words(line);
  if (mine.length < run) return false;
  for (const e of earlier) {
    const theirs = ` ${words(e).join(" ")} `;
    for (let i = 0; i + run <= mine.length; i++) if (theirs.includes(` ${mine.slice(i, i + run).join(" ")} `)) return true;
  }
  return false;
}

/** She is saying the same thing again: the same words, or nearly all of them (three in four, for lines of four words or more). */
export function sameLine(a: string, b: string): boolean {
  const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return false;
  if (x.join(" ") === y.join(" ")) return true;
  if (x.length < 4 || y.length < 4) return false;
  const set = new Set(x), shared = new Set(y.filter((w) => set.has(w))).size;
  return shared / new Set([...x, ...y]).size >= 0.75;
}

/**
 * Her record with one person, as lines for that person's writer. What they answered at the time is left out wherever
 * she is now saying the same thing again, and everywhere when a reply is being written a second time (`bare`): what a
 * writer cannot see, it cannot say again. `line` formats one memory (recallLine).
 */
export function memoryLines<R extends { her: string; then?: string }>(own: R[], now: string | undefined, line: (r: R) => string, bare = false): string[] {
  return own.map((r) => {
    const again = !!now && sameLine(r.her, now);
    const said = line(bare || again ? { ...r, then: undefined } : r);
    return again ? `${said} (you answered her then, as things stood THEN. She is saying it again NOW, in another place and moment: answer as things stand now, in new words)` : said;
  });
}

/**
 * How this turn of a talk ends. `theirs`: the ending the character's writer set, if any. `read`: the narrow reading of
 * her line (an ending, "none", or null when it could not be had). `last`: this is the talk's last exchange.
 * `ask` means: show her the scene's choices and let her say how she leaves it.
 */
export function settle(theirs: string | null, read: string | null, last: boolean): { decision: string | null; ask: boolean } {
  if (read === null) return { decision: theirs, ask: last && !theirs }; // no second reading: the writer's word stands
  if (read === NONE) return { decision: null, ask: last }; // her line ends nothing; at the last exchange she is asked
  if (theirs === read) return { decision: read, ask: false }; // both readings heard the same ending
  // Only the narrow reading heard an ending: her words decided it, whatever the character wanted (owner, 2026-11-23:
  // "Sure mummy", "No. I'm going home." and "Please thank the mice for me" each made her tap the same words again).
  if (theirs === null) return { decision: read, ask: false };
  return { decision: null, ask: true }; // two different endings heard: she says which
}
