import { NextResponse } from "next/server";
import { getBook, getCharacter } from "@/lib/story/load";
import { gatewayJson, mockMode, modelOrder, models, noThinking, reportModel, temperatureFor } from "@/lib/server/gateway";
import { cleanProfile, cleanString, readJson } from "@/lib/server/input";
import { journalOf } from "@/lib/state/profile";

// A letter waiting for her after days away (owner, 2026-10-28; after Lifeline, whose characters reached out between
// sessions): a few lines from someone she met, in their own voice, about something she actually did.
export const maxDuration = 30;

export async function POST(req: Request) {
  const raw = await readJson(req);
  if (!raw) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const bookId = cleanString(raw.bookId, 40) ?? "";
  const book = getBook(bookId);
  if (!book) return NextResponse.json({ error: "unknown book" }, { status: 400 });
  const p = cleanProfile(raw.profile);
  const days = Math.max(1, Math.min(365, Math.round(Number(raw.days) || 2)));

  // Who writes: the person she has won most trust from in this book, else whoever she last talked to, else Lucienne.
  const journal = journalOf(p, book).slice(-5);
  const talked = [...journal].reverse().map((j) => book.scenes[j.scene].conversation?.character).filter((c): c is string => !!c && !!getCharacter(bookId, c));
  const trusted = Object.entries(p.relations ?? {}).filter(([who, r]) => getCharacter(bookId, who) && r.trust > 0).sort((a, b) => b[1].trust - a[1].trust).map(([who]) => who);
  const writer = trusted.find((w) => talked.includes(w)) ?? talked[0] ?? trusted[0] ?? (getCharacter(bookId, "lucienne") ? "lucienne" : null);
  const card = writer ? getCharacter(bookId, writer) : undefined;
  if (!writer || !card || !journal.length) return NextResponse.json({ error: "nothing to write about" }, { status: 404 });

  if (mockMode) {
    return NextResponse.json({ character: writer, from: card.name, text: `${days} day${days > 1 ? "s" : ""}, and not a word. I kept thinking about what you did at ${book.scenes[journal[journal.length - 1].scene].title}. Come back soon. The story isn't finished with you. — ${card.name}` });
  }

  const story = journal.map((j) => `- ${book.scenes[j.scene].title}: ${j.recap}${j.choice ? ` (she chose: "${j.choice}")` : ""}`).join("\n");
  const system = `You are ${card.name}, a character in an interactive adaptation of ${book.title}. ${card.voice}
Write a short letter (35 to 65 words) to ${p.name}, who has been away from the story for ${days} day${days > 1 ? "s" : ""}. In your own voice and manner of speech.
- Mention ONE specific thing she did, from the list below, and how it left you feeling. Never invent events, and never reveal anything that has not happened yet.
- Make her want to come back: end on a pull forward made of feeling and of the road ahead (missing her, worry, the danger still out there), never a summary. Never invent a secret, a place, an object or a promise that the story does not contain.
- British English, no stage directions, no quotation marks around the letter. Sign it with your name on its own line.
Answer with JSON only: {"text": "..."}`;
  for (const model of modelOrder(models.dialogue, models.dialogueFallbacks)) {
    try {
      const j = await gatewayJson<{ choices: { message: { content: string } }[] }>("/chat/completions", {
        // No hidden thinking first: it would spend the 300 (bug register, the thinking family: 5 of 5 came back).
        model, ...temperatureFor(model, 0.85), ...noThinking(model), max_tokens: 300, response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: `What she has done lately:\n${story}` }],
      }, 15_000);
      reportModel(model, true);
      const content = j.choices?.[0]?.message?.content ?? "";
      const text = (JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1)) as { text?: unknown }).text;
      if (typeof text === "string" && text.trim().length > 20) return NextResponse.json({ character: writer, from: card.name, text: text.trim().slice(0, 590) /* inside the voice limit */ });
    } catch (e) {
      reportModel(model, false, e);
    }
  }
  return NextResponse.json({ error: "no letter" }, { status: 502 });
}
