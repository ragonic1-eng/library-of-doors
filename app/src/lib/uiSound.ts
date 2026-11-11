// Sounds for the interface itself, made in the browser so there is nothing to download: a water drop in a stone
// cistern when a button is pressed, a knuckle on old wood when a choice is made or a gate opened, an old door's creak,
// a blade for the wing cut. Nothing that could come from a window or a phone (owner, 2026-11-05: "the click sounded like
// a Windows click; make it olden, a wood crack or a water droplet"). They follow the Sound effects switch and level in
// the menu (lod.sfx, lod.volSfx) and sit well under the voice (owner: "the UI has no sound", 2026-11-04).

let ctx: AudioContext | null = null;

const read = (k: string, d: string) => { try { return localStorage.getItem(`lod.${k}`) ?? d; } catch { return d; } };

/** The shared context; created on the first tap, which is what lets a phone browser make sound at all. */
export function uiAudio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(c: AudioContext, out: AudioNode, type: OscillatorType, from: number, to: number, at: number, peak: number, len: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + len * 0.6);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.012, len * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
}

export function uiSound(kind: "tap" | "open" | "door" | "slash" | "lantern") {
  if (read("sfx", "on") === "off") return;
  const level = Math.min(1, Math.max(0, Number(read("volSfx", "1")) || 0));
  if (!level) return;
  const c = uiAudio();
  if (!c) return;
  const t = c.currentTime + 0.005;
  const out = c.createGain();
  out.gain.value = level;
  // a gentle low-pass keeps both sounds warm, never a digital beep
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = kind === "tap" ? 2400 : kind === "door" ? 900 : 1800;
  out.connect(lp).connect(c.destination);
  if (kind === "tap") {
    // A single drop into still water, deep in stone: the tiny "plick" of the surface breaking, then the bubble's
    // rising "bloop" (a drop's note always rises), and a faint echo off the cistern wall. The pitch wanders a little
    // so a run of taps never sounds like a machine.
    const k = 0.9 + Math.random() * 0.25;
    tone(c, out, "sine", 2600 * k, 900, t, 0.07, 0.018);
    tone(c, out, "sine", 330 * k, 760 * k, t + 0.012, 0.2, 0.11);
    const echo = c.createDelay(0.4), eg = c.createGain();
    echo.delayTime.value = 0.19; eg.gain.value = 0.18;
    out.connect(echo).connect(eg).connect(lp);
  } else if (kind === "slash") {
    // a blade through air: a short burst of noise swept up through a band-pass
    const len = 0.32, buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    bp.type = "bandpass"; bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(5200, t + len * 0.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * level, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp).connect(g).connect(c.destination); // past the warm low-pass: a blade is bright
    src.start(t);
  } else if (kind === "lantern") {
    // A lantern being lit: the scratch of a match (a short burst of noise through a dry band), the flame taking with
    // a soft "whump", then the warm low note of the glass as the light comes up and settles.
    const len = 0.12, buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / ch.length) * Math.PI) ** 0.5;
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    bp.type = "bandpass"; bp.Q.value = 0.9; bp.frequency.value = 2600;
    g.gain.value = 0.35;
    src.connect(bp).connect(g).connect(out);
    src.start(t);
    tone(c, out, "sine", 60, 48, t + 0.14, 0.26, 0.5);
    tone(c, out, "triangle", 196, 164, t + 0.2, 0.08, 1.6);
    tone(c, out, "sine", 392, 330, t + 0.35, 0.03, 1.4);
  } else if (kind === "door") {
    // a heavy old door: a slow creak (a sawtooth wobbling down), then the soft thud of it settling
    tone(c, out, "sawtooth", 95, 62, t, 0.05, 0.75);
    tone(c, out, "sawtooth", 142, 90, t + 0.05, 0.03, 0.7);
    tone(c, out, "sine", 70, 38, t + 0.72, 0.22, 0.28);
  } else {
    // A knuckle on an old oak table: the dry crack of the strike (a pinch of noise through a wooden band), the
    // body of the wood answering low, and a faint second knock as the hand lifts.
    const k = 0.92 + Math.random() * 0.16;
    const len = 0.035, buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length) ** 2;
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    bp.type = "bandpass"; bp.Q.value = 1.4; bp.frequency.value = 1500 * k;
    g.gain.value = 0.55;
    src.connect(bp).connect(g).connect(out);
    src.start(t);
    tone(c, out, "sine", 210 * k, 118 * k, t, 0.3, 0.13);
    tone(c, out, "triangle", 420 * k, 240 * k, t, 0.06, 0.05);
    tone(c, out, "sine", 165 * k, 105 * k, t + 0.17, 0.09, 0.09);
  }
}
