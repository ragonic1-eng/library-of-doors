// The robot's screen checks, shared by the walks (run.mjs) and the her-player (her.mjs).
/** Words that sit over other words: visible text boxes that overlap and are not one inside the other. */
export const OVERLAP = `(() => {
  const boxes = [];
  // Words scrolled out of a box that scrolls (free play's lines above the newest) are not shown, so not covered
  // (2026-12-02: upright, her own scrolled-off line was reported under the how-to card).
  const clipped = (el, r) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowY === "visible" && s.overflowX === "visible") continue; const c = a.getBoundingClientRect(); const seen = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top); if (seen < r.height * 0.5) return true; } return false; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.replace(/\\s+/g, " ").trim(); if (t.length < 3) continue;
    const el = n.parentElement; const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || +s.opacity < 0.2) continue;
    let o = el, faded = false; while (o) { if (+getComputedStyle(o).opacity < 0.2) { faded = true; break; } o = o.parentElement; } if (faded) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 4 && r.height > 6 && r.bottom > 0 && r.top < innerHeight && !clipped(el, r)) boxes.push({ el, t: t.slice(0, 50), r: { l: r.left, t: r.top, w: r.width, h: r.height } });
  }
  // Words under a full-screen layer (the title art, the scene's picture, the "turn your phone" screen) are hidden, not
  // overlapped: she cannot see them, so they are left out.
  const big = (e) => { const r = e.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.5; };
  const hiddenUnder = (b) => {
    const top = document.elementFromPoint(b.r.l + b.r.w / 2, b.r.t + b.r.h / 2);
    if (!top || top === b.el || b.el.contains(top) || top.contains(b.el)) return false;
    for (let e = top; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (big(e) && !e.contains(b.el)) return true;
    return false;
  };
  for (let k = boxes.length - 1; k >= 0; k--) if (hiddenUnder(boxes[k])) boxes.splice(k, 1);
  const hits = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const w = Math.min(a.r.l + a.r.w, b.r.l + b.r.w) - Math.max(a.r.l, b.r.l), h = Math.min(a.r.t + a.r.h, b.r.t + b.r.h) - Math.max(a.r.t, b.r.t);
    if (w > 6 && h > Math.min(a.r.h, b.r.h) * 0.4) hits.push(a.t + "  OVER  " + b.t);
  }
  // And words that something else is drawn on top of (a button, a tab, a panel): the page is asked what is topmost at
  // the start, middle and end of each line of words (2026-11-29: the side tab sat on "YOUR TURN" and no text check saw it).
  const name = (e) => (e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\\s+/).slice(0, 2).join(".") : "")) + (e.innerText ? ' "' + e.innerText.replace(/\\s+/g, " ").trim().slice(0, 30) + '"' : "");
  // Only something that paints covers words: an empty frame with no background draws nothing (the folded drawer's box);
  // the development build's own badge (nextjs-portal) is not the game.
  const paints = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { if (x.tagName.toLowerCase() === "nextjs-portal") return false; const v = getComputedStyle(x); if (v.visibility === "hidden" || +v.opacity < 0.2) return false; } const s = getComputedStyle(e); return /^(img|svg|video|canvas|path|button|input|textarea)$/i.test(e.tagName) || (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || s.backgroundImage !== "none" || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); };
  for (const b of boxes) {
    const y = b.r.t + b.r.h / 2, xs = [b.r.l + 3, b.r.l + b.r.w / 2, b.r.l + b.r.w - 3];
    const tops = xs.map((x) => document.elementFromPoint(x, y)).filter((top) => top && top !== b.el && !b.el.contains(top) && !top.contains(b.el) && paints(top));
    if (tops.length >= 1) hits.push(b.t + "  COVERED BY  " + name(tops[0]));
  }
  // And what she must tap: buttons, fields and the games' marks (the spot to find, its glint) must not be under anything
  // that paints (2026-11-29: the open playback drawer sat on the 2.4 search game's spot; "find spots always on screen").
  for (const el of document.querySelectorAll("button, input, textarea, [role=button], .find-hint, .find-glint, .find-found")) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || s.visibility === "hidden" || s.display === "none" || r.bottom < 0 || r.top > innerHeight) continue;
    let faded = false; for (let o = el; o; o = o.parentElement) if (+getComputedStyle(o).opacity < 0.2) { faded = true; break; } if (faded) continue;
    if (clipped(el, r)) continue; // scrolled out of its box: not on screen to tap
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || top === el || el.contains(top) || top.contains(el) || !paints(top)) continue;
    let hidden = false; for (let e = top; e && e !== document.body; e = e.parentElement) if (big(e) && !e.contains(el)) { hidden = true; break; } if (hidden) continue;
    hits.push((el.innerText || el.getAttribute("aria-label") || el.className || el.tagName).toString().replace(/\\s+/g, " ").trim().slice(0, 40) + "  (to tap)  COVERED BY  " + name(top));
  }
  return [...new Set(hits)].slice(0, 12);
})()`;

