"use client";

import { useEffect, useState } from "react";
import { DevLock } from "@/components/DevMenu";
import { canVibrate } from "@/lib/story/haptics";
import { uiSound } from "@/lib/uiSound";

// Settings on the main menu (owner, 2026-11-25: "There is also no setting in main menu"). The same settings as inside a
// book, kept in the same places (lod.volVoice, lod.volMusic, lod.volSfx, lod.music, lod.sfx, lod.textScale,
// lod.vibrate, lod.phoneVoice), so what she sets here is what every book opens with. Developer mode is switched on here
// too, with the owner's code (this browser session only).
const read = (k: string, d: string) => { try { return localStorage.getItem(`lod.${k}`) ?? d; } catch { return d; } };
const write = (k: string, v: string) => { try { localStorage.setItem(`lod.${k}`, v); } catch { /* private mode */ } };
const devNow = () => { try { return sessionStorage.getItem("lod.devUnlocked") === "1"; } catch { return false; } };
const LEVELS = [["volVoice", "Narration & voices"], ["volMusic", "Background music"], ["volSfx", "Sound effects & ambience"]] as const;
const SIZES = [[1, "Normal"], [1.15, "Large"], [1.3, "Larger"]] as const;

export default function TitleSettings({ onClose, fs, onFullscreen }: { onClose: () => void; fs: { on: boolean; can: boolean }; onFullscreen: () => void }) {
  const [vol, setVol] = useState({ volVoice: 1, volMusic: 1, volSfx: 1 });
  const [on, setOn] = useState({ music: true, sfx: true, vibrate: true, phoneVoice: false });
  const [text, setText] = useState(1);
  const [dev, setDev] = useState(false);
  const [lock, setLock] = useState(false);

  useEffect(() => {
    const num = (k: string) => { const n = Number(read(k, "1")); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1; };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the settings live in localStorage, read after mount
    setVol({ volVoice: num("volVoice"), volMusic: num("volMusic"), volSfx: num("volSfx") });
    setOn({ music: read("music", "on") !== "off" && read("titleMusic", "on") !== "off", sfx: read("sfx", "on") !== "off", vibrate: read("vibrate", "on") !== "off", phoneVoice: read("phoneVoice", "off") === "on" });
    setText(Number(read("textScale", "1")) || 1);
    setDev(devNow());
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const level = (k: (typeof LEVELS)[number][0], v: number) => {
    setVol((o) => ({ ...o, [k]: v }));
    write(k, String(v));
    if (k === "volMusic") document.dispatchEvent(new CustomEvent("lod:music")); // TitleControls: the theme follows at once
  };
  const flip = (k: keyof typeof on) => {
    const next = !on[k];
    setOn((o) => ({ ...o, [k]: next }));
    write(k, next ? "on" : "off");
    if (k === "music") { write("titleMusic", next ? "on" : "off"); document.dispatchEvent(new CustomEvent("lod:music")); }
    if (k === "sfx" && next) uiSound("tap");
    if (k === "vibrate" && next && canVibrate()) navigator.vibrate(12);
  };
  const developer = (unlocked: boolean) => {
    try { if (unlocked) sessionStorage.setItem("lod.devUnlocked", "1"); else sessionStorage.removeItem("lod.devUnlocked"); } catch { /* private mode */ }
    setDev(unlocked);
    setLock(false);
    document.dispatchEvent(new CustomEvent("lod:dev")); // Library: every door opens, or the order comes back
  };

  if (lock) return <DevLock onUnlock={() => developer(true)} onClose={() => setLock(false)} />;
  return (
    <div className="menu title-menu" role="dialog" aria-modal="true" aria-label="Settings" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="menu-panel">
        <div className="menu-head">
          <h2>Settings</h2>
          <button className="menu-x" aria-label="Close settings" title="Close (Esc)" onClick={onClose}>×</button>
        </div>
        <p className="menu-note">Sound levels</p>
        {LEVELS.map(([k, label]) => (
          <label key={k} className="audio-row">
            <span className="audio-label">{label}<b>{Math.round(vol[k] * 100)}%</b></span>
            <input type="range" min={0} max={1} step={0.05} value={vol[k]} onChange={(e) => level(k, Number(e.target.value))} />
          </label>
        ))}
        <button onClick={() => flip("music")}>Background music: {on.music ? "On" : "Off"}</button>
        <button onClick={() => flip("sfx")}>Sound effects and ambience: {on.sfx ? "On" : "Off"}</button>
        <p className="menu-note">Text size in the books</p>
        <div className="seg">
          {SIZES.map(([v, label]) => <button key={label} className={text === v ? "primary" : ""} onClick={() => { setText(v); write("textScale", String(v)); }}>{label}</button>)}
        </div>
        <p className="sample" style={{ fontSize: `${text}rem` }}>The Dreaming remembers everything.</p>
        {canVibrate() && <button onClick={() => flip("vibrate")}>Vibration: {on.vibrate ? "On" : "Off"}</button>}
        <button onClick={() => flip("phoneVoice")}>When a voice is down, my phone reads the line: {on.phoneVoice ? "On" : "Off"}</button>
        {fs.can && <button onClick={onFullscreen}>{fs.on ? "Leave full screen" : "Full screen"}</button>}
        {dev
          ? <>
              <p className="menu-note">Developer mode is on until this tab is closed: every door is open, and inside a book the Developer bar at the top goes to any scene, back or on.</p>
              <button className="ghost" onClick={() => developer(false)}>Developer mode: turn off</button>
            </>
          : <button className="ghost dev-entry" onClick={() => setLock(true)}>Developer</button>}
        <button className="primary" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
