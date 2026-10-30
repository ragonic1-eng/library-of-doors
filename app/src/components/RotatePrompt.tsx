// Shown instead of the page when a phone is held upright: the Library is filmed widescreen.
// In the player it can be set aside (she carries on upright, letterboxed); the title page's CSS-only copy cannot.
export default function RotatePrompt({ className = "", onDismiss }: { className?: string; onDismiss?: () => void }) {
  return (
    <div className={`rotate ${className}`} role="status">
      <div className="rotate-phone" aria-hidden="true"><span /></div>
      <div className="rotate-title">Turn your phone sideways</div>
      <div className="rotate-sub">The Library of Doors is filmed in widescreen.</div>
      <div className="rotate-hint">Not turning? Switch off rotation lock in your quick settings.</div>
      {onDismiss && <button className="ghost rotate-skip" onClick={onDismiss}>Carry on upright anyway</button>}
    </div>
  );
}
