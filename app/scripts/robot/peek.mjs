// A quick look: open the game at a scene with a prepared save, all AI calls blocked, and screenshot it.
//   node scripts/robot/peek.mjs <book> <scene> <out.png> [site] [waitMs]
import { writeFileSync } from "node:fs";
import { openBrowser, evaluate, sleep } from "./chrome.mjs";
const [book = "coraline", scene = "1.4", out = "peek.png", site = "https://library-of-doors.vercel.app", wait = "6000"] = process.argv.slice(2);
const b = await openBrowser();
try {
  await b.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*" }] });
  b.on("Fetch.requestPaused", (e) => { const u = e.request.url; if (/\/api\/(version|playlog)/.test(u)) return b.send("Fetch.continueRequest", { requestId: e.requestId }); console.log("blocked", e.request.method, u.replace(site, "")); return b.send("Fetch.fulfillRequest", { requestId: e.requestId, responseCode: 503, body: Buffer.from('{"error":"robot"}').toString("base64") }); });
  await b.send("Page.navigate", { url: site });
  await sleep(1500);
  await evaluate(b.send, `(() => { const p = { name: "Aurie", traits: { mercy: 0, loyalty: 0, courage: 0, faith: 0 }, relics: [], completed: [], flags: {}, vars: {}, memory: [], relations: {}, echoes: [], position: { book: ${JSON.stringify(book)}, scene: ${JSON.stringify(scene)} }, places: { ${JSON.stringify(book)}: ${JSON.stringify(scene)} } }; localStorage.setItem("library-of-doors.profile.v1", JSON.stringify(p)); localStorage.setItem("lod.dedication", "1"); return true; })()`);
  await b.send("Page.navigate", { url: `${site}/play/${book}` });
  await sleep(Number(wait));
  const shot = await b.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log("text on screen:", (await evaluate(b.send, "document.body.innerText")).replace(/\s+/g, " ").slice(0, 400));
} finally { await b.close(); }
