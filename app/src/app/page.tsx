import RotatePrompt from "@/components/RotatePrompt";
import TitleControls from "@/components/TitleControls";
import Library, { type LibraryBook } from "@/components/Library";
import { listAllBooks, listBooks } from "@/lib/story/load";
import VERSIONS from "@/content/media-versions.json";

// Where each book's door is in the library picture (sandman/stills/library-hub.jpg), 0..1 of its width and height.
// The Sandman's is the open door at the right; the others are carved with their names.
const DOORS: Record<string, { x: number; y: number }> = {
  sandman: { x: 0.8, y: 0.55 },
  neverwhere: { x: 0.355, y: 0.53 },
  coraline: { x: 0.503, y: 0.54 },
  alchemist: { x: 0.64, y: 0.52 },
};
const futureDoors = [{ id: "alchemist", title: "The Alchemist" }];

export default function Home() {
  const open = listBooks();
  const planned = listAllBooks().filter((b) => b.status === "planning");
  const books: LibraryBook[] = [
    ...open.map((b) => ({
      id: b.id, title: b.title, state: "open" as const, at: DOORS[b.id] ?? { x: 0.5, y: 0.5 },
      order: Object.keys(b.scenes),
      episodes: Object.fromEntries(Object.values(b.scenes).filter((s) => s.episodeTitle).map((s) => [s.id, s.episodeTitle!])),
    })),
    ...planned.map((b) => ({ id: b.id, title: b.title, state: "building" as const, at: DOORS[b.id] ?? { x: 0.5, y: 0.5 } })),
    ...futureDoors.filter((f) => !open.some((b) => b.id === f.id) && !planned.some((b) => b.id === f.id)).map((f) => ({ ...f, state: "locked" as const, at: DOORS[f.id] })),
  ];
  return (
    <main className="title">
      <RotatePrompt className="by-css" />
      <Library books={books} version={(VERSIONS as Record<string, string>)["sandman/stills/library-hub.jpg"]} />
      <TitleControls />
    </main>
  );
}
