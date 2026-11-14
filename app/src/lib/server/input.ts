// Server-only: request bodies are checked and bounded before anything is spent on them (bug audit, 2026-10-28:
// a malformed body crashed /api/dialogue with a TypeError, and any length of text could be sent to the paid models).
import { newProfile } from "@/lib/state/profile";
import type { Profile } from "@/lib/story/types";

export const LIMITS = { line: 500, ttsText: 600, turns: 30, turnText: 800, name: 40, memory: 40, journal: 200 };

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number): string | undefined => (typeof v === "string" ? v.slice(0, max) : undefined);

/** A request's JSON, or null when it is not JSON at all. */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}

/** A player's profile from a request: every field present and of the right kind, long lists cut down. An older save
 *  or a hand-made body never reaches the code as something it cannot read. */
export function cleanProfile(v: unknown): Profile {
  const p = obj(v), base = newProfile(str(p.name, LIMITS.name) || "Aurie");
  const record = <T,>(x: unknown, fallback: T) => (x && typeof x === "object" && !Array.isArray(x) ? (x as T) : fallback);
  const list = <T,>(x: unknown, max: number): T[] => (Array.isArray(x) ? (x as T[]).slice(-max) : []);
  return {
    ...base,
    ...p,
    name: base.name,
    traits: { ...base.traits, ...record(p.traits, {}) },
    relics: list<string>(p.relics, 50).filter((r) => typeof r === "string"),
    completed: list<string>(p.completed, 50).filter((r) => typeof r === "string"),
    flags: record(p.flags, {}),
    vars: record(p.vars, {}),
    memory: list<string>(p.memory, LIMITS.memory).filter((m) => typeof m === "string").map((m) => m.slice(0, 300)),
    recall: Object.fromEntries(Object.entries(record<Record<string, unknown>>(p.recall, {})).slice(0, 8).map(([book, items]) => [book.slice(0, 40), list<Record<string, unknown>>(items, 80)
      .filter((r) => r && typeof r.her === "string" && typeof r.at === "string" && Array.isArray(r.by))
      .map((r) => ({ ...(typeof r.id === "string" ? { id: r.id.slice(0, 20) } : {}), at: String(r.at).slice(0, 80), by: (r.by as unknown[]).filter((b): b is string => typeof b === "string").slice(0, 8).map((b) => b.slice(0, 40)), her: String(r.her).slice(0, 200), ...(typeof r.then === "string" ? { then: r.then.slice(0, 200) } : {}) }))])),
    relations: record(p.relations, {}),
    echoes: list<Profile["echoes"][number]>(p.echoes, 40).filter((e) => e && typeof e.text === "string"),
    playerModel: record(p.playerModel, {}),
    journal: list<NonNullable<Profile["journal"]>[number]>(p.journal, LIMITS.journal).filter((j) => j && typeof j.scene === "string"),
  } as Profile;
}

/** The talk so far: only player and character turns with text, the last few, each bounded. */
export function cleanHistory(v: unknown): { role: "player" | "character"; text: string }[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((t) => t && (t.role === "player" || t.role === "character") && typeof t.text === "string" && t.text.trim())
    .slice(-LIMITS.turns)
    .map((t) => ({ role: t.role, text: t.text.slice(0, LIMITS.turnText) }));
}

export const cleanString = str;
