// Original tones from the Web Audio oscillator. No sample files, no network.

let audio = null;
let windGain = null;

export function ensureSeaSound() {
  if (audio) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio = new Ctx();
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x5eed;
  for (let i = 0; i < data.length; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  windGain = audio.createGain();
  windGain.gain.value = 0.035;
  source.connect(filter).connect(windGain).connect(audio.destination);
  source.start();
}

export function cannonReport() {
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, audio.currentTime);
  osc.frequency.exponentialRampToValueAtTime(48, audio.currentTime + 0.32);
  gain.gain.setValueAtTime(0.18, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.4);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.42);
}

export function setWindLoudness(knots) {
  if (!windGain || !audio) return;
  windGain.gain.setTargetAtTime(0.02 + knots * 0.003, audio.currentTime, 0.2);
}
