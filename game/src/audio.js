// audio.js — every sound is synthesized with WebAudio: no files, no network.
// Chop thock, pickup chime, hound growl, boar snort, bite, build, cook and the
// little dawn jingle when a night has been survived.

export function createAudio() {
  let ctx = null;
  const ensure = () => {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, type, gain, slideTo) => {
    const ac = ensure(); if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  };
  const noise = (dur, gain, freq) => {
    const ac = ensure(); if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 800;
    const g = ac.createGain(); g.gain.value = gain || 0.12;
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start();
  };
  return {
    unlock: ensure,
    chop() { noise(0.09, 0.16, 500); tone(140, 0.07, 'triangle', 0.08, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.07); setTimeout(() => tone(990, 0.12, 'sine', 0.06), 55); },
    eat() { tone(300, 0.1, 'triangle', 0.07, 190); },
    cook() { noise(0.25, 0.05, 1200); tone(520, 0.14, 'sine', 0.05, 780); },
    swing() { noise(0.12, 0.07, 2600); },
    hit() { noise(0.08, 0.14, 900); tone(210, 0.08, 'square', 0.05, 120); },
    kill() { tone(392, 0.12, 'square', 0.06); setTimeout(() => tone(587, 0.18, 'square', 0.06), 90); },
    bite() { noise(0.14, 0.18, 700); tone(90, 0.16, 'sawtooth', 0.09, 55); },
    growl() { tone(70, 0.5, 'sawtooth', 0.055, 48); },
    snort() { noise(0.18, 0.13, 420); tone(120, 0.14, 'triangle', 0.06, 80); },
    build() { noise(0.1, 0.15, 600); setTimeout(() => noise(0.1, 0.13, 520), 110); },
    deny() { tone(160, 0.12, 'square', 0.05, 120); },
    tick() { tone(880, 0.04, 'sine', 0.04); },
    dawn() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.06), i * 110)); },
  };
}
