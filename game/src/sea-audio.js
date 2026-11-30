// Wind hum and a cannon report, made in the browser. Nothing is fetched.

export function createSeaAudio() {
  return { ctx: null, muted: false, wind: null, filter: null };
}

export function ensureAudio(audio) {
  if (audio.ctx || audio.muted) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const wind = ctx.createOscillator();
  wind.type = 'sawtooth';
  wind.frequency.value = 46;
  const gain = ctx.createGain();
  gain.gain.value = 0.015;
  wind.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  wind.start();
  audio.ctx = ctx;
  audio.wind = wind;
  audio.filter = filter;
  audio.gain = gain;
}

export function humWind(audio, knots) {
  if (!audio.ctx || audio.muted) return;
  audio.filter.frequency.value = 280 + knots * 18;
}

export function playCannonBoom(audio) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.28);
  gain.gain.setValueAtTime(0.22, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.42);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const ng = ctx.createGain();
  ng.gain.value = 0.18;
  noise.connect(ng);
  ng.connect(ctx.destination);
  noise.start();
}
