import fs from 'fs';

function createWavDataUri(type: string): string {
  const sampleRate = 16000;
  const duration = 1.6; // 1.6s
  const totalSamples = Math.floor(sampleRate * duration);
  const buffer = Buffer.alloc(44 + totalSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + totalSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(totalSamples * 2, 40);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    if (type === 'urgent') {
      const sub = (t * 4) % 1;
      const burstIndex = Math.floor(t * 4);
      if (sub < 0.6) {
        const freq = burstIndex % 2 === 0 ? 1046.5 : 1318.5;
        sample = Math.sin(2 * Math.PI * freq * t);
      }
    } else if (type === 'siren') {
      const phase = Math.floor(t * 2.5) % 2;
      const freq = phase === 0 ? 700 : 960;
      sample = Math.sin(2 * Math.PI * freq * t);
    } else if (type === 'radar') {
      const sub = t % 0.8;
      if (sub < 0.4) {
        const freq = 1400 - sub * 900;
        const decay = Math.exp(-sub * 7);
        sample = Math.sin(2 * Math.PI * freq * t) * decay;
      }
    } else if (type === 'digital') {
      const sub = (t * 6) % 1;
      if (sub < 0.4) {
        sample = Math.sin(2 * Math.PI * 2093 * t);
      }
    } else if (type === 'bell') {
      const sub = t % 0.8;
      const decay = Math.exp(-sub * 5);
      sample = (Math.sin(2 * Math.PI * 880 * t) + 0.5 * Math.sin(2 * Math.PI * 1760 * t)) * decay * 0.7;
    } else {
      const noteIdx = Math.floor(t * 4) % 4;
      const sub = (t * 4) % 1;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      const decay = Math.exp(-sub * 4);
      sample = Math.sin(2 * Math.PI * freqs[noteIdx] * t) * decay;
    }

    const intSample = Math.max(-32767, Math.min(32767, Math.floor(sample * 32000)));
    buffer.writeInt16LE(intSample, 44 + i * 2);
  }

  return 'data:audio/wav;base64,' + buffer.toString('base64');
}

function createSilentWav(): string {
  const sampleRate = 8000;
  const duration = 1.0;
  const totalSamples = Math.floor(sampleRate * duration);
  const buffer = Buffer.alloc(44 + totalSamples);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + totalSamples, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(totalSamples, 40);
  buffer.fill(128, 44);
  return 'data:audio/wav;base64,' + buffer.toString('base64');
}

const lines: string[] = [];
lines.push('export const SILENT_AUDIO_WAV = ' + JSON.stringify(createSilentWav()) + ';');
lines.push('export const ALARM_AUDIO_WAVS: Record<string, string> = {');
const soundTypes = ['urgent', 'siren', 'radar', 'digital', 'bell', 'chime'];
for (const type of soundTypes) {
  lines.push(`  ${type}: ${JSON.stringify(createWavDataUri(type))},`);
}
lines.push('};');

fs.writeFileSync('src/utils/alarmAudioData.ts', lines.join('\n') + '\n', 'utf8');
console.log('Done generating alarmAudioData.ts');
