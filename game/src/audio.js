// audio.js — every sound synthesized with WebAudio: granite rumble, brush
// swish, the clack of a takeout, and a small chime when an end is scored.
// No audio files, so the game stays a handful of static files offline.

let ctx = null;
let master = null;
let rumbleGain = null;
let sweepGain = null;
let muted = false;

function noiseBuffer() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // brownish noise: ice, not static
    data[i] = last * 1.6;
  }
  return buffer;
}

function loopedNoise(filterType, frequency) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer();
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(master);
  source.start();
  return gain;
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  rumbleGain = loopedNoise('lowpass', 320);
  sweepGain = loopedNoise('bandpass', 1900);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}

// Called every frame while a stone slides: rumble follows its speed, the
// brush swish follows the sweepers' effort.
export function updateSlideAudio(speed, sweeping) {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.34, speed / 900), t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping ? 0.16 : 0, t, 0.05);
}

export function stopSlideAudio() {
  updateSlideAudio(0, false);
}

export function playClack(impact) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150 + impact * 2.2, t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.07);
  gain.gain.setValueAtTime(Math.min(0.5, impact / 260), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.12);
}

export function playRelease() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, t);
  osc.frequency.exponentialRampToValueAtTime(440, t + 0.16);
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.22);
}

export function playScoreChime(points) {
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.slice(0, Math.min(4, 1 + points)).forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(master);
    osc.start(t); osc.stop(t + 0.55);
  });
}

export function playWhistle() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = 2093;
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.3);
}
