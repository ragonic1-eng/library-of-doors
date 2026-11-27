// WAV handling with no imports, so a test can run it as it is (tests/voice-backup.test.mjs).
/** A WAV's samples as 24 kHz 16-bit mono PCM (the rate the phone's stream plays): the first channel, resampled if the
 *  file has another rate; null if it is not 16-bit PCM. */
export function pcm24(file: Buffer): Buffer | null {
  if (file.toString("ascii", 0, 4) !== "RIFF" || file.toString("ascii", 8, 12) !== "WAVE") return null;
  let at = 12, channels = 1, rate = 24000, bits = 16, data: Buffer | null = null;
  while (at + 8 <= file.length) {
    const id = file.toString("ascii", at, at + 4); let size = file.readUInt32LE(at + 4);
    if (id === "fmt ") { channels = file.readUInt16LE(at + 10); rate = file.readUInt32LE(at + 12); bits = file.readUInt16LE(at + 22); }
    if (id === "data") { if (size === 0 || size === 0xffffffff || at + 8 + size > file.length) size = file.length - at - 8; data = file.subarray(at + 8, at + 8 + size); break; }
    at += 8 + size + (size & 1);
  }
  if (!data || bits !== 16 || !channels) return null;
  const n = Math.floor(data.length / (2 * channels));
  const src = new Int16Array(n);
  for (let i = 0; i < n; i++) src[i] = data.readInt16LE(i * 2 * channels);
  if (rate === 24000) return Buffer.from(src.buffer, src.byteOffset, src.byteLength);
  const m = Math.floor(n * 24000 / rate), out = Buffer.alloc(m * 2);
  for (let i = 0; i < m; i++) { const x = i * rate / 24000, j = Math.floor(x), f = x - j; out.writeInt16LE(Math.round(src[j] * (1 - f) + (src[Math.min(j + 1, n - 1)] ?? 0) * f), i * 2); }
  return out;
}
