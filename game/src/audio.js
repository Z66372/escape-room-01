// audio.js — every sound in the workshop is synthesised with WebAudio:
// dial ticks, keypad beeps, a padlock's clunk, the safe's chime, gear
// ratchets, the door's creak, and a soft clock-tick ambience under it
// all. No audio files, so the game stays fully offline.

let ctx = null;
let master = null;
let muted = false;
let ambienceTimer = null;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}
export function isMuted() { return muted; }

// One enveloped oscillator note; the building block for most effects.
function tone(freq, { type = 'sine', at = 0, dur = 0.18, gain = 0.2, slideTo = null } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Short filtered noise burst: paper, metal scrapes, the vent grate.
function noise({ at = 0, dur = 0.15, gain = 0.12, freq = 1800, q = 1 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, { type: 'triangle', dur: 0.07, gain: 0.10 }); },
  hover() { /* deliberately silent: hovering must not nag */ },
  tick() { noise({ dur: 0.03, gain: 0.05, freq: 3200, q: 6 }); },
  dialTurn() { noise({ dur: 0.05, gain: 0.10, freq: 2400, q: 8 }); tone(1180, { dur: 0.05, gain: 0.05 }); },
  keypadBeep(digit) { tone(620 + digit * 45, { type: 'square', dur: 0.09, gain: 0.05 }); },
  buzz() { tone(140, { type: 'sawtooth', dur: 0.32, gain: 0.10 }); tone(147, { type: 'sawtooth', dur: 0.32, gain: 0.08 }); },
  paper() { noise({ dur: 0.22, gain: 0.10, freq: 900, q: 0.7 }); },
  pickup() { tone(880, { type: 'triangle', dur: 0.12, gain: 0.12 }); tone(1318, { type: 'triangle', at: 0.07, dur: 0.16, gain: 0.10 }); },
  drawer() { noise({ dur: 0.35, gain: 0.12, freq: 420, q: 0.8 }); tone(196, { type: 'triangle', dur: 0.3, gain: 0.08, slideTo: 147 }); },
  unscrew() { for (let i = 0; i < 4; i++) noise({ at: i * 0.11, dur: 0.06, gain: 0.08, freq: 2600 - i * 250, q: 7 }); },
  grate() { noise({ dur: 0.3, gain: 0.14, freq: 700, q: 2 }); tone(320, { type: 'triangle', dur: 0.25, gain: 0.07, slideTo: 210 }); },
  keyTurn() { noise({ dur: 0.08, gain: 0.10, freq: 3000, q: 9 }); tone(523, { at: 0.09, type: 'triangle', dur: 0.14, gain: 0.10 }); },
  clunk() { tone(98, { type: 'sine', dur: 0.28, gain: 0.28, slideTo: 62 }); noise({ dur: 0.1, gain: 0.10, freq: 500, q: 1 }); },
  chain() { for (let i = 0; i < 5; i++) noise({ at: i * 0.06, dur: 0.05, gain: 0.09, freq: 3400 - i * 300, q: 10 }); },
  safeOpen() { [523, 659, 784, 1046].forEach((f, i) => tone(f, { at: i * 0.09, type: 'triangle', dur: 0.34, gain: 0.12 })); },
  ratchet() { for (let i = 0; i < 6; i++) noise({ at: i * 0.07, dur: 0.04, gain: 0.10, freq: 2100, q: 8 }); },
  creak() { tone(180, { type: 'sawtooth', dur: 0.9, gain: 0.045, slideTo: 320 }); noise({ dur: 0.8, gain: 0.05, freq: 600, q: 3 }); },
  dawn() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { at: i * 0.16, type: 'triangle', dur: 0.9, gain: 0.11 })); },
  catPurr() { for (let i = 0; i < 6; i++) tone(72, { at: i * 0.09, type: 'sine', dur: 0.08, gain: 0.10 }); },
};

// A barely-there ticking clock and a low room tone, started on the
// first interaction (browsers require a gesture before audio).
export function startAmbience() {
  if (!ensure() || ambienceTimer) return;
  let beat = 0;
  ambienceTimer = setInterval(() => {
    if (muted) return;
    beat++;
    noise({ dur: 0.025, gain: beat % 2 ? 0.018 : 0.012, freq: beat % 2 ? 2900 : 2400, q: 9 });
  }, 1000);
}
