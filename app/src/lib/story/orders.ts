/** A person whose card has `noOrders` (the rats: they never tell her what to do, where to go or where to look) loses
 *  every sentence of theirs that gives her an order. Their "Never" said so, spelt out last in the writer's reminder,
 *  and still slipped in each full reply check (2026-11-21: "Look at the bed. Look at the walls.", "the proper door",
 *  "sing louder"), so the rule lives here as well as in the prompt. Questions, mockery and song stay. */
// Fifth full check, 2026-11-21: "Say more, then." and "Dance then, her. Shake your pink feet" slipped past a shorter list.
const ORDER = /^(?:(?:then|so|just|now|go on|quick|quickly|better|oh|ah|hush|well|come on),?\s+)*(?:look|go|try|open|sing|find|search|seek|check|ask|follow|turn|lift|listen|pull|push|climb|count|come|run|hide|take|use|knock|wait|mind|see|dig|peek|peep|start|get|keep|put|let|stop|say|speak|tell|talk|dance|shake|show|give|bring|sit|stand|stay|step|walk|jump|kneel|crawl|creep|sleep|wake|eat|drink|play|march|bow|curtsy|clap|smile|laugh|cry|scream|shout|whisper|call|touch|hold|leave|close|shut|break|throw|pick|reach|feel|think|remember|forget|be|do|make|watch|follow|hurry|move|lie)\b/i;

export function withoutOrders(text: string): string {
  const sentences = text.match(/[^.!?…]+(?:[.!?…]+["”’']?|$)\s*/g) ?? [text];
  // A question is never an order ("Do you praise dreams often?"); everything else that opens on a bidding verb is.
  return sentences.filter((t) => /\?["”’']?\s*$/.test(t) || !ORDER.test(t.trim().replace(/^["“‘']+/, ""))).join("").trim();
}
