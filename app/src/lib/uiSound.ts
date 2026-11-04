// Sounds for the interface itself, made in the browser so there is nothing to download: a soft wooden tick when a
// button is pressed and a low warm chime when a door opens or a choice is made. They follow the Sound effects
// switch and level in the menu (lod.sfx, lod.volSfx) and sit well under the voice (owner: "the UI has no sound", 2026-11-04).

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

export function uiSound(kind: "tap" | "open" | "door" | "slash") {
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
    tone(c, out, "triangle", 760, 380, t, 0.16, 0.07);
    tone(c, out, "sine", 190, 150, t, 0.08, 0.06);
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
  } else if (kind === "door") {
    // a heavy old door: a slow creak (a sawtooth wobbling down), then the soft thud of it settling
    tone(c, out, "sawtooth", 95, 62, t, 0.05, 0.75);
    tone(c, out, "sawtooth", 142, 90, t + 0.05, 0.03, 0.7);
    tone(c, out, "sine", 70, 38, t + 0.72, 0.22, 0.28);
  } else {
    tone(c, out, "sine", 196, 192, t, 0.12, 0.9);
    tone(c, out, "sine", 294, 290, t + 0.07, 0.09, 1.0);
    tone(c, out, "triangle", 392, 388, t + 0.14, 0.04, 0.8);
  }
}
