// Synthesizes the small 8-bit style sound effects in assets/sounds (no licensing worries).
import { writeFileSync } from 'node:fs';

const RATE = 22050;
function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 * 0.6, 44 + i * 2));
  return buf;
}
// notes: [freqHz, durationSec, wave]
function seq(notes) {
  const out = [];
  for (const [f, d, w = 'square'] of notes) {
    const n = Math.floor(d * RATE);
    for (let i = 0; i < n; i++) {
      const t = i / RATE, env = Math.min(1, i / 200) * Math.pow(1 - i / n, 1.5);
      const ph = (t * f) % 1;
      const v = w === 'square' ? (ph < 0.5 ? 1 : -1) * 0.5 : w === 'tri' ? 1 - 4 * Math.abs(ph - 0.5) : Math.sin(2 * Math.PI * ph);
      out.push(v * env);
    }
  }
  return out;
}
const sounds = {
  complete: [[660, 0.06], [990, 0.12]],
  uncheck: [[500, 0.06, 'tri'], [330, 0.12, 'tri']],
  crit: [[880, 0.05], [1175, 0.05], [1480, 0.05], [1760, 0.2, 'tri']],
  combo: [[784, 0.05], [1046, 0.09]],
  quest: [[523, 0.08, 'tri'], [659, 0.08, 'tri'], [784, 0.2, 'tri']],
  achievement: [[1046, 0.08, 'sine'], [1318, 0.08, 'sine'], [1568, 0.3, 'sine']],
  levelup: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.15], [784, 0.08], [1046, 0.4, 'tri']],
};
for (const [name, notes] of Object.entries(sounds)) writeFileSync(new URL(`../assets/sounds/${name}.wav`, import.meta.url), wav(seq(notes)));
console.log('wrote', Object.keys(sounds).join(', '));
