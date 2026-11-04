// Shown the instant a door is touched, while the story page opens, so the tap never seems to do nothing.
export default function Loading() {
  return (
    <main className="title">
      <div className="gate"><span className="gate-sub">Opening the door…</span></div>
    </main>
  );
}
