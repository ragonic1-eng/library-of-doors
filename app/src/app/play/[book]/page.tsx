import { notFound } from "next/navigation";
import Player from "@/components/Player";
import FreshOnReturn from "@/components/FreshOnReturn";
import { bookAfter, bookBefore, getBook, listAllBooks, partOf } from "@/lib/story/load";

// A full-screen game page: it may block on navigation (the book is loaded before it opens), so it opts out of the
// instant-navigation check that flagged reading params outside a Suspense boundary.
export const instant = false;

export function generateStaticParams() {
  return listAllBooks().map((b) => ({ book: b.id })); // books still being built are prebuilt too
}

export default async function PlayPage({ params }: { params: Promise<{ book: string }> }) {
  const { book } = await params;
  const data = getBook(book);
  if (!data) notFound();
  const after = bookAfter(book);
  return <FreshOnReturn><Player book={data} before={bookBefore(book)} next={after ? { id: after.id, title: after.title, part: partOf(after.id) } : undefined} /></FreshOnReturn>;
}
