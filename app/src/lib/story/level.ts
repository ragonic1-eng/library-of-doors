/** Every character voice is played at the same speaking loudness.
 *  The voice model records each speaker at its own level: the Crone came out about 19 dB quieter than the Maiden,
 *  so in a three-voice reply the last two were nearly inaudible. */

const TARGET = 0.11; // speech level of a voice, about -19 dBFS: the narrator's level since it was set to -20 LUFS (2026-11-03)
const MAX_GAIN = 8; // +18 dB: enough for the quietest voice measured, the Crone, at about -37 dBFS
const MIN_GAIN = 0.35;

/** Gain that brings these samples' speech (the louder windows, not the pauses) to the target level. */
export function speechGain(samples: Float32Array, sampleRate: number): number {
  const w = Math.max(1, Math.round(sampleRate * 0.05));
  const rms: number[] = [];
  for (let i = 0; i + w <= samples.length; i += w) {
    let sum = 0;
    for (let k = i; k < i + w; k++) sum += samples[k] * samples[k];
    rms.push(Math.sqrt(sum / w));
  }
  if (!rms.length) return 1;
  const loud = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.9)];
  const speech = rms.filter((r) => r > loud * 0.25);
  const level = Math.sqrt(speech.reduce((a, r) => a + r * r, 0) / Math.max(1, speech.length));
  return level > 1e-4 ? Math.min(MAX_GAIN, Math.max(MIN_GAIN, TARGET / level)) : 1;
}

/** The mixer nodes each element was routed through. They are let go when its line is over (owner, 2026-11-25: "when I
 *  skip too many scene white noise will appear during voice over"): every line made a source, a gain and a limiter
 *  that stayed connected for good, and a phone with dozens of them running starves its audio thread, which crackles. */
export const routed = new WeakMap<HTMLMediaElement, AudioNode[]>();
const levelled = new WeakMap<HTMLMediaElement, { gain: GainNode; base: number }>();
/** The player's voice level for a voice already levelled through the mixer; false when this element is not one. */
export function setVoiceVolume(el: HTMLMediaElement, volume: number): boolean {
  const l = levelled.get(el);
  if (!l) return false;
  l.gain.gain.value = l.base * volume;
  return true;
}
/** Let an element's mixer nodes go (it is not played again: an element can be routed only once). */
export function unroute(el: HTMLMediaElement) {
  for (const n of routed.get(el) ?? []) try { n.disconnect(); } catch { /* already gone */ }
  routed.delete(el);
}

/** Route a voice through the mixer at a level matched to the rest of the cast. Returns false when it cannot,
 *  and the element then plays on its own exactly as before. */
export async function levelVoice(ctx: AudioContext | null, el: HTMLAudioElement, blob: Blob, volume = 1): Promise<boolean> {
  if (!ctx || ctx.state !== "running") return false;
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const gain = ctx.createGain();
    gain.gain.value = speechGain(decoded.getChannelData(0), decoded.sampleRate) * volume; // the player's voice level
    // A boosted whisper must not clip: a fast limiter just under full scale.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.1;
    const source = ctx.createMediaElementSource(el);
    source.connect(gain).connect(limiter).connect(ctx.destination);
    routed.set(el, [source, gain, limiter]);
    levelled.set(el, { gain, base: gain.gain.value / (volume || 1) });
    return true;
  } catch {
    return false;
  }
}
