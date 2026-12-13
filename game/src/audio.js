// Synthesised sound for Starfall Trench: no audio files, just WebAudio.
// A sonar ping drops in pitch as the lure sinks, the reel clicks under
// tension, and a landed fish pays out in little coin arpeggios.

let ctx = null;
let muted = false;
let lastPing = 0;

export function unlockSound() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.08, delay = 0, lowpass = 900) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  splash() { noise(0.35, 0.14, 0, 1400); tone(320, 0.25, 'sine', 0.05, 140); },
  sonar(depth) {
    const now = performance.now();
    if (now - lastPing < 900) return;
    lastPing = now;
    const base = 880 - Math.min(620, depth * 0.65);
    tone(base, 0.5, 'sine', 0.045);
    tone(base * 0.5, 0.7, 'sine', 0.03, null, 0.06);
  },
  hook() { tone(660, 0.12, 'triangle', 0.16, 990); tone(1320, 0.2, 'triangle', 0.12, null, 0.07); noise(0.15, 0.08, 0, 2000); },
  reelClick(tension) { tone(180 + tension * 500, 0.045, 'square', 0.028); },
  surge() { tone(140, 0.4, 'sawtooth', 0.05, 260); },
  sting() { tone(920, 0.22, 'sawtooth', 0.07, 300); noise(0.2, 0.06, 0, 2600); },
  snap() { noise(0.12, 0.2, 0, 3800); tone(1200, 0.35, 'triangle', 0.1, 180, 0.02); },
  coin(n = 3) { for (let i = 0; i < n; i++) tone(1180 + i * 190, 0.16, 'triangle', 0.09, null, i * 0.07); },
  buy() { tone(740, 0.12, 'triangle', 0.1); tone(1108, 0.18, 'triangle', 0.1, null, 0.08); },
  deny() { tone(220, 0.18, 'square', 0.05, 180); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.13)); },
  bubble() { tone(500 + Math.random() * 500, 0.09, 'sine', 0.02, 900); },
};
