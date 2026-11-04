import Link from "next/link";
import RotatePrompt from "@/components/RotatePrompt";
import TitleControls from "@/components/TitleControls";
import { listAllBooks, listBooks } from "@/lib/story/load";

const futureDoors = ["Neverwhere", "Coraline", "The Alchemist"];

export default function Home() {
  const books = listBooks();
  const planned = listAllBooks().filter((b) => b.status === "planning");
  const future = futureDoors.filter((t) => !planned.some((b) => b.title === t));
  return (
    <main className="title">
      <RotatePrompt className="by-css" />
      <div className="sway">
        <div className="film placeholder title-plate">
          <h1>The Library of Doors</h1>
          <p className="sub">for Aurie</p>
          <p className="dedication">Specially prepared and programmed for Charmaine Lim</p>
        </div>
        <div className="vignette" />
      </div>
      <nav className="doors">
        {books.map((b) => (
          <Link key={b.id} href={`/play/${b.id}`} className="door open">
            <span className="door-title">{b.title}</span>
            <span className="door-sub">Enter</span>
          </Link>
        ))}
        {planned.map((b) => (
          <div key={b.id} className="door locked">
            <span className="door-title">{b.title}</span>
            <span className="door-sub">Being built</span>
          </div>
        ))}
        {future.map((t) => (
          <div key={t} className="door locked">
            <span className="door-title">{t}</span>
            <span className="door-sub">Locked</span>
          </div>
        ))}
      </nav>
      <TitleControls />
    </main>
  );
}
