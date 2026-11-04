"use client";

import { useEffect } from "react";
import { uiSound } from "@/lib/uiSound";

/** Every button, link and door answers the finger the moment it touches (pointerdown, not click), across the whole site. */
export default function UiSounds() {
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      const el = (e.target as Element | null)?.closest?.("button, a[href], [role=button], .gate, .door.open");
      if (!el || (el as HTMLButtonElement).disabled) return;
      if (el.closest(".feather-spot")) return; // hidden things must not give themselves away by sound
      uiSound(el.matches(".door.open, .options button, .gate, .title-gate") ? "open" : "tap");
    };
    document.addEventListener("pointerdown", down, { capture: true, passive: true });
    return () => document.removeEventListener("pointerdown", down, { capture: true });
  }, []);
  return null;
}
