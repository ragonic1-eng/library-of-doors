// Vibration for moments that should land in her hand (owner, 2026-10-28). Android browsers support it; iPhones
// ignore navigator.vibrate entirely, so every call is a quiet no-op there and nothing else depends on it.
import type { Haptic } from "@/lib/story/types";

const PATTERNS: Record<Haptic, number[]> = {
  jolt: [140],
  heartbeat: [55, 110, 70],
  shiver: [18, 35, 18, 35, 18, 35, 18],
  tap: [12],
};

/** Whether this phone can vibrate from a web page at all (decides if the setting is shown). */
export const canVibrate = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export function buzz(kind: Haptic, on: boolean) {
  if (!on || !canVibrate()) return;
  try { navigator.vibrate(PATTERNS[kind]); } catch { /* blocked until her first tap, or not allowed */ }
}
