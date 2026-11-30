// Short original sound cues made with oscillators; no audio file or network request.
export function createAudio() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let muted = false;
  function tone(freq, duration, type, volume, slide) {
    if (muted || !AudioCtor) return;
    try {
      ctx = ctx || new AudioCtor();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + duration);
    } catch { /* sound is optional */ }
  }
  return {
    boom() { tone(150, 0.38, 'sawtooth', 0.16, 42); tone(58, 0.5, 'triangle', 0.22, 30); },
    hit() { tone(310, 0.18, 'square', 0.10, 90); },
    coin() { tone(880, 0.14, 'triangle', 0.10, 1220); },
    bell() { tone(660, 0.55, 'sine', 0.12, 520); },
    toggle() { muted = !muted; return muted; },
  };
}
