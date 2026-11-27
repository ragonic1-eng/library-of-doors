import type { Book, CharacterCard } from "./types";
import sandman from "@/content/books/sandman/book.json";
import sandmanCast from "@/content/characters/sandman.json";
import neverwhere from "@/content/books/neverwhere/book.json";
import neverwhereCast from "@/content/characters/neverwhere.json";
import neverwhereShots from "@/content/books/neverwhere/shots.json";
import neverwhereReady from "@/content/books/neverwhere/ready.json";
import coraline from "@/content/books/coraline/book.json";
import coralineCast from "@/content/characters/coraline.json";

// Adding a book = adding a folder under content/books and one line here.
const books: Record<string, Book> = {
  sandman: sandman as unknown as Book,
  neverwhere: neverwhere as unknown as Book,
  coraline: coraline as unknown as Book, // Part One, open since 2026-11-18
};

const casts: Record<string, Record<string, CharacterCard>> = {
  sandman: sandmanCast as unknown as Record<string, CharacterCard>,
  neverwhere: neverwhereCast as unknown as Record<string, CharacterCard>,
  coraline: coralineCast as unknown as Record<string, CharacterCard>,
};

export function getBook(id: string): Book | undefined {
  return Object.hasOwn(books, id) ? books[id] : undefined;
}

/** Books the player can enter. */
export function listBooks(): Book[] {
  return Object.values(books).filter((b) => !b.status);
}

/** Every book, including skeletons still being planned (for the Developer menu). */
export function listAllBooks(): Book[] {
  return Object.values(books);
}

/** The order of the books (owner, 2026-11-12: the wall did not say which comes first): Book One, Book Two... */
const SHELF = ["sandman", "neverwhere", "coraline", "alchemist"];
const NUMBERS = ["One", "Two", "Three", "Four"];
export function partOf(id: string): string {
  const i = SHELF.indexOf(id);
  return i < 0 ? "" : `Book ${NUMBERS[i]}`;
}

/** The book that follows this one, when it can be read: the end of a book leads straight on to it. */
export function bookAfter(id: string): Book | undefined {
  const i = SHELF.indexOf(id);
  const b = i < 0 ? undefined : getBook(SHELF[i + 1] ?? "");
  return b && !b.status ? b : undefined;
}

/** The book before this one on the shelf (whatever its state), with its last scenes: the books open in order. */
export function bookBefore(id: string): { id: string; title: string; part: string; ends: string[] } | undefined {
  const i = SHELF.indexOf(id);
  const b = i > 0 ? getBook(SHELF[i - 1]) : undefined;
  return b ? { id: b.id, title: b.title, part: partOf(b.id), ends: finaleOf(b) } : undefined;
}

/** A book's last scenes: the scene that writes her Reading, and every scene that leads to it within two steps (the
 *  Sandman's endings end-A, end-B, end-C and end-R, and fin-dream), so reaching any ending counts as finishing. */
export function finaleOf(b: Book): string[] {
  const report = Object.values(b.scenes).filter((s) => s.report).map((s) => s.id);
  const ends = new Set(report);
  for (let step = 0; step < 2; step++) {
    for (const s of Object.values(b.scenes)) if (s.next && ends.has(s.next)) ends.add(s.id);
  }
  return [...ends];
}

/** Who a card is: the same person at eight and at seventy shares one memory of her. */
export const personOf = (bookId: string, key: string) => getCharacter(bookId, key)?.person ?? key;

export function getCharacter(bookId: string, key: string): CharacterCard | undefined {
  const cast = Object.hasOwn(casts, bookId) ? casts[bookId] : undefined;
  return cast && Object.hasOwn(cast, key) ? cast[key] : undefined;
}
/** Every person's key in a book (not the narrator, not notes such as "_plan"). */
export function characterKeys(bookId: string): string[] {
  const cast = Object.hasOwn(casts, bookId) ? casts[bookId] : {};
  return Object.entries(cast).filter(([k, c]) => !k.startsWith("_") && k !== "narrator" && !!(c as CharacterCard)?.name).map(([k]) => k);
}

/** A planned video or still: the audited prompt it will be made from. */
export interface Shot { kind?: "clip" | "still"; scene?: string; cast?: string[]; place?: string; location?: string; scale?: string; keyframe?: string; motion?: string; seconds?: number; source?: string; audited?: boolean; why?: string }

const shotLists: Record<string, Record<string, Shot>> = {
  neverwhere: (neverwhereShots as unknown as { shots: Record<string, Shot> }).shots,
};

/** The shot list of a book (empty when it has none). */
export function getShots(bookId: string): Record<string, Shot> {
  return shotLists[bookId] ?? {};
}

/** Which scenes have every picture, loop, line and bed (scripts/ready-check.mjs). Books without a file count as ready. */
export type Readiness = Record<string, { ready: boolean; missing?: string[] }>;
const readyLists: Record<string, Readiness> = {
  neverwhere: (neverwhereReady as unknown as { scenes: Readiness }).scenes,
};
export function getReady(bookId: string): Readiness | null {
  return readyLists[bookId] ?? null;
}
