import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 2026-11-27: gpt-audio, gpt-audio-1.5 and step-1o-audio left the gateway and its Gemini channel went down for twenty
// minutes: every live voice fell silent. Venice (the key the pictures already use) speaks the same Gemini voices,
// and Kokoro there is the plain last resort.
const { pcm24 } = await import('../src/lib/server/wav.ts');
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

function wavOf(samples, rate, channels) {
  const data = Buffer.alloc(samples.length * 2 * channels);
  samples.forEach((s, i) => { for (let c = 0; c < channels; c++) data.writeInt16LE(s, (i * channels + c) * 2); });
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(channels, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2 * channels, 28);
  h.writeUInt16LE(2 * channels, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

test('a WAV from Venice becomes the 24 kHz mono PCM the phone plays', () => {
  const same = pcm24(wavOf([100, -200, 300], 24000, 1));
  assert.deepEqual([...new Int16Array(same.buffer, same.byteOffset, same.length / 2)], [100, -200, 300]);
  const stereo48 = pcm24(wavOf(Array.from({ length: 4800 }, (_, i) => i % 100), 48000, 2));
  assert.equal(stereo48.length / 2, 2400, 'half the samples at half the rate, first channel only');
  const streamed = wavOf([1, 2, 3, 4], 24000, 1); streamed.writeUInt32LE(0xffffffff, 40); // a streamed WAV's unknown length
  assert.equal(pcm24(streamed).length, 8);
  assert.equal(pcm24(Buffer.from('ID3 not a wav at all, an mp3')), null);
});

test('the Gemini voice is asked of Venice when the gateway and Google fail; the plain voice is the last resort', () => {
  const voice = read('src/lib/server/voice.ts'), gw = read('src/lib/server/gateway.ts'), live = read('scripts/check-live.mjs');
  assert.match(voice, /const sheetUp = \(\) => Date\.now\(\) >= sheetDown \|\| googleUp\(\) \|\| veniceUp\(\);/);
  assert.match(voice, /return veniceGemini<G>\(body, /);
  assert.match(voice, /const words = text\.includes\("## TRANSCRIPT\\n"\) \? text\.split\("## TRANSCRIPT\\n"\)\.pop\(\)!\.trim\(\) : text\.trim\(\);/, 'Venice reads its input aloud: only the words, never the director\'s notes');
  assert.match(voice, /const VENICE_GEMINI = process\.env\.VENICE_TTS_GEMINI \?\? "tts-gemini-3-1-flash", VENICE_PLAIN = process\.env\.VENICE_TTS_PLAIN \?\? "tts-kokoro";/);
  assert.match(voice, /const plain = left\(\) > 2_000 \? await plainTake\(/);
  assert.match(gw, /fetch\("https:\/\/api\.venice\.ai\/api\/v1\/audio\/speech"/);
  assert.match(live, /\/api\/tts\?venice=1/, 'the live check asks whether the backup voice speaks');
});
