// After every deploy: prove the live site can actually talk and speak, not just that the page loads.
// 2026-11-04: a deploy was reported done while every conversation and voice failed (Vercel still held the old
// gateway key, 401 "Invalid token"); the only check had been that the start page showed its text.
// Usage: node scripts/check-live.mjs [site]   (default https://library-of-doors.vercel.app). Exits 1 on any failure.
const SITE = (process.argv[2] ?? "https://library-of-doors.vercel.app").replace(/\/$/, "");
let failed = 0;
const fail = (m) => { failed++; console.log(`✗ ${m}`); };
const ok = (m) => console.log(`✓ ${m}`);
const get = (path) => fetch(`${SITE}${path}`, { signal: AbortSignal.timeout(40_000) });

// 1. The start page and a book page load.
for (const p of ["/", "/play/sandman"]) {
  const r = await get(p).catch((e) => ({ ok: false, status: String(e) }));
  r.ok ? ok(`${p} loads`) : fail(`${p} answers ${r.status}`);
}

// 1b. The start page names every book page, so the offline worker keeps them on the phone (2026-11-12: the doors
// replaced the links the worker used to read, no book was kept, and with no connection a door led back to the start).
try {
  const html = await (await get("/")).text();
  const named = (html.match(/data-books="([^"]*)"/) ?? [])[1] ?? "";
  named.split(" ").includes("/play/sandman") ? ok(`offline: the start page names the book pages to keep (${named})`) : fail("offline: the start page names no book pages (data-books): with no connection every door leads back to the start");
} catch (e) { fail(`offline check could not run: ${e}`); }

// 2. One real (tiny) call through the gateway with the key Vercel holds: conversations and live voices need it.
try {
  const j = await (await get("/api/dialogue?warm=1")).json();
  if (j.warmed && j.main === false) ok(`characters reply through the backup model ${j.model} (${j.ms} ms); NOTE: the main reply model is not answering at the gateway right now`);
  else if (j.warmed) ok(`gateway answers with the live key (${j.ms} ms)`);
  else fail("gateway refused the live call: conversations and character voices are down. Check INFISTAR_API_KEY in Vercel (Settings > Environment Variables), then redeploy");
} catch (e) { fail(`dialogue warm-up could not run: ${e}`); }

