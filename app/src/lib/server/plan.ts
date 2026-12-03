// The shot plan of a live picture (api/picture), in the one shape the route uses.
export type Plan = { moment: string; camera: string; heroine: string; undressed: string[]; people: { key: string; where: string; pose: string; hands: string; face: string }[]; things: string[]; lasting: string[]; contact: string; light: string; extras: string[] };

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
  return moment ? { moment, camera: planStr(o.camera), heroine: planStr(o.heroine) || "none", undressed: planList(o.undressed), people, things: planList(o.things), lasting: planList(o.lasting), contact: planStr(o.contact), light: planStr(o.light), extras: planList(o.extras) } : null;
}

// The calm poses an undressed person may be drawn in on Venice (owner's rule: nudity yes, a sexual pose or act never).
// The one the moment's words point to, else one chosen from the beat, and never the pose the last picture used.
const POSES: { name: string; when: RegExp; text: string }[] = [
  { name: "sit", when: /\b(sit|sits|sat|seat|seated|perch\w*)\b/i, text: "sitting upright on something in the place (a low wall, a step, a chair) a few steps from the camera, knees together, hands resting in the lap, an ordinary calm expression" },
  { name: "walk", when: /\b(walk\w*|cross\w*|stroll\w*|pac\w*|step\w* (?:away|across|forward))\b/i, text: "walking slowly across the place a few steps from the camera, seen from the side, mid-stride, arms loose, looking ahead" },
  { name: "back", when: /\b(turn\w* away|looks? back|over (?:her|his|the) shoulder|back to)\b/i, text: "standing with the back half-turned to the camera a few steps away, looking back over one shoulder at it, arms loose at the sides" },
  { name: "lean", when: /\b(lean\w*|rests? (?:a|one|her|his) hand)\b/i, text: "standing in three-quarter view a few steps away, one hand resting on something beside them (a wall, a tree, a chair back), legs together, looking towards the camera" },
  // Three more (owner, 2026-12-02: "almost no diff posture or pose"): five poses, most moments landing on "stand".
  { name: "kneel", when: /\b(kneel\w*|knelt|crouch\w*|squat\w*)\b/i, text: "kneeling upright on the floor a few steps from the camera, sitting back on the heels, hands resting on the thighs, looking at the camera" },
  { name: "profile", when: /\b(declaim\w*|recit\w*|speech|address\w*|turn\w* to (?:the|them))\b/i, text: "seen in profile a few steps away, chin lifted, one arm raised in a broad gesture as if speaking to someone off to the side" },
  { name: "close", when: /\b(face|eyes|smil\w*|whisper\w*|lean\w* (?:in|close))\b/i, text: "a close shot from the shoulders up, a step from the camera, head tilted, looking straight into it with a faint smile" },
  { name: "stand", when: /\b(stand\w*|stood|wait\w*)\b/i, text: `a few steps from the camera, facing it, ${"standing straight and relaxed, weight on both feet, legs together, arms hanging loosely at the sides, hands empty and resting against the outer thighs, an ordinary calm expression"}` },
];
export function poseFor(words: string, beat: string, last: string, who: string): { name: string; text: string } {
  const lastPose = last.split("|")[1] === who ? last.split("|")[2] : "";
  const hinted = POSES.find((p) => p.when.test(words) && p.name !== lastPose);
  if (hinted) return hinted;
  let h = 0; for (const c of beat) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const free = POSES.filter((p) => p.name !== lastPose);
  return free[h % free.length];
}

/** How close the camera stands, from the planner's own words for it, else varied by the beat (owner, 2026-12-02: "They
 *  are all replicated or similar": every picture on Venice was the whole place from where its plate was taken). */
export type ShotSize = "wide" | "medium" | "close";
export function shotSize(camera: string, beat: string, last: string): ShotSize {
  if (/\b(close|tight|head|face|portrait|shoulders?)\b/i.test(camera)) return "close";
  if (/\b(medium|mid|waist|knees?|cowboy|three-quarter)\b/i.test(camera)) return "medium";
  if (/\b(wide|long|full|establishing|whole)\b/i.test(camera)) return "wide";
  const was = last.split("|")[3] as ShotSize | undefined;
  let h = 0; for (const c of beat) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const free = (["wide", "medium", "close"] as ShotSize[]).filter((x) => x !== was);
  return free[h % free.length];
}

/** The pose guide (a grey mannequin, clips/poses/<name>.jpg: scripts/make-pose-guides.mjs) for what the story has the
 *  person do (owner, 2026-12-03: "pose guides for the actresses"). The picture model copies a body it is shown far
 *  better than a pose it is told; told "she sits on the edge of the stage", it drew her standing about half the time.
 *  The story's own words are read first, then the plan's. Null when nothing matches: the model poses them itself. */
const GUIDE_WORDS: [string, RegExp][] = [
  ["bow", /\b(bow|bows|bowed|bowing|curtsey\w*|curtsy\w*)\b/i],
  ["kneel", /\b(kneel\w*|knelt|on (?:her|his|their) knees)\b/i],
  ["walk", /\b(?:walk\w*|come\w*|came|step\w*|go\w*|went|run\w*|ran)\s+(?:\w+\s+){0,3}down\b|\bdescend\w*|\bdown the (?:little )?(?:side )?steps\b/i],
  ["recline", /\b(lies|lying|lay|lays|reclin\w*|stretch\w* out)\b/i],
  ["crouch", /\b(crouch\w*|squat\w*|stoop\w*)\b/i],
  ["sit", /\b(?:sit\w*|sat|seated|perch\w*)\b.{0,40}\b(?:edge|lip|front of the stage)\b|\blegs? (?:dangl\w*|hang\w*|swing\w*) over\b/i],
  ["chair", /\b(sit|sits|sat|sitting|seated|perch\w*)\b/i],
  ["lean", /\b(lean\w*|rests? (?:a|one|her|his) hand on)\b/i],
  ["back", /\b(turn\w* (?:her|his|their) back|turn\w* away|back to (?:you|the)|over (?:her|his|their) shoulder)\b/i],
  ["raise", /\b(?:rais\w*|lift\w*|hold\w*|holds|brandish\w*)\b.{0,40}\b(?:high|above (?:her|his|their) head|aloft|overhead|in the air)\b|\baloft\b/i],
  ["arms", /\b(?:arms?)\b.{0,15}\b(?:wide|open|outstretch\w*|flung)\b|\bflings? (?:her|his|their) arms\b/i],
  ["profile", /\b(declaim\w*|recit\w*|speech|orat\w*|address\w* the)\b/i],
  ["stride", /\b(walk\w*|stroll\w*|cross\w* the|pac\w*|march\w*|strid\w*)\b/i],
];
export function guideFor(...texts: string[]): string | null {
  for (const t of texts) { if (!t) continue; const hit = GUIDE_WORDS.find(([, re]) => re.test(t)); if (hit) return hit[0]; }
  return null;
}
