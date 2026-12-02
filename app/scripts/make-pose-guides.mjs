// Pose guides for live pictures (owner, 2026-12-03: "pose guides for the actresses", after "They are all replicated or
// similar or almost no diff posture or pose?!"). The picture model copies whatever body it is shown, so it is shown
// one: a plain grey artist's mannequin in the pose the moment asks for, sent beside the place and the faces as the
// pose to copy (api/picture). Nothing of anyone's look is in them, only the body's position. From app/:
//   node --env-file=.env.local scripts/make-pose-guides.mjs           draw any guide not yet drawn (assets/poses/<name>.png)
//   node --env-file=.env.local scripts/make-pose-guides.mjs --upload  ... and cut them to public/clips/poses and upload
// Each guide is looked at before it is used (the owner's rule: never pass a picture by its name alone).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const APP = join(ROOT, "app");
const OUT = join(ROOT, "assets", "poses");
// The poses (names match lib/server/plan.ts POSES): calm and theatrical, never a sexual or display pose.
export const GUIDES = {
  sit: "sitting on the front edge of a low stage, legs hanging down over the edge, hands resting on the edge beside the hips, upright back, seen from a three-quarter front angle",
  chair: "sitting upright on a plain wooden chair, knees together, hands resting in the lap, seen from a three-quarter front angle",
  kneel: "kneeling upright on the floor, sitting back on the heels, hands resting on the thighs, seen from a three-quarter front angle",
  bow: "taking a deep stage bow, seen exactly from the side: the upper body bent forward from the hips until nearly level with the floor, the head down below the shoulders, one arm hanging straight down toward the floor, the other arm held out behind the back, both feet flat on the floor, one foot a step behind the other, the legs straight",
  walk: "walking down three steps toward the camera, mid-stride, one hand on a rail at the side, looking ahead, seen from the front",
  stride: "walking across the floor from left to right, mid-stride, arms swinging naturally, seen exactly from the side",
  lean: "standing in three-quarter view, one hand resting on the back of a chair beside them, weight on one leg, legs together, head turned to the camera",
  back: "standing with its back to the camera, the whole body facing away from us, only the head turned to look back over its right shoulder toward the camera, arms loose at the sides; we see its back, its heels and the back of its legs",
  raise: "standing tall, one arm raised straight up above the head holding a short stick high, the other arm out to the side, chin lifted, seen from a three-quarter front angle",
  profile: "seen in profile, chin lifted, one arm stretched out forward in a broad declaiming gesture, the other hand on the chest, as if speaking a speech",
  recline: "lying on one side on the floor, propped up on one elbow, the head resting on that hand, the other arm along the body, knees together and slightly bent, seen from the front",
  crouch: "squatting down low with both knees bent and both feet flat on the floor, the back straight, one hand reaching forward to touch the floor in front of the feet, the head bowed looking at that hand, seen from a three-quarter front angle",
  arms: "standing with both arms flung wide open to the sides, palms up, head tipped back, as if receiving applause, seen from the front",
};
const prompt = (pose) => `A plain light-grey wooden artist's mannequin (a jointed drawing figure with a smooth featureless oval head, no face, no hair, no clothes, no anatomy, wooden ball joints), adult human proportions, ${pose}. The whole figure in frame with a little space around it, on a plain flat light-grey studio backdrop and floor, soft even light, no shadows to speak of, nothing else in the picture: no props except what the pose names, no text. Wide 16:9 picture.`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, ""), KEY = process.env.INFISTAR_API_KEY;
  if (!KEY) { console.error("no INFISTAR_API_KEY (run with --env-file=.env.local)"); process.exit(2); }
  const MODEL = process.env.MODEL_IMAGE_GEMINI ?? "gemini-3.1-flash-image";
  mkdirSync(OUT, { recursive: true });
  for (const [name, pose] of Object.entries(GUIDES)) {
    const f = join(OUT, `${name}.png`);
    if (existsSync(f)) continue;
    for (let t = 0; t < 2; t++) {
      try {
        const r = await fetch(`${new URL(BASE).origin}/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt(pose) }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "16:9" } } }), signal: AbortSignal.timeout(90_000) });
        const j = await r.json();
        const d = (j.candidates ?? []).flatMap((c) => c.content?.parts ?? []).map((p) => p.inlineData ?? p.inline_data).find((x) => x?.data);
        if (!d) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 160)}`);
        writeFileSync(f, Buffer.from(d.data, "base64"));
        console.log(`drew ${name}`);
        break;
      } catch (e) { console.error(`${name}: ${e.message}`); }
    }
  }
  if (process.argv.includes("--upload")) {
    const sharp = (await import("sharp")).default, { put } = await import("@vercel/blob");
    for (const f of [join(ROOT, ".env.local"), join(APP, ".env.local")]) if (existsSync(f)) try { process.loadEnvFile(f); } catch { /* ignore */ }
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) { console.error("BLOB_READ_WRITE_TOKEN missing"); process.exit(1); }
    for (const name of Object.keys(GUIDES)) {
      const from = join(OUT, `${name}.png`);
      if (!existsSync(from)) continue;
      const path = `clips/poses/${name}.jpg`, to = join(APP, "public", path);
      mkdirSync(dirname(to), { recursive: true });
      await sharp(from).resize({ width: 1024 }).jpeg({ quality: 85 }).toFile(to);
      await put(path, readFileSync(to), { access: "public", token, addRandomSuffix: false, allowOverwrite: true, contentType: "image/jpeg", cacheControlMaxAge: 3600 });
      console.log(`uploaded ${path}`);
    }
  }
}
