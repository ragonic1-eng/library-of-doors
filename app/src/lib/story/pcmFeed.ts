import { speechGain } from "@/lib/story/level";

/**
 * A character's voice arriving as it is made: 16-bit mono PCM at 24 kHz, in pieces, so it can start playing about a
 * second after it was asked for instead of after the whole take (owner, 2026-11-06: the words came, the voice lagged).
 */
export class PcmFeed {
  readonly rate = 24_000;
  samples = new Float32Array(24_000 * 10);
  length = 0;
  ended = false;
  private carry: number | null = null; // a byte left over when a piece split a sample in two
  private waiters: (() => void)[] = [];

  push(bytes: Uint8Array) {
    let i = 0;
    const need = this.length + Math.ceil((bytes.length + 1) / 2);
    if (need > this.samples.length) {
      const grown = new Float32Array(Math.max(need, this.samples.length * 2));
      grown.set(this.samples.subarray(0, this.length));
      this.samples = grown;
    }
    if (this.carry !== null && bytes.length) {
      this.samples[this.length++] = (((bytes[0] << 8) | this.carry) << 16 >> 16) / 32768;
      this.carry = null;
      i = 1;
    }
    for (; i + 1 < bytes.length; i += 2) this.samples[this.length++] = (((bytes[i + 1] << 8) | bytes[i]) << 16 >> 16) / 32768;
    if (i < bytes.length) this.carry = bytes[i];
    this.wake();
  }

  end() {
    this.ended = true;
    this.wake();
  }

  private wake() {
    this.waiters.splice(0).forEach((w) => w());
  }

  /** The whole take once it has all come, as a WAV file (for a phone that cannot play it as it comes). */
  async whole(): Promise<Blob | null> {
    while (!this.ended) await new Promise<void>((r) => this.waiters.push(r));
    if (!this.length) return null;
    const data = new DataView(new ArrayBuffer(44 + this.length * 2));
    const text = (at: number, s: string) => [...s].forEach((c, k) => data.setUint8(at + k, c.charCodeAt(0)));
    text(0, "RIFF"); data.setUint32(4, 36 + this.length * 2, true); text(8, "WAVE"); text(12, "fmt ");
    data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true); data.setUint32(24, this.rate, true);
    data.setUint32(28, this.rate * 2, true); data.setUint16(32, 2, true); data.setUint16(34, 16, true); text(36, "data"); data.setUint32(40, this.length * 2, true);
    for (let k = 0; k < this.length; k++) data.setInt16(44 + k * 2, Math.max(-1, Math.min(1, this.samples[k])) * 32767, true);
    return new Blob([data.buffer], { type: "audio/wav" });
  }
}

const START_S = 0.3; // sound held before playing starts (it is made about three times faster than it plays), so no gap follows

/**
 * Play a feed through the mixer while it fills: levelled to the cast like every other voice (measured on what
 * has come when it starts), silent and holding its place while the game is paused. onPlaying when it is audible, onEnded when the
 * last of it has been heard. `heard()` is the seconds played so far.
 */
export function playFeed(ctx: AudioContext, feed: PcmFeed, volume: number, paused: () => boolean, onPlaying: () => void, onEnded: () => void) {
  const node = ctx.createScriptProcessor(4096, 1, 1);
  const gain = ctx.createGain();
  // A boosted whisper must not clip: the same fast limiter as levelVoice.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.1;
  node.connect(gain).connect(limiter).connect(ctx.destination);
  const step = feed.rate / ctx.sampleRate;
  let pos = 0, started = false, over = false, base = 1, vol = volume;
  const stop = () => {
    if (over) return;
    over = true;
    node.onaudioprocess = null;
    try { node.disconnect(); gain.disconnect(); limiter.disconnect(); } catch { /* already gone */ }
  };
  node.onaudioprocess = (e) => {
    const out = e.outputBuffer.getChannelData(0);
    out.fill(0);
    if (over || paused()) return;
    if (!started) {
      if (feed.length < feed.rate * START_S && !feed.ended) return;
      started = true;
      base = speechGain(feed.samples.subarray(0, feed.length), feed.rate);
      gain.gain.value = base * vol;
      onPlaying();
    }
    for (let i = 0; i < out.length; i++) {
      const k = Math.floor(pos);
      if (k + 1 >= feed.length) break; // the next piece has not come yet: wait for it, in place
      const f = pos - k;
      out[i] = feed.samples[k] * (1 - f) + feed.samples[k + 1] * f;
      pos += step;
    }
    if (feed.ended && Math.floor(pos) + 1 >= feed.length) {
      stop();
      setTimeout(onEnded, (out.length / ctx.sampleRate) * 1000); // let this last block be heard
    }
  };
  // setVolume: the player's voice slider, moved while this line plays.
  return { stop, heard: () => pos / feed.rate, setVolume: (v: number) => { vol = v; if (started) gain.gain.value = base * v; } };
}
