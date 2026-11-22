"use client";

import { useEffect } from "react";
import { uiSound } from "@/lib/uiSound";

// The menu and the start screens answer with a magic touch, a glass bell and a burst of light where the finger lands
// (owner, 2026-11-22: "when player tap on menu or start screen provide some interesting sound for the tap. The effect
// can be a magic touch or sort make it nicer"); inside the story the water drop and the knock stay (owner, 2026-11-05).
const MAGIC = ".menu, .gate, .title-hud, .audio-panel";
const SPELL = ".gate-cta"; // Continue, Begin: the way into the story

/** A ring of gold light where the finger lands, and a few motes flying out (globals.css, .magic-touch). */
function touch(x: number, y: number, grand: boolean) {
  const el = document.createElement("span");
  el.className = `magic-touch${grand ? " grand" : ""}`;
  el.style.transform = `translate(${x}px, ${y}px)`;
  const n = grand ? 14 : 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, r = (grand ? 46 : 30) + Math.random() * (grand ? 34 : 22);
    const m = document.createElement("i");
    m.style.setProperty("--dx", `${Math.cos(a) * r}px`);
    m.style.setProperty("--dy", `${Math.sin(a) * r - (grand ? 14 : 8)}px`); // light rises a little as it goes
    m.style.setProperty("--d", `${Math.random() * 0.08}s`);
    m.style.setProperty("--s", `${3 + Math.random() * 3.5}px`);
    el.appendChild(m);
  }
  document.body.appendChild(el);
  setTimeout(() => el.remove(), grand ? 1300 : 950);
}

/** Every button, link and door answers the finger the moment it touches (pointerdown, not click), across the whole site. */
export default function UiSounds() {
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      const el = (e.target as Element | null)?.closest?.("button, a[href], [role=button], .gate, .door.open");
      if (!el || (el as HTMLButtonElement).disabled) return;
      if (el.closest(".feather-spot")) return; // hidden things must not give themselves away by sound
      if (el.closest(MAGIC)) {
        const grand = el.matches(SPELL);
        uiSound(grand ? "spell" : "magic");
        touch(e.clientX, e.clientY, grand);
        return;
      }
      uiSound(el.matches(".door.open, .options button, .title-gate") ? "open" : "tap");
    };
    document.addEventListener("pointerdown", down, { capture: true, passive: true });
    return () => document.removeEventListener("pointerdown", down, { capture: true });
  }, []);
  return null;
}
