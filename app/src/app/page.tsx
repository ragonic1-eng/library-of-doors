import RotatePrompt from "@/components/RotatePrompt";
import TitleControls from "@/components/TitleControls";
import Library, { type LibraryBook } from "@/components/Library";
import { listAllBooks, listBooks } from "@/lib/story/load";
import VERSIONS from "@/content/media-versions.json";

// Where each book's door is in the library picture, 0..1 of its width and height. The Sandman's is the open door at
// the right; the others are carved with their names and stay shut until their book opens.
const DOORS: Record<string, { x: number; y: number }> = {
  sandman: { x: 0.8, y: 0.55 },
  neverwhere: { x: 0.355, y: 0.53 },
  coraline: { x: 0.503, y: 0.54 },
  alchemist: { x: 0.64, y: 0.52 },
};
const futureDoors = [{ id: "alchemist", title: "The Alchemist" }];
// The plate for each set of open doors (a door in the picture stands ajar once its book can be read), and the clip of the
// lantern lighting filmed on that plate (owner, 2026-11-12: the first touch is a filmed moment, not a mask animation).
const PLATES: Record<string, { picture: string; clip: string }> = {
  "sandman": { picture: "sandman/stills/library-hub.jpg", clip: "sandman/library-lantern.mp4" },
  "neverwhere,sandman": { picture: "sandman/stills/library-hub-nw.jpg", clip: "sandman/library-lantern-nw.mp4" },
};
const versioned = (path: string) => { const v = (VERSIONS as Record<string, string>)[path]; return v ? `${path}?v=${v}` : path; };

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
  const plate = PLATES[open.map((b) => b.id).sort().join(",")] ?? PLATES.sandman;
  return (
    <main className="title">
      <RotatePrompt className="by-css" />
      <Library books={books} picture={versioned(plate.picture)} clip={versioned(plate.clip)} />
      <TitleControls />
    </main>
  );
}
