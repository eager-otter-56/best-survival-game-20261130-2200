// audio.js — all sound is WebAudio synthesis, no audio files. One clear
// job: small named synth effects the game triggers (chop, chime, growl…).
export function createAudio() {
  const A = { ctx: null, muted: false, fireNodes: null };
  A.ensure = () => {
    if (!A.ctx) { try { A.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } }
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
  };
  function tone(freq, dur, type, vol, slideTo) {
    if (!A.ctx || A.muted) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, low) {
    if (!A.ctx || A.muted) return;
    const t = A.ctx.currentTime;
    const len = Math.floor(A.ctx.sampleRate * dur);
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = A.ctx.createBufferSource(); src.buffer = buf;
    const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low || 900;
    const g = A.ctx.createGain(); g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(A.ctx.destination); src.start(t);
  }
  A.chop = () => { noise(0.09, 0.35, 700); tone(140, 0.08, 'triangle', 0.2, 70); };
  A.pickup = () => { tone(880, 0.12, 'sine', 0.16); setTimeout(() => tone(1318, 0.16, 'sine', 0.14), 70); };
  A.swing = () => noise(0.16, 0.18, 2400);
  A.hit = () => { noise(0.12, 0.3, 500); tone(220, 0.1, 'square', 0.12, 110); };
  A.bite = () => { tone(180, 0.25, 'sawtooth', 0.22, 60); noise(0.15, 0.25, 400); };
  A.growl = () => tone(70, 0.7, 'sawtooth', 0.1, 48);
  A.eat = () => { tone(300, 0.07, 'triangle', 0.18, 200); setTimeout(() => tone(260, 0.07, 'triangle', 0.18, 180), 110); };
  A.cook = () => { tone(523, 0.15, 'sine', 0.15); setTimeout(() => tone(784, 0.2, 'sine', 0.15), 120); };
  A.build = () => { noise(0.12, 0.3, 600); tone(180, 0.12, 'triangle', 0.18, 120); };
  A.dawn = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.13), i * 130)); };
  A.death = () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.16), i * 200)); };
  A.startFire = () => {
    if (!A.ctx || A.fireNodes) return;
    const len = A.ctx.sampleRate * 2;
    const buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = A.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = A.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6;
    const g = A.ctx.createGain(); g.gain.value = 0.035;
    const lfo = A.ctx.createOscillator(); lfo.frequency.value = 7;
    const lg = A.ctx.createGain(); lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(f); f.connect(g); g.connect(A.ctx.destination);
    src.start(); lfo.start();
    A.fireNodes = { src, lfo, g };
  };
  A.stopFire = () => {
    if (!A.fireNodes) return;
    try { A.fireNodes.src.stop(); A.fireNodes.lfo.stop(); } catch (e) {}
    A.fireNodes = null;
  };
  return A;
}
