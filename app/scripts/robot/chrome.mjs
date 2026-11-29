// A headless Chrome driven over its own remote-control protocol (DevTools Protocol), with nothing to install: the
// computer's Chrome or Edge, and Node's own WebSocket. The robot player (scripts/robot/run.mjs) uses it.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BROWSERS = [
  process.env.ROBOT_CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Start a headless browser and open one page. Returns { send, on, close }. */
export async function openBrowser({ width = 844, height = 390, mobile = true } = {}) {
  const exe = BROWSERS.find((b) => existsSync(b));
  if (!exe) throw new Error("no Chrome or Edge found (set ROBOT_CHROME)");
  const profile = mkdtempSync(join(tmpdir(), "lod-robot-"));
  const port = 9300 + Math.floor(Math.random() * 600);
  const proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--mute-audio", `--window-size=${width},${height}`, "about:blank"], { stdio: "ignore" });
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(250);
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch { /* not up yet */ }
  }
  if (!page) { proc.kill(); throw new Error("the browser did not start"); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const waiting = new Map(), handlers = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(typeof m.data === "string" ? m.data : m.data.toString());
    if (msg.id && waiting.has(msg.id)) { const { res, rej } = waiting.get(msg.id); waiting.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
    else if (msg.method) for (const h of handlers.get(msg.method) ?? []) h(msg.params);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const n = ++id; waiting.set(n, { res, rej }); ws.send(JSON.stringify({ id: n, method, params })); });
  const on = (method, h) => handlers.set(method, [...(handlers.get(method) ?? []), h]);
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile });
  if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const close = async () => { try { ws.close(); } catch {} proc.kill(); await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch {} };
  return { send, on, close };
}

/** Run a function's source in the page and return its value (JSON). */
export async function evaluate(send, expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}

/** A real tap at the centre of the first visible element matching a CSS selector or holding this text. */
export async function tap(send, { selector, text }) {
  const at = await evaluate(send, `(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05; };
    const all = ${selector ? `[...document.querySelectorAll(${JSON.stringify(selector)})]` : `[...document.querySelectorAll("button, a, [role=button], input, textarea, p, span, div")]`};
    const want = ${JSON.stringify((text ?? "").toLowerCase())};
    const hits = all.filter((e) => vis(e) && (!want || (e.innerText || e.value || e.getAttribute("aria-label") || e.title || "").toLowerCase().includes(want)));
    const e = hits.sort((a, b) => (a.innerText || "").length - (b.innerText || "").length)[0];
    if (!e) return null;
    const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!at) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
  return true;
}

export { sleep };
