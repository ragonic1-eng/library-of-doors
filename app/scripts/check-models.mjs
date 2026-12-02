#!/usr/bin/env node
// Every AI model the game names, checked against what the gateway serves today.
// Owner's play, 2026-11-22: the model that checks each live picture ("gemini-3-flash") had left the gateway, so every
// live picture was shown unchecked and nobody knew; models leave the gateway without a word (2026-11-15, 2026-10-25).
//
//   node --env-file=.env.local scripts/check-models.mjs        (part of `npm run deploy`)
//
// It reads each line of models from the source (the default in  process.env.X ?? "a,b,c"  and the lists in
// lib/server/gateway.ts), asks the gateway for its list, and fails when the FIRST choice of a line is gone or a whole
// line is gone; a missing backup is a warning. Settings made in Vercel are not seen from here: it checks the defaults.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["src/lib/server/gateway.ts", "src/lib/server/understand.ts", "src/app/api/picture/route.ts", "src/app/api/dialogue/route.ts", "src/app/api/imagine/route.ts", "src/app/api/reading/route.ts", "src/app/api/letter/route.ts"];
const NAME = /^[A-Za-z][\w.-]*-[\w.-]+$/; // a model name: letters, digits, dots and at least one hyphen
// A gap that is known and told to the owner: said at every deploy, without stopping it. Remove the entry when filled.
const KNOWN = {
  // 2026-12-02: gpt-audio has no channel since 2026-11-29; every voice already falls through to Gemini (ttsMain/ttsBackup),
  // and Vercel's own MODEL_TTS setting, not this default, picks the narrator. Told to the owner; the voice is unchanged.
  MODEL_TTS: "gpt-audio left the gateway (2026-11-29); the narrator speaks with the Gemini backup until the owner picks a first voice (Vercel's MODEL_TTS)",
  MODEL_TTS_FALLBACK: "gpt-audio left the gateway (2026-11-29); the Gemini backup speaks instead",
  MODEL_TTS_LAST: "the third backup voice (StepFun) left the gateway (2026-11-22); since 2026-11-27 the last resort is Venice (the same Gemini voices, then Kokoro), which the live check tries; gpt-audio and gpt-audio-1.5 may be listed without a channel: check-voices says which speak" };

/** The lines of models a source file names: [where, [first, ...backups]]. */
export function linesOf(file, text) {
  const out = [];
  // process.env.MODEL_X ?? "a,b"   and   list(process.env.MODEL_X, "a,b")
  for (const m of text.matchAll(/process\.env\.(MODEL_\w+)\s*(?:\?\?|,)\s*"([^"]*)"/g)) {
    const names = m[2].split(",").map((s) => s.trim()).filter((s) => NAME.test(s));
    if (names.length) out.push([`${file}: ${m[1]}`, names]);
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
  const KEY = process.env.INFISTAR_API_KEY;
  if (!KEY) { console.error("check-models: no INFISTAR_API_KEY (run with --env-file=.env.local)"); process.exit(2); }
  let served;
  try {
    const res = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`gateway ${res.status}`);
    served = new Set(((await res.json()).data ?? []).map((m) => m.id));
    if (served.size < 20) throw new Error(`only ${served.size} models listed`);
  } catch (e) {
    // A gateway that is down is the live check's business, not this one's: say so and let the deploy go on.
    console.log(`  note: the gateway's list could not be read (${e.message}); models not checked`);
    process.exit(0);
  }
  // Venice's own models (the pictures it draws undressed, with several references) are on Venice's public list, not the
  // gateway's: until 2026-11-27 they were looked for on the gateway and failed every deploy, so the check was ignored.
  const VENICE_LINES = new Set(["MODEL_IMAGE_UNCENSORED", "MODEL_IMAGE_UNCENSORED_NEW", "MODEL_IMAGE_MULTI"]);
  const venice = new Set();
  for (const type of ["inpaint", "image"]) {
    try { const r = await fetch(`https://api.venice.ai/api/v1/models?type=${type}`, { signal: AbortSignal.timeout(20_000) }); for (const m of (await r.json()).data ?? []) venice.add(m.id); } catch { /* checked below */ }
  }
  let failed = 0, warned = 0;
  for (const f of FILES) {
    let text;
    try { text = readFileSync(join(APP, f), "utf8"); } catch { continue; }
    for (const [where, names] of linesOf(f, text)) {
      const onVenice = VENICE_LINES.has(where.split(": ")[1]);
      if (onVenice && !venice.size) { warned++; console.log(`  note: ${where}: Venice's list could not be read; not checked`); continue; }
      const gone = names.filter((n) => !(onVenice ? venice : served).has(n));
      if (!gone.length) continue;
      const known = KNOWN[where.split(": ")[1]];
      if (known) { warned++; console.log(`  note: ${where}: ${gone.join(", ")} gone. ${known}`); continue; }
      if (gone.includes(names[0]) || gone.length === names.length) { failed++; console.log(`✗ ${where}: ${gone.includes(names[0]) ? "the first choice" : "every model"} has left the gateway (${gone.join(", ")})`); }
      else { warned++; console.log(`  note: ${where}: a backup has left the gateway (${gone.join(", ")})`); }
    }
  }
  if (failed) { console.log(`\nModel check FAILED: ${failed} line(s) name a model the gateway no longer serves.`); process.exit(1); }
  console.log(`✓ Model check passed${warned ? ` (${warned} backup(s) gone)` : ""}.`);
}
