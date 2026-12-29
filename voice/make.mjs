// Turns brief.json into spoken clips, one MP3 per line, in voice/out/voice-<key>.zip, one file per voice.
// The app builds the same list of lines and the same key (Voice.kt), so a corrected brief never gets old sound.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { KokoroTTS } from 'kokoro-js';
import { Mp3Encoder } from '@breezystack/lamejs';
import { zipSync } from 'fflate';

const VOICES = ['am_michael', 'af_bella'];
const b = JSON.parse(fs.readFileSync(new URL('../brief.json', import.meta.url), 'utf8'));
const lines = [
  ...b.stories.flatMap((s) => [s.headline, ...s.lines]),
  `Last, a question. ${b.recall.question}`, 'Take ten seconds to think.', ...b.recall.answer,
];
const name = (voice) => `voice-${createHash('sha256').update([voice, ...lines].join('\n'), 'utf8').digest('hex').slice(0, 16)}.zip`;
if (process.argv[2] === 'name') { for (const v of VOICES) console.log(v, name(v)); process.exit(0); }

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
const out = new URL('./out/', import.meta.url);
fs.mkdirSync(out, { recursive: true });
for (const voice of VOICES) await make(voice);

async function make(voice) {
  const files = {};
  let total = 0;
  for (const [i, line] of lines.entries()) {
    const { audio, sampling_rate: rate } = await tts.generate(line, { voice });
    const seconds = audio.length / rate, words = line.split(/\s+/).length;
    if (!audio.every(Number.isFinite) || !audio.some((v) => Math.abs(v) > 0.05) || seconds < words * 0.12) throw new Error(`bad sound for line ${i}: ${line}`);
    const pcm = Int16Array.from(audio, (v) => Math.max(-1, Math.min(1, v)) * 32767);
    const mp3 = new Mp3Encoder(1, rate, 64), parts = [];
    for (let n = 0; n < pcm.length; n += 1152) parts.push(Buffer.from(mp3.encodeBuffer(pcm.subarray(n, n + 1152))));
    parts.push(Buffer.from(mp3.flush()));
    files[`${i}.mp3`] = Buffer.concat(parts);
    total += seconds;
  }
  const zip = zipSync(files, { level: 0 });
  fs.writeFileSync(new URL(name(voice), out), zip);
  console.log(voice, name(voice), lines.length, 'lines', Math.round(total), 'seconds', Math.round(zip.length / 1024), 'KB');
}
