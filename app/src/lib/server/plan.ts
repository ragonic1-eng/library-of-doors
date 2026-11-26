// The shot plan of a live picture (api/picture), in the one shape the route uses.
export type Plan = { moment: string; camera: string; heroine: string; undressed: string[]; people: { key: string; where: string; pose: string; hands: string; face: string }[]; things: string[]; lasting: string[]; contact: string; light: string };

// A plan as the route can use it, whatever shape the planner sent. Not every maker keeps to the schema (live,
// 2026-11-26 23:37: Claude Haiku sent "people" as an object keyed by person, and the route fell over on it: no picture).
const planStr = (v: unknown): string => (typeof v === "string" ? v.trim() : v == null ? "" : Array.isArray(v) ? v.map(planStr).filter(Boolean).join("; ") : typeof v === "object" ? Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${planStr(x)}`).join("; ") : String(v));
const planList = (v: unknown): string[] => (Array.isArray(v) ? v.map(planStr).filter(Boolean) : v && typeof v === "object" ? Object.entries(v as Record<string, unknown>).map(([k, x]) => (x === true ? k : `${k}: ${planStr(x)}`)) : planStr(v) ? [planStr(v)] : []);
export function tidyPlan(j: unknown): Plan | null {
  if (!j || typeof j !== "object" || Array.isArray(j)) return null;
  const o = j as Record<string, unknown>;
  const raw: unknown[] = Array.isArray(o.people) ? o.people : o.people && typeof o.people === "object" ? Object.entries(o.people as Record<string, unknown>).map(([key, x]) => (x && typeof x === "object" && !Array.isArray(x) ? { key, ...(x as object) } : { key, pose: planStr(x) })) : [];
  const people = raw.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)).map((x) => ({ key: planStr(x.key), where: planStr(x.where), pose: planStr(x.pose), hands: planStr(x.hands), face: planStr(x.face) })).filter((x) => x.key);
  const moment = planStr(o.moment);
  return moment ? { moment, camera: planStr(o.camera), heroine: planStr(o.heroine) || "none", undressed: planList(o.undressed), people, things: planList(o.things), lasting: planList(o.lasting), contact: planStr(o.contact), light: planStr(o.light) } : null;
}
