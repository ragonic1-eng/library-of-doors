import RotatePrompt from "@/components/RotatePrompt";
import TitleControls from "@/components/TitleControls";
import Library, { type LibraryBook } from "@/components/Library";
import { bookBefore, finaleOf, listAllBooks, listBooks, partOf } from "@/lib/story/load";
import VERSIONS from "@/content/media-versions.json";

// Each book's door in the library picture: the whole door, as a rectangle in 0..1 of the picture's width and height
// (owner, 2026-11-12: "confusing where to navigate": the door itself is what she touches, not a dot on it). The
// Sandman's is the open door at the right; the others are carved with their names and stay shut until their book opens.
const DOORS: Record<string, { x: number; y: number; w: number; h: number }> = {
  sandman: { x: 0.762, y: 0.315, w: 0.128, h: 0.47 },
  neverwhere: { x: 0.31, y: 0.285, w: 0.108, h: 0.43 },
  coraline: { x: 0.458, y: 0.385, w: 0.085, h: 0.305 },
  alchemist: { x: 0.584, y: 0.305, w: 0.118, h: 0.365 },
};
const NOWHERE = { x: 0.45, y: 0.4, w: 0.1, h: 0.3 };
const futureDoors = [{ id: "alchemist", title: "The Alchemist" }];
// The plate for each set of open doors (a door in the picture stands ajar once its book can be read), and the clip of the
// lantern lighting filmed on that plate (owner, 2026-11-12: the first touch is a filmed moment, not a mask animation).
const PLATES: Record<string, { picture: string; clip: string }> = {
  "sandman": { picture: "sandman/stills/library-hub.jpg", clip: "sandman/library-lantern.mp4" },
  "neverwhere,sandman": { picture: "sandman/stills/library-hub-nw.jpg", clip: "sandman/library-lantern-nw.mp4" },
  // Coraline opened 2026-11-18 (owner: "Open the door"): no plate shows her small door ajar yet, so the Neverwhere one stands in.
  "coraline,neverwhere,sandman": { picture: "sandman/stills/library-hub-nw.jpg", clip: "sandman/library-lantern-nw.mp4" },
};
const versioned = (path: string) => { const v = (VERSIONS as Record<string, string>)[path]; return v ? `${path}?v=${v}` : path; };

export default function Home() {
  const open = listBooks();
  const planned = listAllBooks().filter((b) => b.status === "planning");
  const books: LibraryBook[] = [
    ...open.map((b) => ({
      id: b.id, title: b.title, part: partOf(b.id), state: "open" as const, box: DOORS[b.id] ?? NOWHERE,
      order: Object.keys(b.scenes), ends: finaleOf(b), before: bookBefore(b.id),
      episodes: Object.fromEntries(Object.values(b.scenes).filter((s) => s.episodeTitle).map((s) => [s.id, s.episodeTitle!])),
    })),
    ...planned.map((b) => ({ id: b.id, title: b.title, part: partOf(b.id), state: "building" as const, box: DOORS[b.id] ?? NOWHERE })),
    ...futureDoors.filter((f) => !open.some((b) => b.id === f.id) && !planned.some((b) => b.id === f.id)).map((f) => ({ ...f, part: partOf(f.id), state: "locked" as const, box: DOORS[f.id] })),
  ];
  const plate = PLATES[open.map((b) => b.id).sort().join(",")] ?? PLATES.sandman;
  return (
    <main className="title" data-books={open.map((b) => `/play/${b.id}`).join(" ")} /* read by public/sw.js: the pages it keeps for offline play */>
      <RotatePrompt className="by-css" />
      <Library books={books} picture={versioned(plate.picture)} clip={versioned(plate.clip)} />
      <TitleControls />
    </main>
  );
}
