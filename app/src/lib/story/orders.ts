/** A person whose card has `noOrders` (the rats: they never tell her what to do, where to go or where to look) loses
 *  every sentence of theirs that gives her an order. Their "Never" said so, spelt out last in the writer's reminder,
 *  and still slipped in each full reply check (2026-11-21: "Look at the bed. Look at the walls.", "the proper door",
 *  "sing louder"), so the rule lives here as well as in the prompt. Questions, mockery and song stay. */
const ORDER = /^(?:(?:then|so|just|now|go on|quick|quickly|better|oh|ah|hush|well),?\s+)*(?:look|go|try|open|sing|find|search|seek|check|ask|follow|turn|lift|listen|pull|push|climb|count|come|run|hide|take|use|knock|wait|mind|see|dig|peek|peep|start|get|keep|put|let|stop)\b/i;

export function withoutOrders(text: string): string {
  const sentences = text.match(/[^.!?…]+(?:[.!?…]+["”’']?|$)\s*/g) ?? [text];
  return sentences.filter((t) => !ORDER.test(t.trim().replace(/^["“‘']+/, ""))).join("").trim();
}