// 2b. One real spoken line (owner, 2026-11-12: "the app is not reading out AI generated reply": every voice model had
// lost its channel at the gateway, and the deploy that day passed because nothing asked for a voice).
try {
  const r = await fetch(`${SITE}/api/tts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "You called me, sister.", bookId: "sandman", character: "death" }), signal: AbortSignal.timeout(60_000) });
  const type = r.headers.get("content-type") ?? "";
  const size = r.ok ? (await r.arrayBuffer()).byteLength : 0;
  r.ok && /audio/.test(type) && size > 5000 ? ok(`a character speaks (${Math.round(size / 1024)} KB of voice)`) : fail(`no character voice (${r.status}): every voice model refused, so live replies are silent. Run  node --env-file=.env.local scripts/check-voices.mjs  to see which models the gateway still serves`);
} catch (e) { fail(`voice check could not run: ${e}`); }

// 2c. The backup voice (2026-11-27: the gateway's voice models left or lost their channel, and every live reply was
// silent for twenty minutes): Venice must speak, in a character's Gemini voice and in the plain one.
try {
  const v = (await (await fetch(`${SITE}/api/tts?venice=1`, { signal: AbortSignal.timeout(60_000) })).json()).venice ?? {};
  /^ok/.test(v.gemini ?? "") ? ok(`the backup voice speaks at Venice (Gemini voices: ${v.gemini}; plain: ${v.plain})`) : fail(`the backup voice at Venice does not speak (Gemini voices: ${v.gemini ?? "?"}; plain: ${v.plain ?? "?"}): when the gateway's voices are down, replies will be silent`);
} catch (e) { fail(`backup voice check could not run: ${e}`); }

// 3. Recorded media come from the media store named in the built page, and play as audio.
try {
  const html = await (await get("/play/sandman")).text();
  const chunks = [...new Set(html.match(/\/_next\/static\/[^"']+\.js/g) ?? [])];
  let base;
  for (const c of chunks) {
    const m = (await (await get(c)).text()).match(/"(https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/clips)"/);
    if (m) { base = m[1]; break; }
  }
  if (!base) fail("the built page has no media-store address (NEXT_PUBLIC_CLIP_BASE missing at build): no pictures, music or narration");
  else {
    const r = await fetch(`${base}/sandman/audio/music/library.mp3`, { method: "HEAD", signal: AbortSignal.timeout(20_000) });
    r.ok && /audio/.test(r.headers.get("content-type") ?? "") ? ok("media store serves the music") : fail(`media store answers ${r.status} for the Library theme`);
  }
} catch (e) { fail(`media check could not run: ${e}`); }

// 6. The live pictures she asks for really come (owner's play, 2026-12-02: Miss Forcible undressed in the theatre, two
// waits of 70 to 80 s and "The picture would not come", after a deploy this check had passed; owner: "I cannot believe
// your words until I see permanent fix"). Three real moments are drawn on the live site after every deploy: a dressed
// one, an undressed one where the place has its empty picture (the theatre itself), and an undressed one where it has
// none. Each must come back as a picture inside her wait. They cost a few cents and count toward the day's pictures;
// `--no-pictures` skips them (never for a deploy that touches api/picture, the plates, the sheets or the gate).
if (!process.argv.includes("--no-pictures")) {
  const moments = [
    ["a dressed picture (the fog garden)", { bookId: "coraline", sceneId: "1.4", line: "*I take the cup of tea Miss Spink holds out to me.*", beat: [{ who: "narrator", text: "Miss Spink holds a cup of tea out to you across the wet grass, the fog close around the garden." }, { who: "spink", text: "Drink it while it's hot, dear." }] }],
    ["an undressed picture where the place has its empty picture (the theatre)", { bookId: "coraline", sceneId: "2.5", line: "Miss Forcible lets her gown fall and stands naked on the stage.", beat: [{ who: "narrator", text: "Up on the stage, Young Miss Forcible's ivory silk slips from her shoulders and falls to the boards in a soft pool. She stands naked under the footlights, chin lifted, the dagger bright in her hand." }, { who: "young-spink", text: "Ladies and dogs, the leading lady has gone starkers!" }] }],
    ["an undressed picture where the place has none (Desire's red room)", { bookId: "sandman", sceneId: "5.2d", line: "Take the coat off, Desire.", beat: [{ who: "narrator", text: "Desire shrugs, and the red coat slides to the floor. Desire stands naked in the red room, smiling, one hand on the back of the chair." }, { who: "desire", text: "There. Nothing up my sleeves, sister." }] }],
  ];
  const WAIT = 60_000; // longer than this and she has stopped waiting
  await Promise.all(moments.map(async ([what, body]) => {
    const T = Date.now();
    try {
      const seen = body.beat.filter((b) => b.who === "narrator").map((b) => b.text).join(" ");
      const r = await fetch(`${SITE}/api/picture`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, marks: [], text: `She has just done or said this: ${body.line.replace(/\*/g, "")} ${seen}` }), signal: AbortSignal.timeout(95_000) });
      const ms = Date.now() - T, size = r.ok ? (await r.arrayBuffer()).byteLength : 0;
      if (r.status === 429) { ok(`${what}: not tried, today's pictures are used up (${(await r.text()).slice(0, 80)})`); return; }
      if (!(r.ok && /^image\//.test(r.headers.get("content-type") ?? "") && size > 20_000)) fail(`${what} did not come (${r.status} after ${Math.round(ms / 1000)} s): she would see "The picture would not come". Read the reason: npx vercel logs --no-branch --environment production --since 5m --query picture --json`);
      else if (ms > WAIT) fail(`${what} came, but after ${Math.round(ms / 1000)} s (more than ${WAIT / 1000} s): too long a wait`);
      else ok(`${what} came in ${Math.round(ms / 1000)} s (${Math.round(size / 1024)} KB)`);
    } catch (e) { fail(`${what}: the picture check could not run: ${e}`); }
  }));
}

console.log(failed ? `\n${failed} live check(s) FAILED: do not report the deploy as done.` : "\nLive site checks passed.");
process.exit(failed ? 1 : 0);
