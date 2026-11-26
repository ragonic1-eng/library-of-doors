"use client";

import { useEffect, useState } from "react";
import VERSIONS from "@/content/media-versions.json";
import { uiAudio, uiSound } from "@/lib/uiSound";
import TitleSettings from "@/components/TitleSettings";

// The start screen's music, full-screen button and first tap (owner, 2026-11-04: "the start screen doesn't have any
// music", "no full screen button at start screen"). A phone plays no sound before a tap, so the first tap opens the
// library: it starts the Library theme, goes full screen and locks landscape, all in one gesture.
const CLIP_BASE = (process.env.NEXT_PUBLIC_CLIP_BASE ?? "/clips").replace(/\/$/, "");
const THEME = "sandman/audio/music/library.mp3";
export const THEME_URL = `${CLIP_BASE}/${THEME}${(VERSIONS as Record<string, string>)[THEME] ? `?v=${(VERSIONS as Record<string, string>)[THEME]}` : ""}`;
const MUSIC_VOLUME = 0.38; // the same bed level as in the story
const read = (k: string, d: string) => { try { return localStorage.getItem(`lod.${k}`) ?? d; } catch { return d; } };
const write = (k: string, v: string) => { try { localStorage.setItem(`lod.${k}`, v); } catch { /* private mode */ } };

async function enterImmersive() {
  try {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
    if (!document.fullscreenElement) await (el.requestFullscreen?.({ navigationUI: "hide" }) ?? el.webkitRequestFullscreen?.());
  } catch { /* fullscreen refused */ }
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> };
    await o.lock?.("landscape");
  } catch { /* orientation lock unsupported */ }
}

// One theme player for the page; levels go through Web Audio, because iPhone Safari ignores an element's volume.
let audio: HTMLAudioElement | null = null;
let gain: GainNode | null = null;
let stopping = 0; // a pending pause after a fade-out, cancelled if the music is switched straight back on
const musicWanted = () => read("titleMusic", "on") !== "off" && read("volMusic", "1") !== "0";

function fade(to: number, ms: number) {
  const c = gain?.context;
  if (!gain || !c) return;
  gain.gain.cancelScheduledValues(c.currentTime);
  gain.gain.setValueAtTime(gain.gain.value, c.currentTime);
  gain.gain.linearRampToValueAtTime(to, c.currentTime + ms / 1000);
}

function startMusic() {
  clearTimeout(stopping);
  const c = uiAudio();
  const level = MUSIC_VOLUME * Math.min(1, Math.max(0, Number(read("volMusic", "1")) || 0));
  if (!audio) {
    audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.src = THEME_URL;
    audio.loop = true;
    if (c) {
      gain = c.createGain();
      gain.gain.value = 0;
      c.createMediaElementSource(audio).connect(gain).connect(c.destination);
    } else audio.volume = level;
  }
  void audio.play().catch(() => { /* blocked: the music button can try again */ });
  fade(level, 2500);
}

function stopMusic(ms: number) {
  fade(0, ms);
  clearTimeout(stopping);
  stopping = window.setTimeout(() => audio?.pause(), ms + 50);
}

export default function TitleControls() {
  const [open, setOpen] = useState(false); // past the first tap
  const [fs, setFs] = useState({ on: false, can: false });
  const [music, setMusic] = useState(true);
  const [settings, setSettings] = useState(false); // the main menu's Settings (owner, 2026-11-25: there was none)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the setting lives in localStorage, read after mount
    setMusic(musicWanted());
    const sync = () => setFs({ on: !!document.fullscreenElement, can: !!document.fullscreenEnabled });
    sync();
    document.addEventListener("fullscreenchange", sync);
    // Back from a book: she has already touched the page, so the browser lets the music start without asking again.
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) {
      setOpen(true);
      if (musicWanted()) startMusic();
    }
    // The lantern on the table is her first touch (Library.tsx): it starts the music and the full screen here.
    // A door was chosen: let the theme fall away while the story page opens.
    const lantern = () => { setOpen(true); void enterImmersive(); if (musicWanted()) startMusic(); };
    const leave = () => stopMusic(900);
    document.addEventListener("lod:lantern", lantern);
    document.addEventListener("lod:door", leave);
    // Settings changed the music's switch or level: the theme follows at once.
    const tune = () => { const on = musicWanted(); setMusic(on); if (on) startMusic(); else stopMusic(600); };
    document.addEventListener("lod:music", tune);
    // The theme waits while the page is hidden (another app, a locked screen) and comes back with it (audit, 2026-11-25).
    const hidden = () => { if (document.visibilityState === "hidden") audio?.pause(); else if (audio && musicWanted() && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) startMusic(); };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("lod:music", tune);
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("lod:lantern", lantern);
      document.removeEventListener("lod:door", leave);
      stopMusic(300);
    };
  }, []);

  const toggleMusic = () => {
    const on = !music;
    setMusic(on);
    write("titleMusic", on ? "on" : "off");
    if (on) startMusic();
    else stopMusic(600);
  };

  return (
    <>
      <div className={`hud title-hud ${open ? "in-menu" : "dim"}`}>
        {fs.can && (
          <button className="hud-btn" aria-label={fs.on ? "Exit full screen" : "Full screen"} title={fs.on ? "Exit full screen" : "Full screen"}
            onClick={() => void (fs.on ? document.exitFullscreen().catch(() => {}) : enterImmersive())}>
            {fs.on ? "⤡" : "⤢"}
          </button>
        )}
        <button className="hud-btn" aria-label="Settings" title="Settings" aria-haspopup="dialog" onClick={() => { uiSound("tap"); setOpen(true); setSettings(true); }}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" /></svg>
        </button>
        <button className={`hud-btn ${music ? "on" : ""}`} aria-label={music ? "Music off" : "Music on"} aria-pressed={music} title={music ? "Music off" : "Music on"} onClick={toggleMusic}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="2.5" fill="currentColor" /><circle cx="16.5" cy="16" r="2.5" fill="currentColor" />{!music && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}</svg>
        </button>
      </div>
      {settings && <TitleSettings onClose={() => setSettings(false)} fs={fs} onFullscreen={() => void (fs.on ? document.exitFullscreen().catch(() => {}) : enterImmersive())} />}
    </>
  );
}
