// audio.js — procedural WebAudio sounds, no files: soft clicks for
// selection, a bowstring snap, an ember whoosh, a dull thud for a miss
// explained by cover, and a little lantern chime for victory.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain || 0.08, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, filterFreq) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 900;
  const amp = ac.createGain();
  amp.gain.value = gain || 0.06;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  move() { noise(0.12, 0.03, 500); },
  bow() { noise(0.09, 0.07, 2400); tone(320, 0.1, 'triangle', 0.04, 140); },
  hit() { noise(0.14, 0.1, 700); tone(150, 0.16, 'square', 0.05, 70); },
  crit() { tone(880, 0.18, 'sawtooth', 0.06, 220); noise(0.2, 0.1, 1200); },
  miss() { noise(0.16, 0.05, 300); tone(200, 0.14, 'sine', 0.04, 120); },
  nova() { noise(0.45, 0.12, 400); tone(90, 0.45, 'sawtooth', 0.07, 45); },
  heal() { tone(523, 0.22, 'sine', 0.06); setTimeout(() => tone(784, 0.3, 'sine', 0.06), 110); },
  mark() { tone(1175, 0.12, 'triangle', 0.06); },
  push() { noise(0.18, 0.09, 350); },
  death() { tone(392, 0.4, 'triangle', 0.07, 98); },
  turn() { tone(440, 0.09, 'triangle', 0.045); },
  enemyTurn() { tone(233, 0.16, 'triangle', 0.05, 175); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 140)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.07), i * 170)); },
};

// A quiet ember-crackle ambience toggle for long battles (M mutes all).
let ambienceTimer = null;
export function toggleAmbience() {
  if (ambienceTimer) { clearInterval(ambienceTimer); ambienceTimer = null; return false; }
  ambienceTimer = setInterval(() => noise(0.05, 0.012, 1800 + Math.random() * 900), 900);
  return true;
}
