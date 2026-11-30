// audio.js — WebAudio synth sounds for EMBERWAKE. No audio files, no network.
// One job: every sound effect and jingle, synthesized from oscillators.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, lowFreq, delay) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq || 1200;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  chop() { noiseBurst(0.09, 0.25, 900); tone(140, 0.08, 'triangle', 0.18, 70); },
  mine() { tone(520, 0.07, 'square', 0.08, 240); noiseBurst(0.06, 0.18, 2400); },
  pickup() { tone(660, 0.1, 'sine', 0.16); tone(880, 0.14, 'sine', 0.16, null, 0.08); },
  eat() { tone(300, 0.09, 'sine', 0.14, 180); tone(420, 0.09, 'sine', 0.12, 260, 0.12); },
  cook() { tone(520, 0.12, 'triangle', 0.14); tone(780, 0.16, 'triangle', 0.14, null, 0.1); },
  build() { noiseBurst(0.12, 0.22, 700); tone(180, 0.12, 'triangle', 0.16, 120); },
  swing() { noiseBurst(0.14, 0.14, 3200); },
  hit() { noiseBurst(0.1, 0.25, 1600); tone(220, 0.1, 'square', 0.1, 110); },
  growl() { tone(70, 0.5, 'sawtooth', 0.12, 55); tone(93, 0.5, 'sawtooth', 0.08, 70, 0.05); },
  bite() { noiseBurst(0.12, 0.3, 800); tone(160, 0.15, 'sawtooth', 0.16, 60); },
  houndDie() { tone(320, 0.3, 'sawtooth', 0.12, 60); },
  dawnJingle() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, null, i * 0.13));
  },
  death() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.18)); },
  toggleMute() { muted = !muted; return muted; },
};
