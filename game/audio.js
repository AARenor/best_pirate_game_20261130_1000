// Sound: a few procedural WebAudio cues made at run time, with no audio files to load.
export function createAudio() {
  let context = null;
  let muted = false;
  function ctx() {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    return context;
  }
  function tone(freq, endFreq, duration, type, volume) {
    if (muted) return;
    const ac = ctx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), ac.currentTime + duration);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, ac.currentTime + duration);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + duration);
  }
  return {
    toggle() { muted = !muted; return muted; },
    boom() { tone(150, 42, .42, 'sawtooth', .22); tone(72, 28, .5, 'square', .09); },
    hit() { tone(220, 70, .22, 'triangle', .16); },
    coin() { tone(680, 1180, .18, 'sine', .12); },
    bell() { tone(520, 980, .7, 'sine', .13); tone(390, 730, .8, 'triangle', .07); },
  };
}
